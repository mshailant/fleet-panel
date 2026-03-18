import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CryptoService }   from '../crypto/crypto.service';
import * as fs             from 'fs';
import * as path           from 'path';

@Injectable()
export class ClientsService {
  private readonly keysDir: string;

  constructor(
    private readonly db:     DatabaseService,
    private readonly crypto: CryptoService,
  ) {
    this.keysDir = process.env.KEYS_DIR || '/data/keys';
    if (!fs.existsSync(this.keysDir)) fs.mkdirSync(this.keysDir, { recursive: true });
  }

  // ── Build full client response object ────────────────────────────────────────
  async buildClient(row: any) {
    if (!row) return null;
    const [containers, backups, hist] = await Promise.all([
      this.db.q('SELECT name, status, image, uptime FROM containers WHERE client_id = $1', [row.id]),
      this.db.q('SELECT id, filename, path, size_mb, status, created_at FROM backups WHERE client_id = $1 ORDER BY created_at DESC LIMIT 20', [row.id]),
      this.db.q('SELECT up FROM uptime_history WHERE client_id = $1 ORDER BY recorded_at DESC LIMIT 24', [row.id]),
    ]);

    return {
      id:              row.id,
      name:            row.name,
      ip:              row.ip,
      agentPort:       row.agent_port,
      agentToken:      row.agent_token,
      sshUser:         row.ssh_user,
      sshPort:         row.ssh_port,
      sshAuthType:     row.ssh_auth_type,
      sshKeyPath:      row.ssh_key_path,
      appContainer:    row.app_container,
      code:            row.code,
      companyId:       row.company_id,
      company:         row.company_name ? { id: row.company_id, name: row.company_name, code: row.company_code } : null,
      urlApp:          row.url_app,
      urlWeb:          row.url_web,
      plan:            row.plan,
      contact:         row.contact,
      notes:           row.notes,
      owncloudFolder:  row.owncloud_folder,
      version:         row.version,
      latestAvailable: row.latest_available,
      pendingUpdate:   row.pending_update,
      status:          row.status,
      uptime:          row.uptime,
      cpu:             row.cpu,
      ram:             row.ram,
      disk:            row.disk,
      lastSeen:        row.last_seen,
      containers,
      backups: backups.map(b => ({
        id: b.id, filename: b.filename, path: b.path,
        sizeMb: parseFloat(b.size_mb) || 0,
        status: b.status, date: b.created_at,
      })),
      history: hist.length
        ? hist.map(h => h.up ? 1 : 0).reverse()
        : Array(24).fill(0),
    };
  }

  // ── CRUD ─────────────────────────────────────────────────────────────────────
  async findAll() {
    const rows = await this.db.q('SELECT * FROM clients ORDER BY name ASC');
    return Promise.all(rows.map(r => this.buildClient(r)));
  }

  async findOne(id: string) {
    const row = await this.db.q1('SELECT * FROM clients WHERE id = $1', [id]);
    if (!row) throw new NotFoundException('Cliente no encontrado');
    return this.buildClient(row);
  }

  async create(dto: any) {
    const {
      name, ip, agentPort = 9876, agentToken,
      sshUser = 'root', sshPort = 22, sshAuthType = 'key', sshPassword,
      urlApp, urlWeb, plan = 'Basic', contact, notes, owncloudFolder,
      version = 'v1.0.0', latestAvailable = 'v1.0.0', appContainer,
    } = dto;

    const id      = `c_${Date.now()}`;
    const encPass = sshPassword ? this.crypto.encrypt(sshPassword) : null;

    await this.db.q(`
      INSERT INTO clients
        (id, name, ip, agent_port, agent_token,
         ssh_user, ssh_port, ssh_auth_type, ssh_password,
         url_app, url_web, plan, contact, notes, owncloud_folder,
         version, latest_available, app_container)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
    `, [id, name, ip, agentPort, agentToken,
        sshUser, sshPort, sshAuthType, encPass,
        urlApp, urlWeb, plan, contact, notes, owncloudFolder,
        version, latestAvailable, appContainer || null]);

    return this.findOne(id);
  }

  async update(id: string, dto: any) {
    const existing = await this.db.q1('SELECT * FROM clients WHERE id = $1', [id]);
    if (!existing) throw new NotFoundException('Cliente no encontrado');

    const {
      name, ip, agentPort, agentToken,
      sshUser, sshPort, sshAuthType, sshPassword,
      urlApp, urlWeb, plan, contact, notes, owncloudFolder,
      version, latestAvailable, pendingUpdate,
    } = dto;

    const encPass = sshPassword ? this.crypto.encrypt(sshPassword) : existing.ssh_password;

    await this.db.q(`
      UPDATE clients SET
        name=$1, ip=$2, agent_port=$3, agent_token=$4,
        ssh_user=$5, ssh_port=$6, ssh_auth_type=$7, ssh_password=$8,
        url_app=$9, url_web=$10, plan=$11, contact=$12, notes=$13,
        owncloud_folder=$14, version=$15, latest_available=$16,
        pending_update=$17, updated_at=now()
      WHERE id=$18
    `, [
      name ?? existing.name,
      ip   ?? existing.ip,
      agentPort    ?? existing.agent_port,
      agentToken   ?? existing.agent_token,
      sshUser      ?? existing.ssh_user,
      sshPort      ?? existing.ssh_port,
      sshAuthType  ?? existing.ssh_auth_type,
      encPass,
      urlApp       ?? existing.url_app,
      urlWeb       ?? existing.url_web,
      plan         ?? existing.plan,
      contact      ?? existing.contact,
      notes        ?? existing.notes,
      owncloudFolder ?? existing.owncloud_folder,
      version        ?? existing.version,
      latestAvailable ?? existing.latest_available,
      pendingUpdate   ?? existing.pending_update,
      id,
    ]);

    return this.findOne(id);
  }

  async remove(id: string) {
    const existing = await this.db.q1('SELECT id FROM clients WHERE id = $1', [id]);
    if (!existing) throw new NotFoundException('Cliente no encontrado');
    await this.db.q('DELETE FROM clients WHERE id = $1', [id]);
    // Clean up SSH key if exists
    const keyPath = path.join(this.keysDir, `${id}.pem`);
    if (fs.existsSync(keyPath)) fs.unlinkSync(keyPath);
    return { ok: true };
  }

  async uploadSshKey(id: string, file: Express.Multer.File) {
    const dest = path.join(this.keysDir, `${id}.pem`);
    fs.renameSync(file.path, dest);
    fs.chmodSync(dest, 0o600);
    await this.db.q('UPDATE clients SET ssh_key_path = $1 WHERE id = $2', [dest, id]);
    return { ok: true, path: dest };
  }

  async getDecryptedSshPassword(id: string): Promise<string> {
    const row = await this.db.q1('SELECT ssh_password FROM clients WHERE id = $1', [id]);
    if (!row?.ssh_password) return '';
    return this.crypto.decrypt(row.ssh_password);
  }
}
