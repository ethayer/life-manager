import { type CategoryRow, listView, type TaskRow } from '@sage/shared';
import { useMemo } from 'react';
import { useNow } from './device';
import { useTaskActions, useTasks } from './useTaskData';

/** How many are due today (overdue ones too), and how many are open. */
export function summarize(tasks: TaskRow[], today: string, now: Date) {
  const v = listView(tasks, today, now);
  return {
    open: v.today.length + v.upcoming.length + v.someday.length,
    dueToday: v.today.length,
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
