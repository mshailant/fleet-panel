import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class CompaniesService {
  constructor(private readonly db: DatabaseService) {}

  async findAll() {
    return this.db.q(`
      SELECT c.*, COUNT(cl.id)::int as complex_count
      FROM companies c
      LEFT JOIN clients cl ON cl.company_id = c.id
      GROUP BY c.id
      ORDER BY c.name ASC
    `);
  }

  async findOne(id: string) {
    const company = await this.db.q1('SELECT * FROM companies WHERE id=$1', [id]);
    if (!company) throw new NotFoundException('Empresa no encontrada');
    return company;
  }

  async create(name: string, code: string) {
    const existing = await this.db.q1('SELECT id FROM companies WHERE code=$1', [code]);
    if (existing) throw new BadRequestException(`Ya existe una empresa con el código ${code}`);
    const id = `co_${Date.now()}`;
    return this.db.q1(
      'INSERT INTO companies (id, name, code) VALUES ($1,$2,$3) RETURNING *',
      [id, name, code]
    );
  }

  async update(id: string, name?: string, code?: string) {
    await this.findOne(id);
    if (code) {
      const existing = await this.db.q1('SELECT id FROM companies WHERE code=$1 AND id!=$2', [code, id]);
      if (existing) throw new BadRequestException(`Ya existe una empresa con el código ${code}`);
    }
    return this.db.q1(`
      UPDATE companies SET
        name = COALESCE($1, name),
        code = COALESCE($2, code)
      WHERE id=$3 RETURNING *
    `, [name || null, code || null, id]);
  }

  async remove(id: string) {
    const count = await this.db.q1('SELECT COUNT(*)::int as n FROM clients WHERE company_id=$1', [id]);
    if (count?.n > 0) throw new BadRequestException('No se puede eliminar una empresa con complejos asignados');
    await this.db.q('DELETE FROM companies WHERE id=$1', [id]);
    return { ok: true };
  }
}
