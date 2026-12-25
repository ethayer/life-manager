import { type ReactNode, useMemo } from 'react';
import { GoalsContext, useGoals } from '../lib/goals';

/** Loads goals once, so each task row can name its goal cheaply. */
export function GoalsProvider({ children }: { children: ReactNode }) {
  const goals = useGoals();
  const byId = useMemo(
    () => new Map((goals ?? []).map((g) => [g.id, g])),
    [goals],
  );
  return <GoalsContext value={byId}>{children}</GoalsContext>;
}
