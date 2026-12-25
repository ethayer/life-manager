import { Priority, RepeatMode, TaskStatus } from '../vocabulary.js';
import type { IsoDate } from './dates.js';

/** The fields the list views need. */
export interface TaskLike {
  id: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: IsoDate | null;
  dueTime: string | null;
  holdUntil: string | null;
  repeatMode: RepeatMode;
  completedAt: string | null;
  deletedAt: string | null;
  sortOrder: number;
}

/** On hold and not yet back. A dated hold ends on its own at holdUntil. */
export function isHeld(t: TaskLike, now = new Date()): boolean {
  if (t.status !== TaskStatus.OnHold) return false;
  return !t.holdUntil || new Date(t.holdUntil) > now;
}

/** Back from a dated hold, but not yet touched. */
export function isBackFromHold(t: TaskLike, now = new Date()): boolean {
  return (
    t.status === TaskStatus.OnHold &&
    !!t.holdUntil &&
    new Date(t.holdUntil) <= now
  );
}

/**
 * What to save when a task is edited. Picking a date for a task that's back
 * from a hold settles it: the hold clears, so the new date alone decides
 * where the task shows.
 */
export function editPatch<
  P extends Partial<Pick<TaskLike, 'dueDate' | 'status' | 'holdUntil'>>,
>(t: TaskLike, data: P, now = new Date()): P {
  if (data.dueDate === undefined || !isBackFromHold(t, now)) return data;
  return { status: TaskStatus.Open, holdUntil: null, ...data };
}

export const isActive = (t: TaskLike, now = new Date()) =>
  !t.deletedAt && t.status !== TaskStatus.Done && !isHeld(t, now);

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export function byPriority(a: TaskLike, b: TaskLike) {
  return (
    PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
    (a.dueTime ?? '99').localeCompare(b.dueTime ?? '99') ||
    a.sortOrder - b.sortOrder ||
    a.title.localeCompare(b.title)
  );
}

export interface TodayView<T extends TaskLike> {
  /** Overdue, shown softly. */
  stillWaiting: T[];
  /** Due today, or back from a hold. */
  today: T[];
}

/** Today's lists. Tasks back from a hold join today, not Still waiting. */
export function todayView<T extends TaskLike>(
  tasks: T[],
  today: IsoDate,
  now = new Date(),
): TodayView<T> {
  const stillWaiting: T[] = [];
  const due: T[] = [];
  for (const t of tasks) {
    if (!isActive(t, now)) continue;
    if (isBackFromHold(t, now)) due.push(t);
    else if (t.dueDate && t.dueDate < today) stillWaiting.push(t);
    else if (t.dueDate === today) due.push(t);
  }
  return {
    stillWaiting: stillWaiting.sort(
      (a, b) => a.dueDate!.localeCompare(b.dueDate!) || byPriority(a, b),
    ),
    today: due.sort(byPriority),
  };
}

/** When an upcoming task is due, as a sortable key; null when it isn't upcoming. */
export function upcomingWhen(
  t: TaskLike,
  today: IsoDate,
  now = new Date(),
): string | null {
  if (!isActive(t, now) || isBackFromHold(t, now)) return null;
  if (!t.dueDate || t.dueDate <= today) return null;
  return `${t.dueDate} ${t.dueTime ?? '99'}`;
}

/**
 * The same list with its upcoming tasks soonest first. They trade only
 * the places they already hold, so every other task stays where it was
 * put. Upcoming tasks due at the same time keep their given order.
 */
export function upcomingByDate<T extends TaskLike>(
  tasks: T[],
  today: IsoDate,
  now = new Date(),
): T[] {
  const soonest = tasks
    .map((task) => ({ task, when: upcomingWhen(task, today, now) }))
    .filter((x): x is { task: T; when: string } => x.when !== null)
    .sort((a, b) => a.when.localeCompare(b.when));
  let next = 0;
  return tasks.map((t) =>
    upcomingWhen(t, today, now) === null ? t : soonest[next++].task,
  );
}

export interface CategoryView<T extends TaskLike> {
  today: T[];
  upcoming: T[];
  someday: T[];
  onHold: T[];
}

/** A category or goal page: Today (incl. overdue), Upcoming, Someday, On Hold. */
export function listView<T extends TaskLike>(
  tasks: T[],
  today: IsoDate,
  now = new Date(),
): CategoryView<T> {
  const view: CategoryView<T> = {
    today: [],
    upcoming: [],
    someday: [],
    onHold: [],
  };
  for (const t of tasks) {
    if (t.deletedAt || t.status === TaskStatus.Done) continue;
    if (isHeld(t, now)) view.onHold.push(t);
    else if (isBackFromHold(t, now) || (t.dueDate && t.dueDate <= today))
      view.today.push(t);
    else if (t.dueDate) view.upcoming.push(t);
    else view.someday.push(t);
  }
  view.today.sort(byPriority);
  view.upcoming.sort(
    (a, b) => a.dueDate!.localeCompare(b.dueDate!) || byPriority(a, b),
  );
  view.someday.sort(byPriority);
  view.onHold.sort(
    (a, b) =>
      (a.holdUntil ?? '9').localeCompare(b.holdUntil ?? '9') ||
      byPriority(a, b),
  );
  return view;
}
