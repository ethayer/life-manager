import { Priority } from '../vocabulary.js';
import { daysBetween, type IsoDate } from './dates.js';
import { byPriority, type TaskLike } from './views.js';

/** Where someone put a task on one day's My day list. */
export interface DayPlacementLike {
  taskId: string;
  date: IsoDate;
  /** 0-based. */
  position: number;
  /** How long that day's list was. */
  listSize: number;
}

/** Days of history that still count. */
export const DAY_ORDER_HISTORY_DAYS = 14;
/** A placement's weight halves every this many days. */
const HALF_LIFE_DAYS = 3;
/** Where a task with no history starts, top (0) to bottom (1). */
const PRIORITY_SEED: Record<Priority, number> = {
  [Priority.High]: 0.2,
  [Priority.Medium]: 0.5,
  [Priority.Low]: 0.8,
};
/** A gentle pull toward the priority spot, even with history. */
const SEED_WEIGHT = 0.2;

const spot = (p: DayPlacementLike) =>
  p.listSize > 1 ? p.position / (p.listSize - 1) : 0.5;

/**
 * Where each task sits on My day, 0 (top) to 1 (bottom). A task placed
 * today keeps exactly that spot. Otherwise recent days decide, the most
 * recent counting most, and a task with no history starts by priority.
 */
export function dayScores<T extends TaskLike>(
  tasks: T[],
  placements: DayPlacementLike[],
  today: IsoDate,
): Map<string, number> {
  const todays = new Map<string, number>();
  const sums = new Map<string, { w: number; s: number }>();
  for (const p of placements) {
    const age = daysBetween(p.date, today);
    if (age === 0) todays.set(p.taskId, spot(p));
    if (age < 1 || age > DAY_ORDER_HISTORY_DAYS) continue;
    const w = Math.pow(0.5, (age - 1) / HALF_LIFE_DAYS);
    const acc = sums.get(p.taskId) ?? { w: 0, s: 0 };
    acc.w += w;
    acc.s += w * spot(p);
    sums.set(p.taskId, acc);
  }
  const scores = new Map<string, number>();
  for (const t of tasks) {
    const seed = PRIORITY_SEED[t.priority] ?? 0.5;
    const today_ = todays.get(t.id);
    const acc = sums.get(t.id);
    scores.set(
      t.id,
      today_ ??
        (acc ? (acc.s + SEED_WEIGHT * seed) / (acc.w + SEED_WEIGHT) : seed),
    );
  }
  return scores;
}

/** My day: today's tasks in the order you've been putting them. */
export function orderMyDay<T extends TaskLike>(
  tasks: T[],
  placements: DayPlacementLike[],
  today: IsoDate,
): T[] {
  const scores = dayScores(tasks, placements, today);
  return [...tasks].sort(
    (a, b) => scores.get(a.id)! - scores.get(b.id)! || byPriority(a, b),
  );
}
