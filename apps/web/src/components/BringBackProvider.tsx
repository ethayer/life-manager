import type { IsoDate, TaskRow } from '@sage/shared';
import { createContext, type ReactNode, useContext } from 'react';
import { useMatchCandidates } from '../lib/taskMatches';
import { useTaskActions } from '../lib/useTaskData';
import { useToast } from './toast';

type BringBack = (task: TaskRow, forDate: IsoDate | null) => Promise<void>;

const BringBackContext = createContext<BringBack>(async () => undefined);

/** Brings back a task you already have, with an Undo toast. */
export const useBringBack = () => useContext(BringBackContext);

export function BringBackProvider({ children }: { children: ReactNode }) {
  const actions = useTaskActions();
  const data = useMatchCandidates();
  const toast = useToast();

  const bringBack: BringBack = async (task, forDate) => {
    const undo = await actions.reuse(
      task,
      forDate,
      data?.categories.get(task.categoryId),
    );
    const forToday = forDate === actions.today();
    const name = `“${task.title}”`;
    toast(
      undo
        ? {
            message: forToday
              ? `Added ${name} to your plan today`
              : `${name} is on your list again`,
            action: { label: 'Undo', onClick: () => void undo() },
          }
        : {
            message: forToday
              ? `${name} is already in your plan today`
              : `${name} is already on your list`,
          },
    );
  };

  return <BringBackContext value={bringBack}>{children}</BringBackContext>;
}
