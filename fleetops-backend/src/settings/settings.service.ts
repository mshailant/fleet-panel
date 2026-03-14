import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CryptoService }   from '../crypto/crypto.service';

@Injectable()
export class SettingsService {
  constructor(
    private readonly db:     DatabaseService,
    private readonly crypto: CryptoService,
  ) {}

  async getAll() {
    const rows = await this.db.q('SELECT key, value FROM settings');
    const s    = Object.fromEntries(rows.map(r => [r.key, r.value]));
    if (s.owncloud_pass) { s.owncloud_pass_set = true; delete s.owncloud_pass; }
    return s;
  }

  async upsert(data: Record<string, string>) {
    for (const [k, v] of Object.entries(data)) {
      if (v === undefined || v === null) continue;
      const val = k === 'owncloud_pass' && v ? this.crypto.encrypt(v) : v;
      await this.db.q(
        'INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value',
        [k, val],
      );
    }
    return { ok: true };
  }

  async getOwncloudCreds() {
    const rows = await this.db.q("SELECT key, value FROM settings WHERE key LIKE 'owncloud_%'");
    const s    = Object.fromEntries(rows.map(r => [r.key, r.value]));
    return {
      url:  s.owncloud_url  || '',
      user: s.owncloud_user || '',
      pass: s.owncloud_pass ? this.crypto.decrypt(s.owncloud_pass) : '',
    };
  }
}
