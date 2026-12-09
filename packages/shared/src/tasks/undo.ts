import type { CompletionRow, TaskPatch, TaskRow } from '../schemas/sync.js';
import { TaskStatus } from '../vocabulary.js';

/**
 * A check-off taken back within this long was a slip, not a change of
 * plan: its completion record goes and the task returns exactly as it was.
 */
export const QUICK_UNDO_MINUTES = 5;

export function isQuickUndo(
  completion: Pick<CompletionRow, 'completedAt'>,
  now: Date = new Date(),
): boolean {
  const age = now.getTime() - new Date(completion.completedAt).getTime();
  return age >= 0 && age <= QUICK_UNDO_MINUTES * 60_000;
}

/** How a task stood just before it was checked off. */
export interface TaskBefore {
  status: TaskRow['status'];
  holdUntil: TaskRow['holdUntil'];
  dueDate: TaskRow['dueDate'];
  completedAt: TaskRow['completedAt'];
  /** Steps that were ticked, which a repeat clears. */
  doneStepIds: string[];
}

export function taskBefore(task: TaskRow, doneStepIds: string[]): TaskBefore {
  return {
    status: task.status,
    holdUntil: task.holdUntil,
    dueDate: task.dueDate,
    completedAt: task.completedAt,
    doneStepIds,
  };
}

/**
 * Puts a task back as it was before a check-off. With what it looked like
 * before (kept on this device for a quick undo), that is exact; without,
 * it goes back to the date it had, open.
 */
export function undoTaskPatch(
  completion: Pick<CompletionRow, 'dueDateWas'>,
  before?: TaskBefore | null,
): TaskPatch {
  if (before) {
    return {
      status: before.status,
      holdUntil: before.holdUntil,
      dueDate: before.dueDate,
      completedAt: before.completedAt,
    };
  }
  return {
    status: TaskStatus.Open,
    completedAt: null,
    dueDate: completion.dueDateWas,
  };
}
