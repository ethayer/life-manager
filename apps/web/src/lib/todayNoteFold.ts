import type { SessionUser } from '@sage/shared';
import { api } from './api';
import { useSession, useUser } from './session';

/**
 * Whether the Keep in Mind note is open or folded to its quiet line.
 * Saved to your account, so every device shows it the way you left it.
 */
export function useTodayNoteOpen() {
  const user = useUser();
  const { signedIn } = useSession();
  const open = !user.todayNoteClosed;

  const toggle = () => {
    // Shown straight away, and kept on this device if the save can't go.
    signedIn({ ...user, todayNoteClosed: open } satisfies SessionUser);
    if (user.viewedBy) return;
    void api<SessionUser>('/auth/me', {
      method: 'PATCH',
      body: { todayNoteClosed: open },
    }).catch(() => undefined);
  };

  return [open, toggle] as const;
}
