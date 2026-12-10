import type { SessionUser } from '@sage/shared';
import { useEffect, useRef } from 'react';
import { api } from './api';
import { useSession, useUser } from './session';

/**
 * Which categories are open on the Categories list. They start open; the
 * ones you close are saved to your account, so every device and every
 * visit shows them as you left them.
 */
export function useOpenCategories() {
  const user = useUser();
  const { signedIn } = useSession();
  const closed = new Set(user.closedCategoryIds ?? []);
  // Quick taps send one save with the latest list.
  const latest = useRef(user);
  latest.current = user;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef(false);
  const send = () => {
    pending.current = false;
    // Viewing as someone: open and close their categories here only.
    if (latest.current.viewedBy) return;
    void api<SessionUser>('/auth/me', {
      method: 'PATCH',
      body: { closedCategoryIds: latest.current.closedCategoryIds },
    }).catch(() => undefined);
  };
  // Leaving the page straight after a tap still saves it.
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (pending.current) send();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const toggle = (id: string, open?: boolean) => {
    const now = new Set(latest.current.closedCategoryIds ?? []);
    const opening = open ?? now.has(id);
    if (opening === !now.has(id)) return;
    if (opening) now.delete(id);
    else now.add(id);
    const next: SessionUser = {
      ...latest.current,
      closedCategoryIds: [...now],
    };
    latest.current = next;
    // Shown straight away, and kept on this device if the save can't go.
    signedIn(next);
    clearTimeout(timer.current);
    pending.current = true;
    timer.current = setTimeout(send, 400);
  };

  return { isOpen: (id: string) => !closed.has(id), toggle };
}
