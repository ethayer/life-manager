import { type FormEvent, useState } from 'react';
import { ApiError } from './api';

/** Busy and error state around one async submit. */
export function useSubmit(action: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Couldn’t reach Sage. Check your connection and try again.',
      );
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, onSubmit };
}
