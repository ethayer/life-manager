import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type Permission, VIEWING_READ_ONLY } from '@sage/shared';
import type { Request } from 'express';
import type { AuthUser } from './auth-user.js';
import { PERMISSIONS_KEY, PUBLIC_KEY, VIEWING_KEY } from './decorators.js';
import { SESSION_COOKIE, SessionsService } from './sessions.service.js';

export function requestToken(req: Request): string | null {
  const bearer = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
  const cookie = (req.cookies as Record<string, string> | undefined)?.[
    SESSION_COOKIE
  ];
  return bearer ?? (cookie || null);
}

/** Reads; everything else changes something. */
const READS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Runs on every route. Attaches the signed-in user, turns away anyone not
 * signed in unless the route is @Public(), and checks @Requires(...).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionsService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (ctx.getType() !== 'http') return true;
    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const targets = [ctx.getHandler(), ctx.getClass()];

    const token = requestToken(req);
    if (token) req.user = (await this.sessions.resolve(token)) ?? undefined;

    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, targets))
      return true;
    if (!req.user) throw new UnauthorizedException('Please sign in.');

    if (req.user.viewedBy) {
      const rule = this.reflector.getAllAndOverride<'allow' | 'deny'>(
        VIEWING_KEY,
        targets,
      );
      if (rule === 'deny' || (rule !== 'allow' && !READS.has(req.method))) {
        throw new ForbiddenException({
          statusCode: 403,
          code: VIEWING_READ_ONLY,
          message: `You’re viewing as ${req.user.displayName}, so changes are off.`,
        });
      }
    }

    const needed =
      this.reflector.getAllAndOverride<Permission[]>(
        PERMISSIONS_KEY,
        targets,
      ) ?? [];
    if (!needed.every((p) => req.user!.permissions.includes(p))) {
      throw new ForbiddenException('That isn’t available to your role.');
    }
    return true;
  }
}
