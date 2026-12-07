import type {
  CategoryRow,
  CompletionRow,
  SubTaskRow,
  TaskRow,
} from '@sage/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDevice } from './device';
import { taskActions } from './taskActions';

export function useTaskActions() {
  const { engine, user } = useDevice();
  return useMemo(
    () => taskActions(engine, user.timezone),
    [engine, user.timezone],
  );
}

/** Categories in their order, without archived ones. */
export function useCategories(): CategoryRow[] | undefined {
  const { db } = useDevice();
  return useLiveQuery(
    async () =>
      (await db.categories.toArray())
        .filter((c) => !c.deletedAt)
        .sort(
          (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
        ),
    [db],
  );
}

/** Every task not in the Archive. */
export function useTasks(): TaskRow[] | undefined {
  const { db } = useDevice();
  return useLiveQuery(
    async () => (await db.tasks.toArray()).filter((t) => !t.deletedAt),
    [db],
  );
}

export function useTask(id: string | null): TaskRow | null | undefined {
  const { db } = useDevice();
  return useLiveQuery(
    async () => (id ? ((await db.tasks.get(id)) ?? null) : null),
    [db, id],
  );
}

export function useSubTasks(taskId: string | null): SubTaskRow[] | undefined {
  const { db } = useDevice();
  return useLiveQuery(
    async () =>
      taskId
        ? (await db.subTasks.where('taskId').equals(taskId).toArray()).sort(
            (a, b) => a.sortOrder - b.sortOrder,
          )
        : [],
    [db, taskId],
  );
}

/** Steps done and in total, per task, for the list rows. */
export function useStepCounts(): Map<string, { done: number; total: number }> {
  const { db } = useDevice();
  const rows = useLiveQuery(() => db.subTasks.toArray(), [db]);
  return useMemo(() => {
    const counts = new Map<string, { done: number; total: number }>();
    for (const s of rows ?? []) {
      const c = counts.get(s.taskId) ?? { done: 0, total: 0 };
      c.total += 1;
      if (s.done) c.done += 1;
      counts.set(s.taskId, c);
    }
    return counts;
  }, [rows]);
}

/** Check-offs at or after an instant, newest first. */
export function useCompletionsSince(
  since: string,
): CompletionRow[] | undefined {
  const { db } = useDevice();
  return useLiveQuery(
    async () =>
      (
        await db.completions.where('completedAt').aboveOrEqual(since).toArray()
      ).sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    [db, since],
  );
}

/** The task open in the detail panel lives in the address, as ?task=id. */
export function useOpenTask() {
  const [params, setParams] = useSearchParams();
  const openId = params.get('task');
  const open = (id: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (id) next.set('task', id);
        else next.delete('task');
        return next;
      },
      { replace: !!openId && !!id },
    );
  return { openId, open };
}
