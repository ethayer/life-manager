import {
  describeRepeat,
  findTaskMatches,
  inArchive,
  isBackFromHold,
  isRepeating,
  type CategoryRow,
  type IsoDate,
  type TaskMatch,
  type TaskRow,
  TaskStatus,
} from '@sage/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { useDevice } from './device';
import { dueLabel, holdLabel } from './dueLabel';

/** Open first, then held, done and archived; newest change first. */
const rank = (t: TaskRow) =>
  t.deletedAt
    ? 3
    : t.status === TaskStatus.Done
      ? 2
      : t.status === TaskStatus.OnHold && !isBackFromHold(t)
        ? 1
        : 0;

/**
 * Every task a new one could be a copy of, archived ones too, and every
 * category (archived ones too) to name theirs.
 */
export function useMatchCandidates() {
  const { db } = useDevice();
  return useLiveQuery(async () => {
    const now = new Date();
    const tasks = (await db.tasks.toArray())
      .filter((t) => !t.deletedAt || inArchive(t, now))
      .sort(
        (a, b) => rank(a) - rank(b) || b.updatedAt.localeCompare(a.updatedAt),
      );
    const categories = new Map(
      (await db.categories.toArray()).map((c) => [c.id, c]),
    );
    return { tasks, categories };
  }, [db]);
}

export interface FoundMatch extends TaskMatch<TaskRow> {
  category?: CategoryRow;
}

/** Tasks you already have that look like this title, best first. */
export function useTaskMatches(title: string): FoundMatch[] {
  const data = useMatchCandidates();
  return useMemo(
    () =>
      data && title.trim()
        ? findTaskMatches(title, data.tasks).map((m) => ({
            ...m,
            category: data.categories.get(m.task.categoryId),
          }))
        : [],
    [data, title],
  );
}

/** Bringing it back would change nothing: it's already where it'd go. */
export function alreadyThere(task: TaskRow, forDate: IsoDate | null) {
  if (task.deletedAt || task.status === TaskStatus.Done) return false;
  if (task.status === TaskStatus.OnHold && !isBackFromHold(task)) return false;
  return forDate ? !!task.dueDate && task.dueDate <= forDate : true;
}

/** "Done 3 days ago", "Due Friday", "On hold until Tomorrow, 8:00 AM"… */
export function whereItIs(
  task: TaskRow,
  today: IsoDate,
  timeZone: string,
): string {
  if (task.deletedAt) return 'In the Archive';
  if (task.status === TaskStatus.Done) {
    if (!task.completedAt) return 'Done';
    const day = new Date(task.completedAt).toLocaleDateString('en-CA', {
      timeZone,
    });
    const label = dueLabel(day, today);
    return day === today || /^(Yesterday)$/.test(label)
      ? `Done ${label.toLowerCase()}`
      : `Done ${label}`;
  }
  if (task.status === TaskStatus.OnHold && !isBackFromHold(task))
    return task.holdUntil
      ? `On hold until ${holdLabel(task.holdUntil, timeZone, today)}`
      : 'On hold';
  if (!task.dueDate) return 'No date';
  if (task.dueDate === today) return 'Due today';
  if (task.dueDate < today)
    return `Overdue since ${dueLabel(task.dueDate, today)}`;
  return `Due ${dueLabel(task.dueDate, today)}`;
}

/** "Every Monday", for a repeating task. */
export const repeatNote = (task: TaskRow) =>
  isRepeating(task) ? describeRepeat(task) : null;
