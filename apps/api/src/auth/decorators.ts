import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Permission } from '@sage/shared';
import type { AuthUser } from './auth-user.js';

export const PUBLIC_KEY = 'sage:public';
export const PERMISSIONS_KEY = 'sage:permissions';
export const VIEWING_KEY = 'sage:viewing';

/** Open to anyone, signed in or not. Everything else needs a session. */
export const Public = () => SetMetadata(PUBLIC_KEY, true);

/**
 * While an admin views the app as someone, every change is refused. These
 * say otherwise for one route: 'allow' lets a change through (such as
 * exiting), 'deny' also turns away reads (such as their two-factor setup).
 */
export const WhileViewing = (rule: 'allow' | 'deny') =>
  SetMetadata(VIEWING_KEY, rule);

/** Needs every listed permission. */
export const Requires = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest<{ user: AuthUser }>().user,
);
