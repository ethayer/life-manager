import type {
  CategoryRow,
  CompletionRow,
  DayPlacementRow,
  SubTaskRow,
  TaskRow,
} from '@sage/shared';
import { inArchive } from '@sage/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDevice } from './device';
import { TODAY_NOTE } from './db';
import { emitKind } from './kindEvents';
import { taskActions } from './taskActions';

export function useTaskActions() {
  const { engine, user } = useDevice();
  return useMemo(() => {
    const actions = taskActions(engine, user.timezone);
    // Check-offs and holds tell kind words, after they're saved here.
    return {
      ...actions,
      complete: (...args: Parameters<typeof actions.complete>) => {
        const done = actions.complete(...args);
        void done.then((undo) => emitKind('checked', args[0], undo));
        return done;
      },
      hold: (...args: Parameters<typeof actions.hold>) => {
        const held = actions.hold(...args);
        void Promise.resolve(held).then(() => emitKind('letGo', args[0]));
        return held;
      },
    };
  }, [engine, user.timezone]);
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

/** What's in the Archive, most recently archived first. */
export function useArchive():
  | {
      categories: CategoryRow[];
      tasks: TaskRow[];
      /** Every category, archived ones too, to name a task's. */
      allCategories: Map<string, CategoryRow>;
    }
  | undefined {
  const { db } = useDevice();
  return useLiveQuery(async () => {
    const now = new Date();
    const newest = (a: { deletedAt: string | null }, b: typeof a) =>
      b.deletedAt!.localeCompare(a.deletedAt!);
    const categories = await db.categories.toArray();
    return {
      categories: categories.filter((c) => inArchive(c, now)).sort(newest),
      tasks: (await db.tasks.toArray())
        .filter((t) => inArchive(t, now))
        .sort(newest),
      allCategories: new Map(categories.map((c) => [c.id, c])),
    };
  }, [db]);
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

/** Where you put tasks on My day, recent days included. */
export function useDayPlacements(): DayPlacementRow[] | undefined {
  const { db } = useDevice();
  return useLiveQuery(() => db.dayPlacements.toArray(), [db]);
}

/** Your lasting note on Today: '' when empty, undefined while loading. */
export function useTodayNote(): string | undefined {
  const { db } = useDevice();
  return useLiveQuery(
    async () => (await db.getMeta<string | null>(TODAY_NOTE, null)) ?? '',
    [db],
  );
}

/** The ?task= value for the New task form. */
export const NEW_TASK = 'new';

/**
 * The task open in the detail panel lives in the address, as ?task=id, or
 * ?task=new (with &in=category, &goal and &someday) for a new one.
 */
export function useOpenTask() {
  const [params, setParams] = useSearchParams();
  const openId = params.get('task');
  const open = (id: string | null, extra: Record<string, string> = {}) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const k of ['task', 'in', 'someday', 'goal']) next.delete(k);
        if (id) next.set('task', id);
        for (const [k, v] of Object.entries(extra)) next.set(k, v);
        return next;
      },
      { replace: !!openId && !!id },
    );
  return {
    openId,
    open,
    newIn: params.get('in'),
    newGoal: params.get('goal'),
    newSomeday: params.has('someday'),
  };
}
