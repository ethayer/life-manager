import {
  type AffirmationBucket,
  type AffirmationConditions,
  type AffirmationRow,
  DEFAULT_AFFIRMATIONS,
  type SyncOp,
} from '@sage/shared';
import { useMemo } from 'react';
import { useDevice } from './device';

export interface PhraseDraft {
  bucket: AffirmationBucket;
  text: string;
  conditions: AffirmationConditions;
  enabled: boolean;
  /** Phosphor icon name; null means the leaf. */
  icon: string | null;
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
      /**
       * Brings back starting phrases that were archived or removed:
       * archived ones are restored, removed ones added again.
       */
      bringBackDefaults(phrases: AffirmationRow[]) {
        const byKey = new Map(
          phrases.filter((p) => p.defaultKey).map((p) => [p.defaultKey, p]),
        );
        const ops: Omit<SyncOp, 'opId'>[] = [];
        for (const d of DEFAULT_AFFIRMATIONS) {
          const had = byKey.get(d.key);
          if (had && !had.deletedAt) continue;
          ops.push(
            had
              ? {
                  entity: 'affirmation',
                  kind: 'patch',
                  id: had.id,
                  data: { deletedAt: null },
                }
              : {
                  entity: 'affirmation',
                  kind: 'put',
                  id: crypto.randomUUID(),
                  data: {
                    bucket: d.bucket,
                    text: d.text,
                    conditions: d.conditions ?? {},
                    enabled: true,
                    icon: d.icon ?? null,
                    defaultKey: d.key,
                  },
                },
          );
        }
        return engine.write(ops);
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
