import { STEP_UP_REQUIRED } from '@sage/shared';
import { type ReactNode, useCallback, useState } from 'react';
import { StepUpDialog } from '../components/StepUpDialog';
import { ApiError } from './api';

/**
 * Wraps sensitive calls: if the server asks for a fresh confirmation, shows
 * the dialog and tries again once it's done. Resolves null if cancelled.
 */
export function useStepUp(): {
  guard: <T>(action: () => Promise<T>) => Promise<T | null>;
  dialog: ReactNode;
} {
  const [pending, setPending] = useState<{
    retry: () => void;
    cancel: () => void;
  } | null>(null);

  const guard = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T | null> => {
      try {
        return await action();
      } catch (err) {
        if (!(err instanceof ApiError) || err.code !== STEP_UP_REQUIRED) {
          throw err;
        }
        return new Promise<T | null>((resolve, reject) => {
          setPending({
            retry: () => {
              setPending(null);
              action().then(resolve, reject);
            },
            cancel: () => {
              setPending(null);
              resolve(null);
            },
          });
        });
      }
    },
    [],
  );

  return {
    guard,
    dialog: pending && (
      <StepUpDialog onConfirmed={pending.retry} onCancel={pending.cancel} />
    ),
  };
}
