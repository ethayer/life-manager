import type { SessionUser, SetupStatus } from '@sage/shared';
import { createContext, useContext } from 'react';
import { api, ApiError } from './api';
import { deleteDeviceData } from './db';

export type SessionState =
  | { status: 'loading' }
  | { status: 'needsSetup' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: SessionUser }
  | { status: 'unreachable' };

export interface SessionContextValue {
  state: SessionState;
  signedIn: (user: SessionUser) => void;
  signOut: () => Promise<void>;
  retry: () => void;
  /** Ask the server who this is now, such as after starting to view as someone. */
  reload: () => Promise<void>;
  /** Back to your own view, forgetting their data on this device. */
  stopViewing: () => Promise<void>;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

const LAST_USER = 'sage.lastUser';

/** Who was signed in here last, so the app opens offline. */
export function rememberUser(user: SessionUser | null) {
  if (user) localStorage.setItem(LAST_USER, JSON.stringify(user));
  else localStorage.removeItem(LAST_USER);
}

function lastUser(): SessionUser | null {
  try {
    const raw = localStorage.getItem(LAST_USER);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

/** Setup first, then who is signed in. Offline, the last person stays in. */
export async function fetchSession(): Promise<SessionState> {
  try {
    const { needsSetup } = await api<SetupStatus>('/setup');
    if (needsSetup) return { status: 'needsSetup' };
    const user = await api<SessionUser>('/auth/me');
    // Viewing as someone ended while the app was away: forget their data.
    const before = lastUser();
    if (before?.viewedBy && before.id !== user.id) {
      await deleteDeviceData(before.id);
    }
    rememberUser(user);
    return { status: 'signedIn', user };
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      rememberUser(null);
      return { status: 'signedOut' };
    }
    const user = lastUser();
    return user ? { status: 'signedIn', user } : { status: 'unreachable' };
  }
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession needs a SessionProvider');
  return ctx;
}

/** The signed-in user; only for screens behind the sign-in gate. */
export function useUser(): SessionUser {
  const { state } = useSession();
  if (state.status !== 'signedIn') throw new Error('Not signed in');
  return state.user;
}
