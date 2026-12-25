import type {
  AffirmationRow,
  CategoryRow,
  CompletionRow,
  DayOrderPut,
  GoalRow,
  PullResult,
  PushResult,
  SubTaskRow,
  SyncEntity,
  SyncOp,
  TaskRow,
  TodayNotePut,
} from '@sage/shared';
import { api, ApiError, READ_ONLY_EVENT } from './api';
import { type OutboxOp, type SageDb, TODAY_NOTE } from './db';

const PUSH_BATCH = 200;
const CURSOR = 'cursor';

/**
 * Applies one op to this device's copy. The same code runs for a fresh
 * local change and when replaying unsent changes over a pull, so what you
 * see always matches what the server will end up with.
 */
async function applyLocal(db: SageDb, op: SyncOp, userId: string) {
  const now = new Date().toISOString();
  const data = (op.data ?? {}) as Record<string, unknown>;
  switch (op.entity) {
    case 'category': {
      const prev = await db.categories.get(op.id);
      // Delete now, from the Archive: gone from every device.
      if (op.kind === 'patch' && data.coldStoredAt) {
        await db.categories.delete(op.id);
        return;
      }
      if (op.kind === 'put')
        await db.categories.put({
          ...(data as Pick<CategoryRow, 'name' | 'icon' | 'sortOrder'>),
          description: (data.description as string | null) ?? null,
          notes: (data.notes as string | null) ?? null,
          id: op.id,
          ownerUserId: prev?.ownerUserId ?? userId,
          version: prev?.version ?? 0,
          deletedAt: null,
        });
      else if (prev)
        await db.categories.put(
          op.kind === 'patch'
            ? { ...prev, ...data }
            : { ...prev, deletedAt: prev.deletedAt ?? now },
        );
      return;
    }
    case 'task': {
      const prev = await db.tasks.get(op.id);
      if (op.kind === 'patch' && data.coldStoredAt) {
        await dropTask(db, op.id);
        return;
      }
      if (op.kind === 'put') {
        await db.tasks.put({
          ...(data as Omit<TaskRow, 'ownerUserId' | 'version'>),
          tagIds: (data.tagIds as string[] | undefined) ?? prev?.tagIds ?? [],
          id: op.id,
          ownerUserId: prev?.ownerUserId ?? userId,
          version: prev?.version ?? 0,
          createdAt: prev?.createdAt ?? now,
          updatedAt: now,
        });
      } else if (prev) {
        await db.tasks.put(
          op.kind === 'patch'
            ? { ...prev, ...data, updatedAt: now }
            : { ...prev, deletedAt: prev.deletedAt ?? now },
        );
      }
      return;
    }
    case 'subTask': {
      const prev = await db.subTasks.get(op.id);
      if (op.kind === 'delete') await db.subTasks.delete(op.id);
      else if (op.kind === 'put')
        await db.subTasks.put({
          ...(data as Omit<SubTaskRow, 'version'>),
          id: op.id,
          version: prev?.version ?? 0,
        });
      else if (prev) await db.subTasks.put({ ...prev, ...data });
      return;
    }
    case 'completion': {
      if (op.kind === 'delete') await db.completions.delete(op.id);
      else if (op.kind === 'put')
        await db.completions.put({
          ...(data as Omit<CompletionRow, 'version' | 'completedByUserId'>),
          id: op.id,
          completedByUserId: userId,
          version: 0,
        });
      return;
    }
    case 'dayOrder': {
      // The day's whole list replaces what was there.
      const { date, taskIds } = data as DayOrderPut;
      await db.dayPlacements.where('date').equals(date).delete();
      await db.dayPlacements.bulkPut(
        taskIds.map((taskId, position) => ({
          id: crypto.randomUUID(),
          taskId,
          date,
          position,
          listSize: taskIds.length,
        })),
      );
      return;
    }
    case 'todayNote': {
      await db.setMeta(TODAY_NOTE, (data as TodayNotePut).text);
      return;
    }
    case 'tag': {
      const prev = await db.tags.get(op.id);
      if (op.kind === 'delete') await dropTag(db, op.id);
      else if (op.kind === 'put')
        await db.tags.put({
          name: data.name as string,
          id: op.id,
          ownerUserId: prev?.ownerUserId ?? userId,
          version: prev?.version ?? 0,
        });
      else if (prev) await db.tags.put({ ...prev, ...data });
      return;
    }
    case 'goal': {
      const prev = await db.goals.get(op.id);
      if (op.kind === 'patch' && data.coldStoredAt) {
        await dropGoal(db, op.id);
        return;
      }
      if (op.kind === 'put')
        await db.goals.put({
          ...(data as Omit<
            GoalRow,
            'id' | 'ownerUserId' | 'version' | 'deletedAt'
          >),
          id: op.id,
          ownerUserId: prev?.ownerUserId ?? userId,
          version: prev?.version ?? 0,
          deletedAt: null,
        });
      else if (prev)
        await db.goals.put(
          op.kind === 'patch'
            ? { ...prev, ...data }
            : { ...prev, deletedAt: prev.deletedAt ?? now },
        );
      return;
    }
    case 'affirmation': {
      const prev = await db.affirmations.get(op.id);
      if (op.kind === 'patch' && data.coldStoredAt) {
        await db.affirmations.delete(op.id);
        return;
      }
      if (op.kind === 'put')
        await db.affirmations.put({
          ...(data as Pick<
            AffirmationRow,
            'bucket' | 'text' | 'conditions' | 'enabled'
          >),
          defaultKey: (data.defaultKey as string | null) ?? null,
          icon: (data.icon as string | null | undefined) ?? null,
          id: op.id,
          // The household's phrases are shared by everyone in it.
          ownerUserId: null,
          version: prev?.version ?? 0,
          deletedAt: null,
        });
      else if (prev)
        await db.affirmations.put(
          op.kind === 'patch'
            ? { ...prev, ...data }
            : { ...prev, deletedAt: prev.deletedAt ?? now },
        );
      return;
    }
  }
}

/** A task leaves this device with its steps and check-offs. */
async function dropTask(db: SageDb, id: string) {
  await db.tasks.delete(id);
  await db.subTasks.where('taskId').equals(id).delete();
  await db.completions.where('taskId').equals(id).delete();
}

/** A tag leaves this device, and every task here lets go of it. */
async function dropTag(db: SageDb, id: string) {
  await db.tags.delete(id);
  await db.tasks
    .filter((t) => !!t.tagIds?.includes(id))
    .modify((t) => {
      t.tagIds = t.tagIds!.filter((x) => x !== id);
    });
}

/** A goal leaves this device for good, and its tasks let go of it. */
async function dropGoal(db: SageDb, id: string) {
  await db.goals.delete(id);
  await db.tasks.where('goalId').equals(id).modify({ goalId: null });
}

export type SyncState = 'idle' | 'syncing' | 'offline';

/**
 * Pushes the outbox, then pulls what changed since the last cursor.
 * Runs one pass at a time; a call during a pass queues one more.
 */
export class SyncEngine {
  private running: Promise<void> | null = null;
  private again = false;
  private listeners = new Set<(s: SyncState) => void>();
  state: SyncState = 'idle';

  readonly db: SageDb;
  readonly userId: string;

  /** Viewing as someone: show their tasks, change nothing. */
  readonly readOnly: boolean;

  constructor(db: SageDb, userId: string, readOnly = false) {
    this.db = db;
    this.userId = userId;
    this.readOnly = readOnly;
  }

  /** Records local changes and sends them when it can. */
  async write(ops: Array<Omit<SyncOp, 'opId'>>) {
    if (this.readOnly) {
      window.dispatchEvent(new Event(READ_ONLY_EVENT));
      return;
    }
    const full = ops.map((o) => ({ ...o, opId: crypto.randomUUID() }));
    await this.db.transaction(
      'rw',
      [
        this.db.categories,
        this.db.tasks,
        this.db.subTasks,
        this.db.completions,
        this.db.dayPlacements,
        this.db.affirmations,
        this.db.tags,
        this.db.goals,
        this.db.outbox,
        this.db.meta,
      ],
      async () => {
        for (const op of full) {
          await applyLocal(this.db, op, this.userId);
          await this.db.outbox.add(op);
        }
      },
    );
    this.sync();
  }

  sync(): Promise<void> {
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = this.pass().finally(() => {
      this.running = null;
      if (this.again) {
        this.again = false;
        void this.sync();
      }
    });
    return this.running;
  }

  subscribe(fn: (s: SyncState) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** The server's latest cursor is ahead of ours. */
  async behind(cursor: number) {
    if (cursor > (await this.db.getMeta(CURSOR, 0))) void this.sync();
  }

  private setState(s: SyncState) {
    this.state = s;
    for (const fn of this.listeners) fn(s);
  }

  private async pass() {
    this.setState('syncing');
    try {
      const refused = await this.push();
      await this.pull(refused);
      this.setState('idle');
    } catch (err) {
      // Offline or the server is away: everything stays in the outbox.
      if (!(err instanceof ApiError) || err.status >= 500 || err.status === 0)
        this.setState('offline');
      else this.setState('idle');
    }
  }

  /** Sends the outbox in order. True if the server refused anything. */
  private async push(): Promise<boolean> {
    let refused = false;
    for (;;) {
      const batch = await this.db.outbox
        .orderBy('seq')
        .limit(PUSH_BATCH)
        .toArray();
      if (!batch.length) return refused;
      const result = await api<PushResult>('/sync', {
        body: {
          ops: batch.map((o) => ({
            opId: o.opId,
            entity: o.entity,
            kind: o.kind,
            id: o.id,
            data: o.data,
          })),
        },
      });
      if (result.rejected.length) {
        refused = true;
        console.warn('Sage: the server refused changes', result.rejected);
      }
      // Refused ops are dropped too; a fresh pull puts things right.
      await this.db.outbox.bulkDelete(batch.map((o) => o.seq!));
    }
  }

  private async pull(fresh: boolean) {
    const since = fresh ? 0 : await this.db.getMeta(CURSOR, 0);
    const res = await api<PullResult>(`/sync?since=${since}`);
    const { db } = this;
    await db.transaction(
      'rw',
      [
        db.tasks,
        db.subTasks,
        db.categories,
        db.completions,
        db.dayPlacements,
        db.affirmations,
        db.tags,
        db.goals,
        db.outbox,
        db.meta,
      ],
      async () => {
        if (res.full) {
          await Promise.all([
            db.tasks.clear(),
            db.subTasks.clear(),
            db.categories.clear(),
            db.completions.clear(),
            db.affirmations.clear(),
            // An older server sends no tags; keep what's here.
            res.tags ? db.tags.clear() : undefined,
            res.goals ? db.goals.clear() : undefined,
          ]);
        }
        await db.categories.bulkPut(res.categories);
        await db.tasks.bulkPut(res.tasks);
        await db.subTasks.bulkPut(res.subTasks);
        await db.completions.bulkPut(res.completions);
        // An older server sends none; keep what's here.
        if (res.affirmations) await db.affirmations.bulkPut(res.affirmations);
        if (res.tags) await db.tags.bulkPut(res.tags);
        if (res.goals) await db.goals.bulkPut(res.goals);
        if (res.dayPlacements) {
          await db.dayPlacements.clear();
          await db.dayPlacements.bulkPut(res.dayPlacements);
        }
        if (res.todayNote !== undefined)
          await db.setMeta(TODAY_NOTE, res.todayNote);
        for (const r of res.removed) {
          if (r.entity === 'task') await dropTask(db, r.id);
          else if (r.entity === 'tag') await dropTag(db, r.id);
          else if (r.entity === 'goal') await dropGoal(db, r.id);
          else await tableFor(db, r.entity as SyncEntity)?.delete(r.id);
        }
        // Changes made while this pull was in flight still win locally.
        const pending: OutboxOp[] = await db.outbox.orderBy('seq').toArray();
        for (const op of pending) await applyLocal(db, op, this.userId);
        await db.setMeta(CURSOR, res.cursor);
      },
    );
  }
}

function tableFor(db: SageDb, entity: SyncEntity) {
  switch (entity) {
    case 'category':
      return db.categories;
    case 'task':
      return db.tasks;
    case 'subTask':
      return db.subTasks;
    case 'completion':
      return db.completions;
    case 'affirmation':
      return db.affirmations;
    case 'tag':
      return db.tags;
    case 'goal':
      return db.goals;
    default:
      return null;
  }
}
