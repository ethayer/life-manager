import { createContext, type ReactNode, useContext } from 'react';

export interface ToastOptions {
  /** What happened, in a few words. */
  message: ReactNode;
  /** One quiet action, such as Undo or Open. Choosing it closes the toast. */
  action?: { label: string; onClick: () => void };
  /** How long it stays, in ms: 5 seconds unless given. Infinity stays. */
  duration?: number;
  /** A small icon before the message: a check unless given; null for none. */
  icon?: ReactNode | null;
}

export interface ToastApi {
  /** Shows a toast, replacing any showing. Returns a way to close it. */
  (toast: ToastOptions): () => void;
  /** Closes whatever toast is showing. */
  dismiss: () => void;
}

export const ToastContext = createContext<ToastApi>(
  Object.assign(() => () => undefined, { dismiss: () => undefined }),
);

/**
 * The app's toasts:
 *   const toast = useToast();
 *   toast({ message: 'Saved', action: { label: 'Undo', onClick: undo } });
 */
export const useToast = () => useContext(ToastContext);
