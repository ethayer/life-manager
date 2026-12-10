import { Alert, Button, Snackbar } from '@mui/material';
import type { IsoDate, TaskRow } from '@sage/shared';
import { createContext, type ReactNode, useContext, useState } from 'react';
import { useMatchCandidates } from '../lib/taskMatches';
import { useTaskActions } from '../lib/useTaskData';

type BringBack = (task: TaskRow, forDate: IsoDate | null) => Promise<void>;

const BringBackContext = createContext<BringBack>(async () => undefined);

/** Brings back a task you already have, with an Undo note. */
export const useBringBack = () => useContext(BringBackContext);

/**
 * Holds the note shown after bringing a task back, so it outlives the
 * add row or form it came from.
 */
export function BringBackProvider({ children }: { children: ReactNode }) {
  const actions = useTaskActions();
  const data = useMatchCandidates();
  const [note, setNote] = useState<{
    text: string;
    undo?: () => Promise<void>;
    key: number;
  } | null>(null);

  const bringBack: BringBack = async (task, forDate) => {
    const undo = await actions.reuse(
      task,
      forDate,
      data?.categories.get(task.categoryId),
    );
    const forToday = forDate === actions.today();
    setNote({
      key: Date.now(),
      text: undo
        ? `Brought back “${task.title}”${forToday ? ' for today' : ''}`
        : `“${task.title}” is already ${forToday ? 'on today' : 'open'}`,
      undo: undo ?? undefined,
    });
  };

  return (
    <BringBackContext value={bringBack}>
      {children}
      <Snackbar
        key={note?.key}
        open={!!note}
        autoHideDuration={6000}
        onClose={(_, reason) => reason !== 'clickaway' && setNote(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: { xs: 96, sm: 24 } }}
      >
        <Alert
          severity="success"
          variant="filled"
          action={
            note?.undo && (
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  void note.undo?.();
                  setNote(null);
                }}
              >
                Undo
              </Button>
            )
          }
        >
          {note?.text}
        </Alert>
      </Snackbar>
    </BringBackContext>
  );
}
