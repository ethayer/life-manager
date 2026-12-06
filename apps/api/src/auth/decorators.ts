import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Permission } from '@sage/shared';
import type { AuthUser } from './auth-user.js';

export const PUBLIC_KEY = 'sage:public';
export const PERMISSIONS_KEY = 'sage:permissions';

/** Open to anyone, signed in or not. Everything else needs a session. */
export const Public = () => SetMetadata(PUBLIC_KEY, true);

/** Needs every listed permission. */
export const Requires = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest<{ user: AuthUser }>().user,
);
