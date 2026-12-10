import { type ReactNode, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { deleteDeviceData } from '../lib/db';
import {
  fetchSession,
  rememberUser,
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
        signedIn: (user) => {
          rememberUser(user);
          setState({ status: 'signedIn', user });
        },
        signOut: async () => {
          await api('/auth/sign-out', { method: 'POST' }).catch(
            () => undefined,
          );
          // Nothing of theirs stays on a shared device.
          if (state.status === 'signedIn') {
            await deleteDeviceData(state.user.id);
            const admin = state.user.viewedBy;
            if (admin) await deleteDeviceData(admin.id);
          }
          rememberUser(null);
          setState({ status: 'signedOut' });
        },
        reload: async () => setState(await fetchSession()),
        stopViewing: async () => {
          if (state.status !== 'signedIn' || !state.user.viewedBy) return;
          const viewed = state.user.id;
          await api('/auth/view-as/stop', { method: 'POST' });
          setState(await fetchSession());
          // Their tasks don't stay on your device.
          await deleteDeviceData(viewed);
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
