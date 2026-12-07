import {
  dateInZone,
  holdUntil,
  holdUntilDate,
  type HoldChoice,
  isRepeating,
  nextDueDate,
  Priority,
  RepeatMode,
  type CompletionRow,
  type SubTaskRow,
  type IsoDate,
  type TaskPatch,
  type TaskRow,
  TaskStatus,
} from '@sage/shared';
import type { SyncEngine } from './sync';

const uuid = () => crypto.randomUUID();

/** Everything you can do to a task. Each writes on the device first. */
/** A task with nothing filled in yet, for the New task form. */
export function blankTask(): Omit<TaskRow, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    ownerUserId: null,
    categoryId: '',
    title: '',
    notes: null,
    priority: Priority.Medium,
    dueDate: null,
    dueTime: null,
    status: TaskStatus.Open,
    holdUntil: null,
    repeatMode: RepeatMode.None,
    repeatRule: null,
    repeatEvery: null,
    repeatUnit: null,
    completedAt: null,
    sortOrder: Date.now() % 1_000_000_000,
    deletedAt: null,
    version: 0,
  };
}

export function taskActions(engine: SyncEngine, timeZone: string) {
  const patch = (id: string, data: TaskPatch) =>
    engine.write([{ entity: 'task', kind: 'patch', id, data }]);
  const today = () => dateInZone(timeZone);

  return {
    today,

    /** Saves a task made in the form, with its steps, in one go. */
    createTask(task: TaskRow, steps: SubTaskRow[]) {
      const {
        ownerUserId: _o,
        version: _v,
        createdAt: _c,
        updatedAt: _u,
        ...data
      } = task;
      return engine.write([
        { entity: 'task', kind: 'put', id: task.id, data },
        ...steps.map((st, i) => ({
          entity: 'subTask' as const,
          kind: 'put' as const,
          id: st.id,
          data: {
            taskId: task.id,
            title: st.title,
            done: st.done,
            sortOrder: i,
          },
        })),
      ]);
    },

    update: patch,

    /**
     * Check it off. A repeating task moves to its next date and its
     * sub-tasks clear; a one-off is done.
     */
    async complete(task: TaskRow) {
      const now = new Date().toISOString();
      const completion = {
        entity: 'completion' as const,
        kind: 'put' as const,
        id: uuid(),
        data: { taskId: task.id, completedAt: now, dueDateWas: task.dueDate },
      };
      const next = isRepeating(task) ? nextDueDate(task, today()) : null;
      if (next) {
        const subTasks = await engine.db.subTasks
          .where('taskId')
          .equals(task.id)
          .toArray();
        await engine.write([
          completion,
          {
            entity: 'task',
            kind: 'patch',
            id: task.id,
            data: { dueDate: next, status: TaskStatus.Open, holdUntil: null },
          },
          ...subTasks
            .filter((s) => s.done)
            .map((s) => ({
              entity: 'subTask' as const,
              kind: 'patch' as const,
              id: s.id,
              data: { done: false },
            })),
        ]);
      } else {
        await engine.write([
          completion,
          {
            entity: 'task',
            kind: 'patch',
            id: task.id,
            data: {
              status: TaskStatus.Done,
              completedAt: now,
              holdUntil: null,
            },
          },
        ]);
      }
    },

    /** Undo a check-off: it goes back to the date it had. */
    undo(completion: CompletionRow) {
      return engine.write([
        { entity: 'completion', kind: 'delete', id: completion.id },
        {
          entity: 'task',
          kind: 'patch',
          id: completion.taskId,
          data: {
            status: TaskStatus.Open,
            completedAt: null,
            dueDate: completion.dueDateWas,
          },
        },
      ]);
    },

    /** Set aside until a time, or with no end date. The schedule stays. */
    hold(task: TaskRow, until: HoldChoice | IsoDate | null) {
      const at =
        until === null
          ? null
          : /^\d{4}-/.test(until)
            ? holdUntilDate(until, timeZone)
            : holdUntil(until as HoldChoice, timeZone);
      return patch(task.id, {
        status: TaskStatus.OnHold,
        holdUntil: at?.toISOString() ?? null,
      });
    },

    bringBack(task: TaskRow) {
      return patch(task.id, { status: TaskStatus.Open, holdUntil: null });
    },

    /** Into the Archive. */
    remove(task: TaskRow) {
      return engine.write([{ entity: 'task', kind: 'delete', id: task.id }]);
    },

    addStep(taskId: string, title: string, sortOrder: number) {
      return engine.write([
        {
          entity: 'subTask',
          kind: 'put',
          id: uuid(),
          data: { taskId, title: title.trim(), done: false, sortOrder },
        },
      ]);
    },

    updateStep(id: string, data: { title?: string; done?: boolean }) {
      return engine.write([{ entity: 'subTask', kind: 'patch', id, data }]);
    },

    removeStep(id: string) {
      return engine.write([{ entity: 'subTask', kind: 'delete', id }]);
    },

    async addCategory(name: string, icon: string, sortOrder: number) {
      const id = uuid();
      await engine.write([
        {
          entity: 'category',
          kind: 'put',
          id,
          data: { name: name.trim(), icon, sortOrder },
        },
      ]);
      return id;
    },

    updateCategory(id: string, data: { name?: string; icon?: string }) {
      return engine.write([{ entity: 'category', kind: 'patch', id, data }]);
    },

    /** Saves a new order: each category's place in the list. */
    reorderCategories(ids: string[], current: Map<string, number>) {
      const ops = ids.flatMap((id, i) =>
        current.get(id) === i
          ? []
          : [
              {
                entity: 'category' as const,
                kind: 'patch' as const,
                id,
                data: { sortOrder: i },
              },
            ],
      );
      return ops.length ? engine.write(ops) : Promise.resolve();
    },

    /** Archives it; its tasks stay, with no category. */
    removeCategory(id: string) {
      return engine.write([{ entity: 'category', kind: 'delete', id }]);
    },
  };
}

export type TaskActions = ReturnType<typeof taskActions>;
