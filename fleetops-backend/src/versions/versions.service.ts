import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class VersionsService {
  constructor(private readonly db: DatabaseService) {}

  async findAll() {
    return this.db.q('SELECT * FROM available_versions ORDER BY created_at DESC');
  }

  async create(version: string, notes?: string) {
    return this.db.q1(
      'INSERT INTO available_versions (version, notes) VALUES ($1, $2) ON CONFLICT (version) DO UPDATE SET notes=$2 RETURNING *',
      [version, notes || null]
    );
  }

  async remove(id: number) {
    const v = await this.db.q1('SELECT id FROM available_versions WHERE id=$1', [id]);
    if (!v) throw new NotFoundException('Versión no encontrada');
    await this.db.q('DELETE FROM available_versions WHERE id=$1', [id]);
    return { ok: true };
  }
}
