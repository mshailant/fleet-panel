import {
  WebSocketGateway, OnGatewayConnection,
} from '@nestjs/websockets';
import { Logger }          from '@nestjs/common';
import { JwtService }      from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service';
import { CryptoService }   from '../crypto/crypto.service';
import { Client as SSH }   from 'ssh2';
import * as WebSocket      from 'ws';
import * as fs             from 'fs';
import { IncomingMessage } from 'http';

@WebSocketGateway({ path: '/ws/ssh' })
export class SshGateway implements OnGatewayConnection {
  private readonly logger = new Logger(SshGateway.name);

  constructor(
    private readonly jwt:    JwtService,
    private readonly db:     DatabaseService,
    private readonly crypto: CryptoService,
  ) {}

  handleConnection(ws: WebSocket, req: IncomingMessage) {
    let ssh:    SSH    | null = null;
    let stream: any           = null;
    let authed                = false;

    ws.on('message', async (raw: Buffer) => {
      let msg: any;
      try { msg = JSON.parse(raw.toString()); } catch { return; }

      // ── AUTH ────────────────────────────────────────────────────────────────
      if (msg.type === 'auth') {
        try { this.jwt.verify(msg.token); }
        catch {
          ws.send(JSON.stringify({ type: 'error', message: 'Token inválido' }));
          ws.close(); return;
        }

        const row = await this.db.q1('SELECT * FROM clients WHERE id = $1', [msg.clientId]);
        if (!row) {
          ws.send(JSON.stringify({ type: 'error', message: 'Cliente no encontrado' }));
          ws.close(); return;
        }

        ssh = new SSH();

        const cfg: any = {
          host:         row.ip,
          port:         row.ssh_port || 22,
          username:     row.ssh_user || 'root',
          readyTimeout: 12_000,
        };

        if (row.ssh_auth_type === 'key') {
          const kp = row.ssh_key_path;
          if (!kp || !fs.existsSync(kp)) {
            ws.send(JSON.stringify({ type: 'error', message: `Clave SSH no encontrada (${kp || 'no configurada'}). Subí la clave en Editar Cliente.` }));
            ws.close(); return;
          }
          cfg.privateKey = fs.readFileSync(kp);
        } else {
          cfg.password = row.ssh_password ? this.crypto.decrypt(row.ssh_password) : '';
        }

        ssh.on('ready', () => {
          authed = true;
          ws.send(JSON.stringify({ type: 'data', data: `\r\n\x1b[32m✓ Conectado a ${row.name} (${row.ip})\x1b[0m\r\n` }));

          ssh!.shell({ term: 'xterm-256color', cols: msg.cols || 120, rows: msg.rows || 36 }, (err, s) => {
            if (err) { ws.send(JSON.stringify({ type: 'error', message: err.message })); return; }
            stream = s;
            stream.on('data',        (d: Buffer) => ws.send(JSON.stringify({ type: 'data', data: d.toString('utf8') })));
            stream.stderr.on('data', (d: Buffer) => ws.send(JSON.stringify({ type: 'data', data: d.toString('utf8') })));
            stream.on('close',       ()           => { ws.send(JSON.stringify({ type: 'close' })); ws.close(); });
          });
        });

        ssh.on('error', (err) => {
          ws.send(JSON.stringify({ type: 'error', message: 'SSH: ' + err.message }));
          ws.close();
        });

        try { ssh.connect(cfg); }
        catch (e: any) { ws.send(JSON.stringify({ type: 'error', message: e.message })); ws.close(); }
        return;
      }

      if (!authed || !stream) return;
      if (msg.type === 'data')   stream.write(msg.data);
      if (msg.type === 'resize') stream.setWindow(msg.rows, msg.cols, 0, 0);
    });

    ws.on('close', () => {
      try { stream?.close(); } catch {}
      try { ssh?.end();      } catch {}
    });
  }
}
