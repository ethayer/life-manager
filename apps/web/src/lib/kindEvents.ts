import type { TaskRow } from '@sage/shared';

/** Moments kind words can answer: a check-off, or setting something aside. */
export type KindEventType = 'checked' | 'letGo';
export interface KindEvent {
  type: KindEventType;
  task: TaskRow;
  /** Takes a check-off back. */
  undo?: () => Promise<void>;
}

const NAME = 'sage:kind';

export function emitKind(
  type: KindEventType,
  task: TaskRow,
  undo?: () => Promise<void>,
) {
  window.dispatchEvent(
    new CustomEvent<KindEvent>(NAME, { detail: { type, task, undo } }),
  );
}

/** Listens for kind moments; returns a way to stop. */
export function onKind(handler: (e: KindEvent) => void) {
  const listener = (e: Event) => handler((e as CustomEvent<KindEvent>).detail);
  window.addEventListener(NAME, listener);
  return () => window.removeEventListener(NAME, listener);
}
