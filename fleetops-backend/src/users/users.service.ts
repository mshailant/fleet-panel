import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Role }            from '../auth/roles.enum';
import * as bcrypt         from 'bcrypt';

export interface CreateUserDto {
  username: string;
  password: string;
  role:     Role;
  fullName?: string;
  email?:   string;
}

export interface UpdateUserDto {
  role?:     Role;
  fullName?: string;
  email?:    string;
  password?: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly db: DatabaseService) {}

  async findAll() {
    const rows = await this.db.q(
      'SELECT id, username, role, full_name, email, created_at FROM users ORDER BY created_at ASC'
    );
    return rows;
  }

  async findOne(id: number) {
    const row = await this.db.q1(
      'SELECT id, username, role, full_name, email, created_at FROM users WHERE id = $1', [id]
    );
    if (!row) throw new NotFoundException('Usuario no encontrado');
    return row;
  }

  async create(dto: CreateUserDto) {
    const existing = await this.db.q1('SELECT id FROM users WHERE username = $1', [dto.username]);
    if (existing) throw new BadRequestException('El usuario ya existe');

    const hash = await bcrypt.hash(dto.password, 12);
    const row  = await this.db.q1(`
      INSERT INTO users (username, password, role, full_name, email)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, username, role, full_name, email, created_at
    `, [dto.username, hash, dto.role || Role.Viewer, dto.fullName || null, dto.email || null]);

    return row;
  }

  async update(id: number, dto: UpdateUserDto, requesterId: number) {
    const user = await this.db.q1('SELECT * FROM users WHERE id = $1', [id]);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    // Can't demote yourself
    if (id === requesterId && dto.role && dto.role !== user.role)
      throw new ForbiddenException('No podés cambiar tu propio rol');

    const hash = dto.password ? await bcrypt.hash(dto.password, 12) : null;

    await this.db.q(`
      UPDATE users SET
        role      = COALESCE($1, role),
        full_name = COALESCE($2, full_name),
        email     = COALESCE($3, email),
        password  = COALESCE($4, password)
      WHERE id = $5
    `, [dto.role || null, dto.fullName || null, dto.email || null, hash, id]);

    return this.findOne(id);
  }

  async remove(id: number, requesterId: number) {
    if (id === requesterId)
      throw new ForbiddenException('No podés eliminarte a vos mismo');

    const user = await this.db.q1('SELECT id FROM users WHERE id = $1', [id]);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    await this.db.q('DELETE FROM users WHERE id = $1', [id]);
    return { ok: true };
  }
}
