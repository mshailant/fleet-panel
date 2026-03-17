import {
  Controller, Get, Post, Put, Delete,
  Param, Body, UseGuards, UseInterceptors,
  UploadedFile, Res, Request,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response }        from 'express';
import { JwtAuthGuard }    from '../auth/jwt.guard';
import { RolesGuard }      from '../auth/roles.guard';
import { Roles }           from '../auth/roles.decorator';
import { Role }            from '../auth/roles.enum';
import { ClientsService }  from './clients.service';
import { AgentsService }   from '../agents/agents.service';
import { diskStorage }     from 'multer';

@Controller('clients')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClientsController {
  constructor(
    private readonly clientsService: ClientsService,
    private readonly agentsService:  AgentsService,
  ) {}

  // ── CRUD — Admin only for write ops ─────────────────────────────────
  @Get()
  findAll() { return this.clientsService.findAll(); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.clientsService.findOne(id); }

  @Post()
  @Roles(Role.Admin)
  create(@Body() dto: any) { return this.clientsService.create(dto); }

  @Put(':id')
  @Roles(Role.Admin)
  update(@Param('id') id: string, @Body() dto: any) {
    return this.clientsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  remove(@Param('id') id: string) { return this.clientsService.remove(id); }

  // ── SSH Key — Admin only ─────────────────────────────────────────────
  @Post(':id/ssh-key')
  @Roles(Role.Admin)
  @UseInterceptors(FileInterceptor('key', {
    storage: diskStorage({ destination: process.env.KEYS_DIR || '/data/keys' }),
    limits:  { fileSize: 64 * 1024 },
  }))
  uploadSshKey(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    return this.clientsService.uploadSshKey(id, file);
  }

  // ── Agent status — all roles ─────────────────────────────────────────
  @Get(':id/agent-status')
  agentStatus(@Param('id') id: string) {
    return { online: this.agentsService.isOnline(id) };
  }

  // ── Update — Admin only ──────────────────────────────────────────────
  @Post(':id/agent/update')
  @Roles(Role.Admin)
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

  // ── Rollback — Admin only ────────────────────────────────────────────
  @Post(':id/agent/rollback')
  @Roles(Role.Admin)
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

  // ── Restart — Admin + Operator ───────────────────────────────────────
  @Post(':id/agent/restart')
  @Roles(Role.Admin, Role.Operator)
  async agentRestart(@Param('id') id: string, @Body() body: any) {
    const type = body.container ? 'restart' : 'restart-all';
    await this.agentsService.sendCommand(id, type, { container: body.container });
    return { ok: true };
  }

  // ── Logs — Admin + Operator + Viewer ────────────────────────────────
  @Get(':id/agent/logs')
  async agentLogs(@Param('id') id: string) {
    const lines = await this.agentsService.sendCommand(id, 'logs', { container: 'app', tail: 100 });
    return { lines };
  }

  // ── Backup — Admin only ──────────────────────────────────────────────
  @Post(':id/agent/backup')
  @Roles(Role.Admin)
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

  // ── Health ───────────────────────────────────────────────────────────
  @Get('/health')
  health() { return { ok: true, ts: Date.now() }; }

  private startSse(res: Response) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
  }
}
