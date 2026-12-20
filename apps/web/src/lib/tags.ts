import type { TagRow, TaskRow } from '@sage/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { useDevice } from './device';
import type { SyncEngine } from './sync';

/** Compares tag names the way the server does: ignoring case. */
export const sameTagName = (a: string, b: string) =>
  a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

/** A task's tag ids (rows saved before tags have none). */
export const tagIdsOf = (task: Pick<TaskRow, 'tagIds'>) => task.tagIds ?? [];

/** Every tag, A to Z. */
export function useTags(): TagRow[] | undefined {
  const { db } = useDevice();
  return useLiveQuery(
    async () =>
      (await db.tags.toArray()).sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      ),
    [db],
  );
}

/** How many open (not archived) tasks carry each tag. */
export function useTagCounts(tasks: TaskRow[] | undefined) {
  return useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of tasks ?? []) {
      if (t.deletedAt) continue;
      for (const id of tagIdsOf(t)) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }, [tasks]);
}

/** Making, renaming and deleting tags. Each writes on the device first. */
export function tagActions(engine: SyncEngine) {
  return {
    /** Makes a tag and gives back its id. */
    async create(name: string): Promise<string> {
      const id = crypto.randomUUID();
      await engine.write([
        { entity: 'tag', kind: 'put', id, data: { name: name.trim() } },
      ]);
      return id;
    },
    rename(id: string, name: string) {
      return engine.write([
        { entity: 'tag', kind: 'patch', id, data: { name: name.trim() } },
      ]);
    },
    /** Takes the tag off every task and removes it. */
    remove(id: string) {
      return engine.write([{ entity: 'tag', kind: 'delete', id }]);
    },
  };
}

export function useTagActions() {
  const { engine } = useDevice();
  return useMemo(() => tagActions(engine), [engine]);
}
