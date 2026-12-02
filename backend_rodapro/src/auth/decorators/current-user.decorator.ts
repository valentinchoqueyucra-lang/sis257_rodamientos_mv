import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Usuario } from '../../usuarios/entities/usuario.entity';

/** Usuario autenticado (lo carga JwtStrategy.validate en request.user). */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Usuario => {
    return ctx.switchToHttp().getRequest<{ user: Usuario }>().user;
  },
);
