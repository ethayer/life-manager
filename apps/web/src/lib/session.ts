import type { SessionUser, SetupStatus } from '@sage/shared';
import { createContext, useContext } from 'react';
import { api, ApiError } from './api';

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
}

export const SessionContext = createContext<SessionContextValue | null>(null);

/** Setup first, then who is signed in. */
export async function fetchSession(): Promise<SessionState> {
  try {
    const { needsSetup } = await api<SetupStatus>('/setup');
    if (needsSetup) return { status: 'needsSetup' };
    return { status: 'signedIn', user: await api<SessionUser>('/auth/me') };
  } catch (err) {
    return {
      status:
        err instanceof ApiError && err.status === 401
          ? 'signedOut'
          : 'unreachable',
    };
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
