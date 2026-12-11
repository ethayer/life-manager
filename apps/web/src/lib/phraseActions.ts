import type { AffirmationBucket, AffirmationConditions } from '@sage/shared';
import { useMemo } from 'react';
import { useDevice } from './device';

export interface PhraseDraft {
  bucket: AffirmationBucket;
  text: string;
  conditions: AffirmationConditions;
  enabled: boolean;
}

/** Drops empty lists, so a phrase stores only the rules it has. */
export function tidyConditions(
  c: AffirmationConditions,
): AffirmationConditions {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(c)) {
    if (Array.isArray(v) ? v.length : v !== undefined) out[k] = v;
  }
  return out as AffirmationConditions;
}

/** Writing phrases: on this device first, then to the server. */
export function usePhraseActions() {
  const { engine } = useDevice();
  return useMemo(
    () => ({
      add(draft: PhraseDraft) {
        return engine.write([
          {
            entity: 'affirmation',
            kind: 'put',
            id: crypto.randomUUID(),
            data: { ...draft, conditions: tidyConditions(draft.conditions) },
          },
        ]);
      },
      update(id: string, change: Partial<PhraseDraft>) {
        const data = change.conditions
          ? { ...change, conditions: tidyConditions(change.conditions) }
          : change;
        return engine.write([
          { entity: 'affirmation', kind: 'patch', id, data },
        ]);
      },
      /** Into the Archive. */
      archive(id: string) {
        return engine.write([{ entity: 'affirmation', kind: 'delete', id }]);
      },
      restore(id: string) {
        return engine.write([
          {
            entity: 'affirmation',
            kind: 'patch',
            id,
            data: { deletedAt: null },
          },
        ]);
      },
      /** Delete now: out of the Archive for good. */
      deleteNow(id: string) {
        return engine.write([
          {
            entity: 'affirmation',
            kind: 'patch',
            id,
            data: { coldStoredAt: new Date().toISOString() },
          },
        ]);
      },
    }),
    [engine],
  );
}
