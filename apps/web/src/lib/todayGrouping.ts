import { TodayGrouping, type SessionUser } from '@sage/shared';
import { api } from './api';
import { useSession, useUser } from './session';

/**
 * How the Today list is grouped. Saved to your account, so every device
 * opens Today the way you left it.
 */
export function useTodayGrouping() {
  const user = useUser();
  const { signedIn } = useSession();
  const grouping = user.todayGrouping ?? TodayGrouping.MyDay;

  const setGrouping = (next: TodayGrouping) => {
    if (next === grouping) return;
    // Shown straight away, and kept on this device if the save can't go.
    signedIn({ ...user, todayGrouping: next } satisfies SessionUser);
    if (user.viewedBy) return;
    void api<SessionUser>('/auth/me', {
      method: 'PATCH',
      body: { todayGrouping: next },
    }).catch(() => undefined);
  };

  return [grouping, setGrouping] as const;
}
