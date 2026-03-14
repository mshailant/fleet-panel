import {
  Controller, Get, Post, Put, Delete,
  Param, Body, UseGuards, UseInterceptors,
  UploadedFile, Res, Request,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response }        from 'express';
import { JwtAuthGuard }    from '../auth/jwt.guard';
import { ClientsService }  from './clients.service';
import { AgentsService }   from '../agents/agents.service';
import { diskStorage }     from 'multer';

@Controller('clients')
@UseGuards(JwtAuthGuard)
export class ClientsController {
  constructor(
    private readonly clientsService: ClientsService,
    private readonly agentsService:  AgentsService,
  ) {}

  // ── CRUD ────────────────────────────────────────────────────────────────────
  @Get()
  findAll() { return this.clientsService.findAll(); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.clientsService.findOne(id); }

  @Post()
  create(@Body() dto: any) { return this.clientsService.create(dto); }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.clientsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.clientsService.remove(id); }

  // ── SSH Key upload ───────────────────────────────────────────────────────────
  @Post(':id/ssh-key')
  @UseInterceptors(FileInterceptor('key', {
    storage: diskStorage({ destination: process.env.KEYS_DIR || '/data/keys' }),
    limits:  { fileSize: 64 * 1024 },
  }))
  uploadSshKey(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    return this.clientsService.uploadSshKey(id, file);
  }

  // ── Agent status ─────────────────────────────────────────────────────────────
  @Get(':id/agent-status')
  agentStatus(@Param('id') id: string) {
    return { online: this.agentsService.isOnline(id) };
  }

  // ── Update via agent (SSE streaming) ────────────────────────────────────────
  @Post(':id/agent/update')
  async agentUpdate(@Param('id') id: string, @Body() body: any, @Res() res: Response) {
    this.startSse(res);
    const send = (data: string, type = 'log') =>
      res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
    try {
      await this.agentsService.sendCommand(id, 'update', { version: body.version }, send);
      send('✓ Actualización completada', 'done');
    } catch (e: any) { send(`✗ ${e.message}`, 'error'); }
    res.end();
  }

  // ── Rollback via agent (SSE streaming) ──────────────────────────────────────
  @Post(':id/agent/rollback')
  async agentRollback(@Param('id') id: string, @Body() body: any, @Res() res: Response) {
    if (!body.version) { res.status(400).json({ error: 'version requerida' }); return; }
    this.startSse(res);
    const send = (data: string, type = 'log') =>
      res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
    try {
      await this.agentsService.sendCommand(id, 'rollback', { version: body.version }, send);
      send(`✓ Rollback a ${body.version} completado`, 'done');
    } catch (e: any) { send(`✗ ${e.message}`, 'error'); }
    res.end();
  }

  // ── Restart container via agent ──────────────────────────────────────────────
  @Post(':id/agent/restart')
  async agentRestart(@Param('id') id: string, @Body() body: any) {
    const type = body.container ? 'restart' : 'restart-all';
    await this.agentsService.sendCommand(id, type, { container: body.container });
    return { ok: true };
  }

  // ── Logs via agent ───────────────────────────────────────────────────────────
  @Get(':id/agent/logs')
  async agentLogs(@Param('id') id: string) {
    const lines = await this.agentsService.sendCommand(id, 'logs', { container: 'app', tail: 100 });
    return { lines };
  }

  // ── Backup via agent (SSE streaming) ────────────────────────────────────────
  @Post(':id/agent/backup')
  async agentBackup(@Param('id') id: string, @Body() body: any, @Res() res: Response) {
    this.startSse(res);
    const send = (data: string, type = 'log') =>
      res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
    try {
      const result: any = await this.agentsService.sendCommand(
        id, 'backup',
        { dbContainer: body.dbContainer || 'db', dbUser: body.dbUser || 'postgres', dbName: body.dbName || 'app' },
        send,
      );
      send(`✓ Backup subido: ${result.filename} (${result.sizeMb} MB)`, 'done');
    } catch (e: any) { send(`✗ ${e.message}`, 'error'); }
    res.end();
  }

  // ── Health ───────────────────────────────────────────────────────────────────
  @Get('/health')
  health() { return { ok: true, ts: Date.now() }; }

  private startSse(res: Response) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
  }
}
