import { type ReactNode, useEffect, useState } from 'react';
import { api } from '../lib/api';
import {
  fetchSession,
  SessionContext,
  type SessionState,
} from '../lib/session';

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    void fetchSession().then((next) => current && setState(next));
    return () => {
      current = false;
    };
  }, [attempt]);

  return (
    <SessionContext
      value={{
        state,
        signedIn: (user) => setState({ status: 'signedIn', user }),
        signOut: async () => {
          await api('/auth/sign-out', { method: 'POST' }).catch(
            () => undefined,
          );
          setState({ status: 'signedOut' });
        },
        retry: () => {
          setState({ status: 'loading' });
          setAttempt((n) => n + 1);
        },
      }}
    >
      {children}
    </SessionContext>
  );
}
