import {
  addDays,
  type CategoryRow,
  daysBetween,
  listView,
  parts,
  type TaskRow,
} from '@sage/shared';
import { useMemo } from 'react';
import { useNow } from './device';
import { useTaskActions, useTasks } from './useTaskData';

/** "today", "tomorrow", "Sat" or "Dec 20": short, for a summary line. */
function shortDay(date: string, today: string) {
  if (date === today) return 'today';
  if (date === addDays(today, 1)) return 'tomorrow';
  const { y, m, d } = parts(date);
  const at = new Date(Date.UTC(y, m - 1, d, 12));
  const days = daysBetween(today, date);
  return at.toLocaleDateString(
    undefined,
    days > -7 && days < 7
      ? { weekday: 'short', timeZone: 'UTC' }
      : { month: 'short', day: 'numeric', timeZone: 'UTC' },
  );
}

/**
 * How many are due today (overdue ones too), how many are open, and
 * what's next: "Clean the gutters, Sat".
 */
export function summarize(tasks: TaskRow[], today: string, now: Date) {
  const v = listView(tasks, today, now);
  const open = v.today.length + v.upcoming.length + v.someday.length;
  const dated = [...v.today, ...v.upcoming].filter((t) => t.dueDate);
  const next = dated.sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))[0];
  return {
    open,
    dueToday: v.today.length,
    next: next ? `${next.title}, ${shortDay(next.dueDate!, today)}` : null,
  };
}

/** A summary line per category, and how many open tasks have none. */
export function useCategorySummaries(categories: CategoryRow[] | undefined) {
  const tasks = useTasks();
  const now = useNow();
  const today = useTaskActions().today();
  return useMemo(() => {
    const groups = new Map<string, TaskRow[]>();
    for (const t of tasks ?? []) {
      const list = groups.get(t.categoryId) ?? [];
      list.push(t);
      groups.set(t.categoryId, list);
    }
    const byCategory = new Map<string, ReturnType<typeof summarize>>();
    const known = new Set((categories ?? []).map((c) => c.id));
    for (const c of categories ?? [])
      byCategory.set(c.id, summarize(groups.get(c.id) ?? [], today, now));
    let uncategorized = 0;
    for (const [id, list] of groups) {
      if (known.has(id)) continue;
      const v = listView(list, today, now);
      uncategorized +=
        v.today.length + v.upcoming.length + v.someday.length + v.onHold.length;
    }
    return { byCategory, uncategorized };
  }, [tasks, categories, today, now]);
}
