import type {
  AffirmationRow,
  CategoryRow,
  CompletionRow,
  DayPlacementRow,
  GoalRow,
  SubTaskRow,
  SyncOp,
  TagRow,
  TaskRow,
} from '@sage/shared';
import Dexie, { type EntityTable } from 'dexie';

/** A change made on this device and not yet taken by the server. */
export interface OutboxOp extends SyncOp {
  seq?: number;
}

/** The meta row holding your lasting note on Today. */
export const TODAY_NOTE = 'todayNote';

interface Meta {
  key: string;
  value: unknown;
}

/**
 * This device's copy of one person's tasks (IndexedDB), so Sage works
 * offline. Every write lands here first and waits in the outbox until
 * the server takes it.
 */
export class SageDb extends Dexie {
  tasks!: EntityTable<TaskRow, 'id'>;
  subTasks!: EntityTable<SubTaskRow, 'id'>;
  categories!: EntityTable<CategoryRow, 'id'>;
  completions!: EntityTable<CompletionRow, 'id'>;
  dayPlacements!: EntityTable<DayPlacementRow, 'id'>;
  affirmations!: EntityTable<AffirmationRow, 'id'>;
  tags!: EntityTable<TagRow, 'id'>;
  goals!: EntityTable<GoalRow, 'id'>;
  outbox!: EntityTable<OutboxOp, 'seq'>;
  meta!: EntityTable<Meta, 'key'>;

  constructor(userId: string) {
    super(dbName(userId));
    this.version(1).stores({
      tasks: 'id, categoryId, dueDate, status',
      subTasks: 'id, taskId',
      categories: 'id',
      completions: 'id, taskId, completedAt',
      outbox: '++seq',
      meta: 'key',
    });
    // Where you put tasks on My day, to learn the next day's order.
    this.version(2).stores({ dayPlacements: 'id, date' });
    // Kind phrases, picked on the device so they follow the day as it goes.
    // Forgetting the cursor makes the next pull a full one, which fills it.
    this.version(3)
      .stores({ affirmations: 'id, bucket' })
      .upgrade((tx) => tx.table('meta').delete('cursor'));
    // Tags, and each task's tagIds: a full pull fills both.
    this.version(4)
      .stores({ tags: 'id' })
      .upgrade((tx) => tx.table('meta').delete('cursor'));
    // Goals, and each task's goal: a full pull fills both.
    this.version(5)
      .stores({ goals: 'id', tasks: 'id, categoryId, dueDate, status, goalId' })
      .upgrade((tx) => tx.table('meta').delete('cursor'));
    // The note on Today, kept in meta: a full pull brings it.
    this.version(6)
      .stores({})
      .upgrade((tx) => tx.table('meta').delete('cursor'));
  }

  async getMeta<T>(key: string, fallback: T): Promise<T> {
    const row = await this.meta.get(key);
    return row ? (row.value as T) : fallback;
  }

  setMeta(key: string, value: unknown) {
    return this.meta.put({ key, value });
  }
}

const dbName = (userId: string) => `sage-${userId}`;

/** Forget everything this device kept for someone, on sign-out. */
export async function deleteDeviceData(userId: string) {
  await Dexie.delete(dbName(userId)).catch(() => undefined);
}
