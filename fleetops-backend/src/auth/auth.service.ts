import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService }                         from '@nestjs/jwt';
import { DatabaseService }                    from '../database/database.service';
import * as bcrypt                            from 'bcrypt';
import { Role }                               from './roles.enum';

@Injectable()
export class AuthService {
  constructor(
    private readonly db:  DatabaseService,
    private readonly jwt: JwtService,
  ) {}

  async login(username: string, password: string) {
    const user = await this.db.q1(
      'SELECT * FROM users WHERE username = $1', [username]
    );
    if (!user || !await bcrypt.compare(password, user.password))
      throw new UnauthorizedException('Credenciales inválidas');

    const token = this.jwt.sign({
      id:       user.id,
      username: user.username,
      role:     user.role || Role.Viewer,
    });
    return { token, username: user.username, role: user.role || Role.Viewer };
  }

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const user = await this.db.q1('SELECT * FROM users WHERE id = $1', [userId]);
    if (!await bcrypt.compare(currentPassword, user.password))
      throw new UnauthorizedException('Contraseña actual incorrecta');
    const hash = await bcrypt.hash(newPassword, 12);
    await this.db.q('UPDATE users SET password = $1 WHERE id = $2', [hash, userId]);
    return { ok: true };
  }
}
