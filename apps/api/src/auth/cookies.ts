import type { CookieOptions, Request, Response } from 'express';
import { SESSION_COOKIE, SESSION_DAYS } from './sessions.service.js';

function options(req: Request): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    // HTTPS behind Nginx Proxy Manager (trust proxy is on); plain HTTP in dev.
    secure: req.secure,
    path: '/',
  };
}

export function setSessionCookie(req: Request, res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, {
    ...options(req),
    maxAge: SESSION_DAYS * 86_400_000,
  });
}

export function clearSessionCookie(req: Request, res: Response) {
  res.clearCookie(SESSION_COOKIE, options(req));
}

/** A short device label from the user agent, such as "Safari on iPhone". */
export function deviceLabel(req: Request): string | null {
  const ua = req.headers['user-agent'] ?? '';
  const os = /iPhone|iPad|Android|Mac OS X|Windows|Linux/.exec(ua)?.[0];
  const browser = /Edg|Firefox|Chrome|Safari/.exec(ua)?.[0];
  if (!os && !browser) return null;
  const name = { 'Mac OS X': 'Mac', Edg: 'Edge' } as Record<string, string>;
  return [browser && (name[browser] ?? browser), os && (name[os] ?? os)]
    .filter(Boolean)
    .join(' on ');
}
