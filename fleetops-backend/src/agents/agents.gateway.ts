import {
  WebSocketGateway, OnGatewayConnection, OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger }          from '@nestjs/common';
import { AgentsService }   from './agents.service';
import { DatabaseService } from '../database/database.service';
import * as WebSocket      from 'ws';
import { IncomingMessage } from 'http';

@WebSocketGateway({ path: '/ws/agent' })
export class AgentsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(AgentsGateway.name);

  constructor(
    private readonly agentsService: AgentsService,
    private readonly db:            DatabaseService,
  ) {}

  async handleConnection(ws: WebSocket, req: IncomingMessage) {
    const clientId   = req.headers['x-client-id'] as string;
    const agentToken = req.headers['x-agent-token'] as string;

    // Validate
    const row = await this.db.q1(
      'SELECT id, name, agent_token FROM clients WHERE id = $1', [clientId]
    );

    if (!row || row.agent_token !== agentToken) {
      ws.send(JSON.stringify({ type: 'error', message: 'Unauthorized' }));
      ws.close(1008);
      return;
    }

    this.logger.log(`Agente conectado: ${row.name} (${clientId})`);
    this.agentsService.register(clientId, ws);

    await this.db.q(
      "UPDATE clients SET status='online', last_seen=now() WHERE id=$1", [clientId]
    );

    ws.on('message', async (raw: Buffer) => {
      let msg: any;
      try { msg = JSON.parse(raw.toString()); } catch { return; }
      await this.agentsService.handleMessage(clientId, msg);
    });

    // Ping immediately to get metrics
    this.agentsService.sendToAgent(clientId, { type: 'ping' });
  }

  async handleDisconnect(ws: WebSocket) {
    // Find which client disconnected
    for (const [clientId, sock] of (this.agentsService as any).sockets) {
      if (sock === ws) {
        this.logger.log(`Agente desconectado: ${clientId}`);
        this.agentsService.unregister(clientId);
        await this.db.q(
          "UPDATE clients SET status='offline', updated_at=now() WHERE id=$1", [clientId]
        );
        await this.db.q(
          'INSERT INTO uptime_history (client_id, up) VALUES ($1, false)', [clientId]
        );
        break;
      }
    }
  }
}
