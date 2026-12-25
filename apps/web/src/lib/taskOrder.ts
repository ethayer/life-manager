import { type TaskRow, TaskStatus, upcomingByDate } from '@sage/shared';

/**
 * Each category has one order of its own, set by dragging, in each task's
 * sortOrder. Every view of a category (the Categories list, its page, the
 * side panel) shows its tasks in that order, so a drag in one shows in all.
 * Upcoming tasks are the exception: they always run by due date, in the
 * places they hold in that order (upcomingByDate).
 */
export const byOwnOrder = (a: TaskRow, b: TaskRow) =>
  a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt);

/**
 * A category's whole order, as it's shown: every task not done or
 * archived, held too.
 */
export function categoryOrder(
  tasks: TaskRow[],
  categoryId: string,
  today: string,
  now: Date,
): string[] {
  const own = tasks
    .filter(
      (t) =>
        t.categoryId === categoryId &&
        !t.deletedAt &&
        t.status !== TaskStatus.Done,
    )
    .sort(byOwnOrder);
  return upcomingByDate(own, today, now).map((t) => t.id);
}

/**
 * Puts a moved task into the whole order, beside its new neighbours in
 * the part of the list that was showing (a group, or open tasks only).
 */
export function placeInOrder(
  whole: string[],
  shown: string[],
  moved: string,
): string[] {
  const rest = whole.filter((id) => id !== moved);
  const i = shown.indexOf(moved);
  const before = i > 0 ? shown[i - 1] : undefined;
  const after = i >= 0 ? shown[i + 1] : undefined;
  let at = rest.length;
  if (before !== undefined && rest.includes(before))
    at = rest.indexOf(before) + 1;
  else if (after !== undefined && rest.includes(after))
    at = rest.indexOf(after);
  rest.splice(at, 0, moved);
  return rest;
}

/** Where each of these tasks sits now, to save only what changed. */
export function currentPlaces(byId: Map<string, TaskRow>, ids: string[]) {
  return new Map(
    ids.map((id) => {
      const t = byId.get(id);
      return [
        id,
        { categoryId: t?.categoryId ?? '', sortOrder: t?.sortOrder ?? -1 },
      ];
    }),
  );
}
