import { VIEWING_READ_ONLY } from '@sage/shared';

/** Fired when a change is refused because you're viewing as someone. */
export const READ_ONLY_EVENT = 'sage:read-only';

/** A failed API call, with the server's message ready to show. */
export class ApiError extends Error {
  readonly status: number;
  /** A machine-readable reason, such as step_up_required. */
  readonly code: string | null;
  constructor(status: number, message: string, code: string | null = null) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function messageFrom(body: unknown, status: number): string {
  const m = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(m) && typeof m[0] === 'string') return m[0];
  if (typeof m === 'string') return m;
  return status >= 500
    ? 'Something went wrong on the server. Please try again.'
    : 'That didn’t work. Please try again.';
}

/** JSON over fetch, with the session cookie, against /api. */
export async function api<T>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
    credentials: 'same-origin',
    headers:
      init.body === undefined
        ? undefined
        : { 'Content-Type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const body: unknown =
    res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const code = (body as { code?: unknown } | null)?.code;
    // Viewing as someone: let the banner say why nothing changed.
    if (code === VIEWING_READ_ONLY) {
      window.dispatchEvent(new Event(READ_ONLY_EVENT));
    }
    throw new ApiError(
      res.status,
      messageFrom(body, res.status),
      typeof code === 'string' ? code : null,
    );
  }
  return body as T;
}
