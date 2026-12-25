import {
  GoalCountPer,
  GoalStatus,
  RepeatMode,
  TaskStatus,
} from '../vocabulary.js';
import {
  addDays,
  dateInZone,
  type IsoDate,
  parts,
  toIsoDate,
  weekday,
} from './dates.js';
import { isHeld, type TaskLike } from './views.js';

/** The fields a goal's progress needs from each task. */
export interface GoalTaskLike extends TaskLike {
  goalId?: string | null;
  goalCountPer?: GoalCountPer;
}

export interface GoalLike {
  id: string;
  status: GoalStatus;
  holdUntil: string | null;
  deletedAt: string | null;
}

/** The first day of the week, month or year that `today` is in. Weeks start on Sunday. */
export function countPeriodStart(per: GoalCountPer, today: IsoDate): IsoDate {
  const { y, m } = parts(today);
  switch (per) {
    case GoalCountPer.Week:
      return addDays(today, -weekday(today));
    case GoalCountPer.Month:
      return toIsoDate(y, m, 1);
    case GoalCountPer.Year:
      return toIsoDate(y, 1, 1);
  }
}

/** "this week", "this month", "this year". */
export const COUNT_PER_LABELS: Record<GoalCountPer, string> = {
  week: 'this week',
  month: 'this month',
  year: 'this year',
};

export interface RepeatCount<T> {
  task: T;
  /** Check-offs since the start of its period. */
  times: number;
  per: GoalCountPer;
}

export interface GoalProgress<T> {
  /** One-off tasks finished. */
  done: number;
  /** One-off tasks in all, finished or not (held ones too). */
  total: number;
  /** Repeating tasks don't finish, so they count check-offs instead. */
  repeats: RepeatCount<T>[];
  /** The soonest date among tasks still to do, or null. */
  nextDue: T | null;
}

/**
 * How a goal is coming along: its one-off tasks done and in all, and how
 * often each repeating task was done this week, month or year.
 */
export function goalProgress<T extends GoalTaskLike>(
  goalId: string,
  tasks: T[],
  completions: { taskId: string; completedAt: string }[],
  today: IsoDate,
  timeZone: string,
  now = new Date(),
): GoalProgress<T> {
  const mine = tasks.filter((t) => t.goalId === goalId && !t.deletedAt);
  const oneOffs = mine.filter((t) => t.repeatMode === RepeatMode.None);
  const repeats = mine
    .filter((t) => t.repeatMode !== RepeatMode.None)
    .map((task) => {
      const per = task.goalCountPer ?? GoalCountPer.Week;
      const from = countPeriodStart(per, today);
      const times = completions.filter(
        (c) =>
          c.taskId === task.id &&
          dateInZone(timeZone, new Date(c.completedAt)) >= from,
      ).length;
      return { task, times, per };
    });
  const waiting = mine
    .filter((t) => t.status !== TaskStatus.Done && t.dueDate && !isHeld(t, now))
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  return {
    done: oneOffs.filter((t) => t.status === TaskStatus.Done).length,
    total: oneOffs.length,
    repeats,
    nextDue: waiting[0] ?? null,
  };
}

/** Every one-off task is done: time to ask about marking it achieved. */
export const readyToAchieve = (p: { done: number; total: number }) =>
  p.total > 0 && p.done === p.total;

/** On hold and not yet back. A dated hold ends on its own at holdUntil. */
export function isGoalHeld(g: GoalLike, now = new Date()): boolean {
  if (g.status !== GoalStatus.OnHold) return false;
  return !g.holdUntil || new Date(g.holdUntil) > now;
}

/** Where a goal sits on the Goals page. */
export function goalGroup(
  g: GoalLike,
  now = new Date(),
): 'active' | 'onHold' | 'achieved' {
  if (g.status === GoalStatus.Achieved) return 'achieved';
  return isGoalHeld(g, now) ? 'onHold' : 'active';
}

/** The goal a task is on, if that goal is still around (not archived). */
export function liveGoalOf<G extends GoalLike>(
  task: { goalId?: string | null },
  goals: Map<string, G>,
): G | undefined {
  const g = task.goalId ? goals.get(task.goalId) : undefined;
  return g && !g.deletedAt ? g : undefined;
}

/**
 * A goal's own order: tasks dragged into place first, in that order, then
 * the rest soonest due first (undated last), so a new goal starts sensible.
 */
export function byGoalOrder(
  a: GoalTaskLike & { goalSortOrder?: number | null },
  b: GoalTaskLike & { goalSortOrder?: number | null },
) {
  const pa = a.goalSortOrder ?? null;
  const pb = b.goalSortOrder ?? null;
  if (pa !== null || pb !== null) {
    if (pa === null) return 1;
    if (pb === null) return -1;
    if (pa !== pb) return pa - pb;
  }
  return (
    (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') ||
    a.sortOrder - b.sortOrder ||
    a.title.localeCompare(b.title)
  );
}
