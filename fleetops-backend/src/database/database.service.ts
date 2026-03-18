import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { Pool, QueryResultRow } from 'pg';
import * as bcrypt from 'bcrypt';

@Injectable()
export class DatabaseService implements OnModuleInit {
  private readonly logger = new Logger(DatabaseService.name);
  readonly pool: Pool;

  constructor() {
    this.pool = new Pool({
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      database: process.env.PGDATABASE || 'fleetops',
      user: process.env.PGUSER || 'fleetops',
      password: process.env.PGPASSWORD || '',
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }

  async onModuleInit() {
    await this.migrate();
    await this.seedAdmin();
  }

  // ── Query helpers ────────────────────────────────────────────────────────────
  async q<T extends QueryResultRow = any>(sql: string, params: any[] = []): Promise<T[]> {
    const { rows } = await this.pool.query<T>(sql, params);
    return rows;
  }

  async q1<T extends QueryResultRow = any>(sql: string, params: any[] = []): Promise<T | null> {
    const rows = await this.q<T>(sql, params);
    return rows[0] ?? null;
  }

  // ── Schema bootstrap ─────────────────────────────────────────────────────────
  private async migrate() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id          SERIAL PRIMARY KEY,
        username    TEXT UNIQUE NOT NULL,
        password    TEXT NOT NULL,
        role        TEXT DEFAULT 'viewer',
        full_name   TEXT,
        email       TEXT,
        created_at  TIMESTAMPTZ DEFAULT now()
      );
      -- Add columns if upgrading from older schema
      ALTER TABLE users ADD COLUMN IF NOT EXISTS role      TEXT DEFAULT 'viewer';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS email     TEXT;
      -- Ensure existing admin user keeps admin role
      UPDATE users SET role = 'admin' WHERE username = 'admin' AND (role IS NULL OR role = 'viewer');
      -- App container for version detection
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS app_container TEXT;

      CREATE TABLE IF NOT EXISTS available_versions (
        id          SERIAL PRIMARY KEY,
        version     TEXT UNIQUE NOT NULL,
        notes       TEXT,
        created_at  TIMESTAMPTZ DEFAULT now()
      );
      -- app container field
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS app_container TEXT;
      -- available versions table
      CREATE TABLE IF NOT EXISTS available_versions (
        id         SERIAL PRIMARY KEY,
        version    TEXT UNIQUE NOT NULL,
        created_at TIMESTAMPTZ DEFAULT now()
      );
      -- Add app_container column for auto version detection
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS app_container TEXT DEFAULT '';
      -- Available versions catalog
      CREATE TABLE IF NOT EXISTS available_versions (
        id          SERIAL PRIMARY KEY,
        version     TEXT UNIQUE NOT NULL,
        notes       TEXT,
        created_at  TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS settings (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      -- Companies table
      CREATE TABLE IF NOT EXISTS companies (
        id         TEXT PRIMARY KEY,
        name       TEXT NOT NULL,
        code       TEXT UNIQUE NOT NULL,
        created_at TIMESTAMPTZ DEFAULT now()
      );

      -- Add company_id and code to clients
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS company_id TEXT REFERENCES companies(id) ON DELETE SET NULL;
      ALTER TABLE clients ADD COLUMN IF NOT EXISTS code TEXT;

      CREATE TABLE IF NOT EXISTS clients (
        id               TEXT PRIMARY KEY,
        name             TEXT NOT NULL,
        ip               TEXT NOT NULL,
        agent_port       INTEGER DEFAULT 9876,
        agent_token      TEXT,
        ssh_user         TEXT DEFAULT 'root',
        ssh_port         INTEGER DEFAULT 22,
        ssh_auth_type    TEXT DEFAULT 'key',
        ssh_password     TEXT,
        ssh_key_path     TEXT,
        url_app          TEXT,
        url_web          TEXT,
        plan             TEXT DEFAULT 'Basic',
        contact          TEXT,
        notes            TEXT,
        owncloud_folder  TEXT,
        version          TEXT DEFAULT 'v1.0.0',
        latest_available TEXT DEFAULT 'v1.0.0',
        pending_update   BOOLEAN DEFAULT FALSE,
        status           TEXT DEFAULT 'unknown',
        uptime           TEXT DEFAULT '-',
        cpu              INTEGER DEFAULT 0,
        ram              INTEGER DEFAULT 0,
        disk             INTEGER DEFAULT 0,
        last_seen        TIMESTAMPTZ,
        created_at       TIMESTAMPTZ DEFAULT now(),
        updated_at       TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS containers (
        id          SERIAL PRIMARY KEY,
        client_id   TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
        name        TEXT NOT NULL,
        status      TEXT DEFAULT 'unknown',
        image       TEXT,
        uptime      TEXT
      );

      CREATE TABLE IF NOT EXISTS backups (
        id          SERIAL PRIMARY KEY,
        client_id   TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
        filename    TEXT NOT NULL,
        path        TEXT,
        size_mb     NUMERIC(10,2),
        status      TEXT DEFAULT 'ok',
        created_at  TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS uptime_history (
        id          SERIAL PRIMARY KEY,
        client_id   TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
        up          BOOLEAN DEFAULT TRUE,
        recorded_at TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS logs_cache (
        id          SERIAL PRIMARY KEY,
        client_id   TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
        container   TEXT DEFAULT 'app',
        line        TEXT,
        recorded_at TIMESTAMPTZ DEFAULT now()
      );

      CREATE INDEX IF NOT EXISTS idx_containers_client  ON containers(client_id);
      CREATE INDEX IF NOT EXISTS idx_backups_client     ON backups(client_id);
      CREATE INDEX IF NOT EXISTS idx_uptime_client_time ON uptime_history(client_id, recorded_at DESC);
      CREATE INDEX IF NOT EXISTS idx_logs_client_cont   ON logs_cache(client_id, container, recorded_at DESC);
    `);
    this.logger.log('Schema ready');
  }

  // ── Seed admin user ──────────────────────────────────────────────────────────
  private async seedAdmin() {
    const existing = await this.q1('SELECT id FROM users WHERE username = $1', ['admin']);
    if (!existing) {
      const pass = process.env.ADMIN_PASSWORD || 'fleetops123';
      const hash = await bcrypt.hash(pass, 12);
      await this.q('INSERT INTO users (username, password) VALUES ($1, $2)', ['admin', hash]);
      this.logger.log(`Admin creado → usuario: admin  password: ${pass}`);
    }
  }
}