import {
  dateInZone,
  editPatch,
  GoalStatus,
  type GoalRow,
  type GoalTaskView,
  holdUntil,
  holdUntilDate,
  type HoldChoice,
  isQuickUndo,
  QUICK_UNDO_MINUTES,
  isRepeating,
  nextDueDate,
  staleSteps,
  Priority,
  RepeatMode,
  type CompletionRow,
  type SubTaskRow,
  type SyncOp,
  type IsoDate,
  type TaskPatch,
  type TaskRow,
  TaskStatus,
  taskBefore,
  type TaskBefore,
  undoTaskPatch,
} from '@sage/shared';
import type { SyncEngine } from './sync';
import { markMovedOn } from './movedOn';

const uuid = () => crypto.randomUUID();

/**
 * How each task looked just before a check-off made on this device, so a
 * quick undo can put back its hold and ticked steps too. Kept only for
 * the quick-undo window.
 */
const recentlyDone = new Map<string, TaskBefore>();
const QUICK_UNDO_MS = QUICK_UNDO_MINUTES * 60_000;

/** Everything you can do to a task. Each writes on the device first. */
/** A task with nothing filled in yet, for the New task form. */
export function blankTask(): Omit<TaskRow, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    ownerUserId: null,
    categoryId: '',
    goalId: null,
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
    tagIds: [],
    version: 0,
  };
}

/** The fields a goal's form edits. */
export interface GoalDraft {
  title: string;
  why: string | null;
  categoryId: string;
  notes: string | null;
}

export function taskActions(engine: SyncEngine, timeZone: string) {
  const patch = (id: string, data: TaskPatch) =>
    engine.write([{ entity: 'task', kind: 'patch', id, data }]);
  const today = () => dateInZone(timeZone);
  /** When a hold ends: a fly-out choice, a picked date, or never (null). */
  const holdEnd = (until: HoldChoice | IsoDate | null) =>
    until === null
      ? null
      : (/^\d{4}-/.test(until)
          ? holdUntilDate(until, timeZone)
          : holdUntil(until as HoldChoice, timeZone)
        ).toISOString();
  const goalPatch = (id: string, data: Partial<GoalRow>) => ({
    entity: 'goal' as const,
    kind: 'patch' as const,
    id,
    data,
  });

  const actions = {
    today,

    /** A drag on My day: saves that day's whole list, top to bottom. */
    setDayOrder(date: string, taskIds: string[]) {
      return engine.write([
        {
          entity: 'dayOrder',
          kind: 'put',
          id: crypto.randomUUID(),
          data: { date, taskIds },
        },
      ]);
    },

    /** Your lasting note on Today; emptying it clears it. */
    setTodayNote(text: string) {
      return engine.write([
        {
          entity: 'todayNote',
          kind: 'put',
          id: engine.userId,
          data: { text: text.trim() ? text : null },
        },
      ]);
    },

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
            doneOn: st.done ? today() : null,
            sortOrder: i,
          },
        })),
      ]);
    },

    /** Saves an edit. A new date also ends a hold that has run out. */
    async update(id: string, data: TaskPatch) {
      const task =
        data.dueDate === undefined ? undefined : await engine.db.tasks.get(id);
      return patch(id, task ? editPatch(task, data) : data);
    },

    /**
     * A quick task, just a title, at the end of a category: with no date
     * unless one is given (Today's add row gives today).
     */
    addTask(
      categoryId: string,
      title: string,
      sortOrder: number,
      dueDate: string | null = null,
    ) {
      const now = new Date().toISOString();
      return actions.createTask(
        {
          ...blankTask(),
          id: uuid(),
          categoryId,
          title: title.trim(),
          sortOrder,
          dueDate,
          createdAt: now,
          updatedAt: now,
        },
        [],
      );
    },

    /**
     * Check it off. A repeating task moves to its next date and its
     * sub-tasks clear; a one-off is done. Returns how to undo it, which
     * does nothing the second time, or once it was undone elsewhere.
     */
    async complete(task: TaskRow): Promise<() => Promise<void>> {
      const now = new Date().toISOString();
      const id = uuid();
      const completion = {
        entity: 'completion' as const,
        kind: 'put' as const,
        id,
        data: { taskId: task.id, completedAt: now, dueDateWas: task.dueDate },
      };
      const subTasks = await engine.db.subTasks
        .where('taskId')
        .equals(task.id)
        .toArray();
      const doneSteps = subTasks.filter((s) => s.done);
      recentlyDone.set(
        id,
        taskBefore(
          task,
          doneSteps.map((s) => s.id),
        ),
      );
      setTimeout(() => recentlyDone.delete(id), QUICK_UNDO_MS);

      const next = isRepeating(task) ? nextDueDate(task, today()) : null;
      if (next) {
        await engine.write([
          completion,
          {
            entity: 'task',
            kind: 'patch',
            id: task.id,
            data: { dueDate: next, status: TaskStatus.Open, holdUntil: null },
          },
          ...doneSteps.map((s) => ({
            entity: 'subTask' as const,
            kind: 'patch' as const,
            id: s.id,
            data: { done: false, doneOn: null },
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

      let undone = false;
      return async () => {
        if (undone) return;
        undone = true;
        const saved = await engine.db.completions.get(id);
        if (saved) await actions.undo(saved);
      };
    },

    /**
     * Take back a check-off: its record goes and the task returns to the
     * date it had. Within the quick-undo window, on the device that
     * checked it, its hold and ticked steps come back too.
     */
    async undo(completion: CompletionRow) {
      const before = isQuickUndo(completion)
        ? recentlyDone.get(completion.id)
        : undefined;
      recentlyDone.delete(completion.id);
      const steps = before?.doneStepIds.length
        ? (await engine.db.subTasks.bulkGet(before.doneStepIds)).filter(
            (s) => s && s.taskId === completion.taskId && !s.done,
          )
        : [];
      return engine.write([
        { entity: 'completion', kind: 'delete', id: completion.id },
        {
          entity: 'task',
          kind: 'patch',
          id: completion.taskId,
          data: undoTaskPatch(completion, before),
        },
        ...steps.map((s) => ({
          entity: 'subTask' as const,
          kind: 'patch' as const,
          id: s!.id,
          data: { done: true, doneOn: today() },
        })),
      ]);
    },

    /**
     * Untick a finished task. Straight after checking it off that was a
     * slip, so the check-off is undone and leaves no record. Later, the
     * task simply opens again and its completion stays in the history.
     */
    async uncheck(task: TaskRow) {
      const latest = (
        await engine.db.completions.where('taskId').equals(task.id).toArray()
      ).sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0];
      if (latest && isQuickUndo(latest)) return actions.undo(latest);
      return patch(task.id, { status: TaskStatus.Open, completedAt: null });
    },

    /** Set aside until a time, or with no end date. The schedule stays. */
    hold(task: TaskRow, until: HoldChoice | IsoDate | null) {
      markMovedOn(today());
      return patch(task.id, {
        status: TaskStatus.OnHold,
        holdUntil: holdEnd(until),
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
          data: {
            taskId,
            title: title.trim(),
            done: false,
            doneOn: null,
            sortOrder,
          },
        },
      ]);
    },

    updateStep(id: string, data: { title?: string; done?: boolean }) {
      const when =
        data.done === undefined ? {} : { doneOn: data.done ? today() : null };
      return engine.write([
        { entity: 'subTask', kind: 'patch', id, data: { ...data, ...when } },
      ]);
    },

    /**
     * A repeating task left unchecked past its date starts each new
     * occurrence with its steps unticked, in the same order. Runs after
     * every sync, so it sees ticks made on other devices first.
     */
    async freshenSteps() {
      if (engine.readOnly) return;
      const day = today();
      const tasks = (await engine.db.tasks.toArray()).filter(
        (t) => !t.deletedAt && isRepeating(t) && !!t.dueDate && t.dueDate < day,
      );
      const ops: Array<Omit<SyncOp, 'opId'>> = [];
      for (const t of tasks) {
        const steps = await engine.db.subTasks
          .where('taskId')
          .equals(t.id)
          .toArray();
        for (const st of staleSteps(t, steps, day))
          ops.push({
            entity: 'subTask',
            kind: 'patch',
            id: st.id,
            data: { done: false, doneOn: null },
          });
      }
      if (ops.length) await engine.write(ops);
    },

    /** Saves a task's steps in the order of `ids`, writing only the moved ones. */
    reorderSteps(steps: SubTaskRow[], ids: string[]) {
      const now = new Map(steps.map((st) => [st.id, st.sortOrder]));
      return engine.write(
        ids
          .map((id, i) => ({ id, sortOrder: i + 1 }))
          .filter(({ id, sortOrder }) => now.get(id) !== sortOrder)
          .map(({ id, sortOrder }) => ({
            entity: 'subTask' as const,
            kind: 'patch' as const,
            id,
            data: { sortOrder },
          })),
      );
    },

    removeStep(id: string) {
      return engine.write([{ entity: 'subTask', kind: 'delete', id }]);
    },

    async addCategory(
      v: {
        name: string;
        icon: string;
        description: string | null;
        notes: string | null;
      },
      sortOrder: number,
    ) {
      const id = uuid();
      await engine.write([
        {
          entity: 'category',
          kind: 'put',
          id,
          data: { ...v, name: v.name.trim(), sortOrder },
        },
      ]);
      return id;
    },

    updateCategory(
      id: string,
      data: {
        name?: string;
        icon?: string;
        description?: string | null;
        notes?: string | null;
      },
    ) {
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

    /**
     * Saves a category's task order: each task's place in the list. Tasks
     * dragged in from another category move into this one.
     */
    moveTasks(
      categoryId: string,
      ids: string[],
      current: Map<string, { categoryId: string; sortOrder: number }>,
    ) {
      const ops = ids.flatMap((id, i) => {
        const was = current.get(id);
        const data: TaskPatch = {};
        if (was?.categoryId !== categoryId) data.categoryId = categoryId;
        if (was?.sortOrder !== i) data.sortOrder = i;
        return Object.keys(data).length
          ? [{ entity: 'task' as const, kind: 'patch' as const, id, data }]
          : [];
      });
      return ops.length ? engine.write(ops) : Promise.resolve();
    },

    /** Archives it; its tasks stay, with no category. */
    removeCategory(id: string) {
      return engine.write([{ entity: 'category', kind: 'delete', id }]);
    },

    /**
     * Back from the Archive. A task whose category is archived too brings
     * its category back with it, so it has somewhere to be.
     */
    restoreTask(
      task: TaskRow,
      category?: { id: string; deletedAt: string | null },
    ) {
      const ops: Array<Omit<SyncOp, 'opId'>> = [];
      if (category?.deletedAt)
        ops.push({
          entity: 'category',
          kind: 'patch',
          id: category.id,
          data: { deletedAt: null },
        });
      ops.push({
        entity: 'task',
        kind: 'patch',
        id: task.id,
        data: { deletedAt: null },
      });
      return engine.write(ops);
    },

    /**
     * Brings back a task you already have instead of adding a second one.
     * For today (Today's add row, or a new task due today) it opens and
     * is due today; otherwise it just opens again, dropping a date that
     * has passed. Done tasks start fresh (steps unticked), held ones come
     * off hold and archived ones are restored, with their category.
     * Returns how to undo it, or null when there was nothing to change.
     */
    async reuse(
      task: TaskRow,
      forDate: IsoDate | null,
      category?: { id: string; deletedAt: string | null },
    ): Promise<(() => Promise<void>) | null> {
      const day = today();
      const done = task.status === TaskStatus.Done;
      const data: TaskPatch = {};
      if (task.status !== TaskStatus.Open) data.status = TaskStatus.Open;
      if (task.holdUntil) data.holdUntil = null;
      if (task.completedAt && done) data.completedAt = null;
      if (forDate) {
        if (task.dueDate !== forDate) data.dueDate = forDate;
      } else if (
        task.dueDate &&
        task.dueDate < day &&
        (done || !isRepeating(task))
      ) {
        data.dueDate = null;
      }
      const archived = !!task.deletedAt;
      if (!archived && Object.keys(data).length === 0) return null;

      const ticked = done
        ? (
            await engine.db.subTasks.where('taskId').equals(task.id).toArray()
          ).filter((s) => s.done)
        : [];
      const restoreCategory = archived && !!category?.deletedAt;
      const ops: Array<Omit<SyncOp, 'opId'>> = [];
      if (restoreCategory)
        ops.push({
          entity: 'category',
          kind: 'patch',
          id: category!.id,
          data: { deletedAt: null },
        });
      if (archived)
        ops.push({
          entity: 'task',
          kind: 'patch',
          id: task.id,
          data: { deletedAt: null },
        });
      if (Object.keys(data).length)
        ops.push({ entity: 'task', kind: 'patch', id: task.id, data });
      for (const st of ticked)
        ops.push({
          entity: 'subTask',
          kind: 'patch',
          id: st.id,
          data: { done: false, doneOn: null },
        });
      await engine.write(ops);

      const before: TaskPatch = {};
      for (const k of Object.keys(data) as Array<keyof TaskPatch>)
        (before as Record<string, unknown>)[k] = task[k as keyof TaskRow];
      return async () => {
        const back: Array<Omit<SyncOp, 'opId'>> = [];
        if (Object.keys(before).length)
          back.push({
            entity: 'task',
            kind: 'patch',
            id: task.id,
            data: before,
          });
        for (const st of ticked)
          back.push({
            entity: 'subTask',
            kind: 'patch',
            id: st.id,
            data: { done: true, doneOn: today() },
          });
        if (archived)
          back.push({ entity: 'task', kind: 'delete', id: task.id });
        if (restoreCategory)
          back.push({ entity: 'category', kind: 'delete', id: category!.id });
        await engine.write(back);
      };
    },

    async addGoal(v: GoalDraft, sortOrder: number) {
      const id = uuid();
      await engine.write([
        {
          entity: 'goal',
          kind: 'put',
          id,
          data: {
            ...v,
            title: v.title.trim(),
            why: v.why?.trim() || null,
            status: GoalStatus.Active,
            holdUntil: null,
            sortOrder,
          },
        },
      ]);
      return id;
    },

    updateGoal(id: string, data: Partial<GoalDraft>) {
      return engine.write([goalPatch(id, data)]);
    },

    /**
     * Sets a goal aside. Its tasks are their own decision: only the ones
     * passed in are held too, until the same time.
     */
    holdGoal(
      goal: GoalRow,
      until: HoldChoice | IsoDate | null,
      alsoTasks: TaskRow[] = [],
    ) {
      const at = holdEnd(until);
      if (alsoTasks.length) markMovedOn(today());
      return engine.write([
        goalPatch(goal.id, { status: GoalStatus.OnHold, holdUntil: at }),
        ...alsoTasks.map((t) => ({
          entity: 'task' as const,
          kind: 'patch' as const,
          id: t.id,
          data: { status: TaskStatus.OnHold, holdUntil: at },
        })),
      ]);
    },

    /** Back from a hold, with whichever of its held tasks you choose. */
    bringBackGoal(goal: GoalRow, alsoTasks: TaskRow[] = []) {
      return engine.write([
        goalPatch(goal.id, { status: GoalStatus.Active, holdUntil: null }),
        ...alsoTasks.map((t) => ({
          entity: 'task' as const,
          kind: 'patch' as const,
          id: t.id,
          data: { status: TaskStatus.Open, holdUntil: null },
        })),
      ]);
    },

    /** Achieved, or (undone) back to working toward it. */
    setAchieved(goal: GoalRow, achieved: boolean) {
      return engine.write([
        goalPatch(goal.id, {
          status: achieved ? GoalStatus.Achieved : GoalStatus.Active,
          holdUntil: null,
        }),
      ]);
    },

    /** Into the Archive. Its tasks stay where they are, linked, for a restore. */
    removeGoal(id: string) {
      return engine.write([{ entity: 'goal', kind: 'delete', id }]);
    },

    restoreGoal(id: string) {
      return engine.write([goalPatch(id, { deletedAt: null })]);
    },

    /** Attach a task to a goal, or (null) take it off. */
    setGoal(taskId: string, goalId: string | null) {
      return patch(taskId, { goalId });
    },

    /** How a goal's page lays out its tasks. */
    setGoalView(goalId: string, taskView: GoalTaskView) {
      return engine.write([goalPatch(goalId, { taskView })]);
    },

    /** Saves a goal's own task order, writing only the tasks that moved. */
    reorderGoalTasks(ids: string[], current: Map<string, number | null>) {
      const ops = ids.flatMap((id, i) =>
        current.get(id) === i
          ? []
          : [
              {
                entity: 'task' as const,
                kind: 'patch' as const,
                id,
                data: { goalSortOrder: i },
              },
            ],
      );
      return ops.length ? engine.write(ops) : Promise.resolve();
    },

    /** Saves a new order: each goal's place in the list. */
    reorderGoals(ids: string[], current: Map<string, number>) {
      const ops = ids.flatMap((id, i) =>
        current.get(id) === i ? [] : [goalPatch(id, { sortOrder: i })],
      );
      return ops.length ? engine.write(ops) : Promise.resolve();
    },

    restoreCategory(id: string) {
      return engine.write([
        { entity: 'category', kind: 'patch', id, data: { deletedAt: null } },
      ]);
    },

    /** Delete now: out of the Archive for good (kept on the server only). */
    deleteNow(entity: 'task' | 'category' | 'goal', id: string) {
      return engine.write([
        {
          entity,
          kind: 'patch',
          id,
          data: { coldStoredAt: new Date().toISOString() },
        },
      ]);
    },
  };
  return actions;
}

export type TaskActions = ReturnType<typeof taskActions>;
