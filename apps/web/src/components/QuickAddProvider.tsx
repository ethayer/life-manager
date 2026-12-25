import type { ReactNode } from 'react';
import { type QuickAddOptions, QuickAddContext } from '../lib/quickAdd';
import { NEW_TASK, useOpenTask } from '../lib/useTaskData';

/**
 * New task opens the full task form (the same one used to edit), as
 * ?task=new: the side panel on desktop, its own page on a phone.
 */
export function QuickAddProvider({ children }: { children: ReactNode }) {
  const { open } = useOpenTask();
  const start = (o: QuickAddOptions = {}) =>
    open(NEW_TASK, {
      ...(o.categoryId && { in: o.categoryId }),
      ...(o.goalId && { goal: o.goalId }),
      ...(o.someday && { someday: '1' }),
    });
  return <QuickAddContext value={start}>{children}</QuickAddContext>;
}
