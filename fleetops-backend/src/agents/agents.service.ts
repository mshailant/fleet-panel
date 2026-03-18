import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { SettingsService } from '../settings/settings.service';
import * as WebSocket from 'ws';
import * as crypto from 'crypto';
import * as http from 'http';
import * as https from 'https';

type PendingCmd = {
  resolve: (v?: any) => void;
  reject: (e: Error) => void;
  onLog?: (data: string) => void;
};

@Injectable()
export class AgentsService {
  private readonly logger = new Logger(AgentsService.name);
  private readonly sockets = new Map<string, WebSocket>();      // clientId → ws
  private readonly pending = new Map<string, PendingCmd>();     // cmdId → handlers

  constructor(
    private readonly db: DatabaseService,
    private readonly settings: SettingsService,
  ) { }

  // ── Socket registry (called by AgentsGateway) ────────────────────────────────
  register(clientId: string, ws: WebSocket) {
    this.sockets.set(clientId, ws);
  }

  unregister(clientId: string) {
    this.sockets.delete(clientId);
  }

  isOnline(clientId: string): boolean {
    const ws = this.sockets.get(clientId);
    return ws?.readyState === WebSocket.OPEN;
  }

  sendToAgent(clientId: string, msg: object): boolean {
    const ws = this.sockets.get(clientId);
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }

  // ── Send command and await response ──────────────────────────────────────────
  sendCommand(clientId: string, type: string, payload: object = {}, onLog?: (d: string) => void): Promise<any> {
    return new Promise((resolve, reject) => {
      const ws = this.sockets.get(clientId);
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        return reject(new Error('Agente no conectado'));
      }
      const cmdId = crypto.randomUUID();
      this.pending.set(cmdId, { resolve, reject, onLog });
      ws.send(JSON.stringify({ type, cmdId, ...payload }));

      // 5-minute timeout
      setTimeout(() => {
        if (this.pending.has(cmdId)) {
          this.pending.delete(cmdId);
          reject(new Error('Timeout del comando'));
        }
      }, 5 * 60 * 1000);
    });
  }

  // ── Handle incoming message from agent ───────────────────────────────────────
  async handleMessage(clientId: string, msg: any) {
    switch (msg.type) {

      case 'metrics': {
        const { cpu, ram, disk, uptime, status, containers } = msg;
        const appVersion = msg.appVersion || null;
        console.log(`[metrics] clientId=${clientId} appVersion=${appVersion}`);

        await this.db.q(`
    UPDATE clients SET
      status=$1, uptime=$2, cpu=$3, ram=$4, disk=$5,
      last_seen=now(), updated_at=now(),
      version = CASE WHEN $7::text IS NOT NULL AND $7::text <> '' THEN $7 ELSE version END,
      pending_update = (
        latest_available IS NOT NULL AND latest_available <> '' AND
        latest_available <> CASE WHEN $7::text IS NOT NULL AND $7::text <> '' THEN $7 ELSE version END
      )
    WHERE id=$6
  `, [status, uptime, cpu, ram, disk, clientId, appVersion]);

        if (Array.isArray(containers)) {
          await this.db.q('DELETE FROM containers WHERE client_id=$1', [clientId]);
          for (const c of containers) {
            await this.db.q(
              'INSERT INTO containers (client_id, name, status, image, uptime) VALUES ($1,$2,$3,$4,$5)',
              [clientId, c.name, c.status, c.image, c.uptime],
            );
          }
        }


        await this.db.q('INSERT INTO uptime_history (client_id, up) VALUES ($1,$2)', [clientId, status !== 'offline']);
        await this.db.q(`
          DELETE FROM uptime_history WHERE client_id=$1
          AND id NOT IN (
            SELECT id FROM uptime_history WHERE client_id=$1
            ORDER BY recorded_at DESC LIMIT 24
          )
        `, [clientId]);
        break;
      }

      case 'cmd:log': {
        const p = this.pending.get(msg.cmdId);
        if (p?.onLog) p.onLog(msg.data);
        break;
      }

      case 'cmd:done': {
        const p = this.pending.get(msg.cmdId);
        if (p) { p.resolve(); this.pending.delete(msg.cmdId); }
        break;
      }

      case 'cmd:error': {
        const p = this.pending.get(msg.cmdId);
        if (p) { p.reject(new Error(msg.message)); this.pending.delete(msg.cmdId); }
        break;
      }

      case 'cmd:logs': {
        const p = this.pending.get(msg.cmdId);
        if (p) {
          for (const line of (msg.lines || [])) {
            await this.db.q(
              "INSERT INTO logs_cache (client_id, container, line) VALUES ($1,'app',$2)",
              [clientId, line],
            );
          }
          await this.db.q(`
            DELETE FROM logs_cache WHERE client_id=$1 AND container='app'
            AND id NOT IN (
              SELECT id FROM logs_cache WHERE client_id=$1 AND container='app'
              ORDER BY recorded_at DESC LIMIT 200
            )
          `, [clientId]);
          p.resolve(msg.lines);
          this.pending.delete(msg.cmdId);
        }
        break;
      }

      case 'cmd:backup-ready': {
        const p = this.pending.get(msg.cmdId);
        const oc = await this.settings.getOwncloudCreds();
        if (!oc?.url || !oc?.user) {
          if (p) { p.reject(new Error('OwnCloud no configurado')); this.pending.delete(msg.cmdId); }
          break;
        }
        try {
          const client = await this.db.q1('SELECT owncloud_folder FROM clients WHERE id=$1', [clientId]);
          const folder = client?.owncloud_folder || '/backups/default';
          const dest = `${folder}/${msg.filename}`;
          const url = `${oc.url.replace(/\/$/, '')}${dest}`;
          await this.webdavPut(url, Buffer.from(msg.data, 'base64'), oc.user, oc.pass);
          await this.db.q(
            "INSERT INTO backups (client_id, filename, path, size_mb, status) VALUES ($1,$2,$3,$4,'ok')",
            [clientId, msg.filename, dest, msg.sizeMb],
          );
          if (p) { p.resolve({ filename: msg.filename, path: dest, sizeMb: msg.sizeMb }); this.pending.delete(msg.cmdId); }
        } catch (e: any) {
          if (p) { p.reject(e); this.pending.delete(msg.cmdId); }
        }
        break;
      }
    }
  }

  // ── WebDAV PUT ────────────────────────────────────────────────────────────────
  private webdavPut(url: string, buffer: Buffer, user: string, pass: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const u = new URL(url);
      const auth = Buffer.from(`${user}:${pass}`).toString('base64');
      const lib = u.protocol === 'https:' ? https : http;
      const req = lib.request({
        method: 'PUT',
        hostname: u.hostname,
        port: u.port || (u.protocol === 'https:' ? 443 : 80),
        path: u.pathname,
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/gzip',
          'Content-Length': buffer.length,
        },
      }, (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve();
        else reject(new Error(`WebDAV PUT falló: HTTP ${res.statusCode}`));
        res.resume();
      });
      req.on('error', reject);
      req.write(buffer);
      req.end();
    });
  }
}
