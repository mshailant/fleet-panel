import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector }  from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ROLES_KEY }  from './roles.decorator';
import { Role }       from './roles.enum';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt:       JwtService,
  ) {}

  canActivate(ctx: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);

    // No roles required — just needs to be authenticated
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const req  = ctx.switchToHttp().getRequest();
    const user = req.user;

    if (!user) throw new ForbiddenException('No autorizado');

    if (!requiredRoles.includes(user.role)) {
      throw new ForbiddenException(
        `Rol insuficiente. Se requiere: ${requiredRoles.join(' o ')}. Tu rol: ${user.role}`
      );
    }

    return true;
  }
}
