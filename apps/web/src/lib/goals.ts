import {
  type CompletionRow,
  goalGroup,
  type GoalRow,
  inArchive,
} from '@sage/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { createContext, useContext } from 'react';
import { useDevice } from './device';

/** Goals in their order, without archived ones. */
export function useGoals(): GoalRow[] | undefined {
  const { db } = useDevice();
  return useLiveQuery(
    async () =>
      (await db.goals.toArray())
        .filter((g) => !g.deletedAt)
        .sort(
          (a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title),
        ),
    [db],
  );
}

/** Goals in the Archive, most recently archived first. */
export function useArchivedGoals(): GoalRow[] | undefined {
  const { db } = useDevice();
  return useLiveQuery(async () => {
    const now = new Date();
    return (await db.goals.toArray())
      .filter((g) => inArchive(g, now))
      .sort((a, b) => b.deletedAt!.localeCompare(a.deletedAt!));
  }, [db]);
}

/** Check-offs of tasks on any goal, for counting repeats. */
export function useGoalCompletions(): CompletionRow[] | undefined {
  const { db } = useDevice();
  return useLiveQuery(async () => {
    const onGoal = new Set(
      (await db.tasks.toArray()).filter((t) => t.goalId).map((t) => t.id),
    );
    return (await db.completions.toArray()).filter((c) => onGoal.has(c.taskId));
  }, [db]);
}

/** Live goals by id, shared by every task row (see GoalsProvider). */
export const GoalsContext = createContext<Map<string, GoalRow>>(new Map());

/** The goal a task row names, if it's still around. */
export function useGoalOf(task: { goalId?: string | null }) {
  const goals = useContext(GoalsContext);
  return task.goalId ? goals.get(task.goalId) : undefined;
}

/** Where a goal sits on the Goals page, in order. */
export const GOAL_GROUPS = [
  { key: 'active', title: 'Working toward' },
  { key: 'onHold', title: 'On Hold' },
  { key: 'achieved', title: 'Achieved' },
] as const satisfies { key: ReturnType<typeof goalGroup>; title: string }[];
