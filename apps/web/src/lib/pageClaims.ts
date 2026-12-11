import { useEffect, useId, useLayoutEffect, useSyncExternalStore } from 'react';

/**
 * Which phrase each kind-words spot on screen is showing, so no phrase shows
 * twice at once. Spots claim in the order they first appear (top of the page
 * first), and each skips what the spots before it claimed. A spot lets go
 * when it leaves the screen, so a new page starts fresh.
 */
const claims = new Map<string, string | null>();
/** Spots that just unmounted; React's dev double-mount brings them back. */
const leaving = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;
let queued = false;

function changed() {
  version += 1;
  // Told after the render that claimed, never during it.
  if (queued) return;
  queued = true;
  queueMicrotask(() => {
    queued = false;
    for (const listen of listeners) listen();
  });
}

function subscribe(listen: () => void) {
  listeners.add(listen);
  return () => listeners.delete(listen);
}

/** Phrases claimed by spots that came before this one. */
function claimedBefore(slot: string): string[] {
  const ids: string[] = [];
  for (const [key, id] of claims) {
    if (key === slot) break;
    if (id) ids.push(id);
  }
  return ids;
}

/** Every phrase on screen now, for lines that come and go (toasts). */
export function claimedPhrases(): string[] {
  return [...claims.values()].filter((id): id is string => !!id);
}

/**
 * A spot's place in the claims: returns the phrases to skip, and a way to
 * record the one it shows.
 */
export function usePageClaim(): {
  skip: string[];
  claim: (id: string | null) => void;
} {
  const slot = useId();
  // Take a place in line on first render, so the order follows the page.
  if (!claims.has(slot)) claims.set(slot, null);
  // Render again when a spot above changes its line.
  useSyncExternalStore(subscribe, () => version);
  useEffect(() => {
    leaving.delete(slot);
    return () => {
      leaving.add(slot);
      queueMicrotask(() => {
        if (!leaving.delete(slot)) return;
        claims.delete(slot);
        changed();
      });
    };
  }, [slot]);
  return {
    skip: claimedBefore(slot),
    claim: (id) => {
      if ((claims.get(slot) ?? null) === id) return;
      claims.set(slot, id);
      changed();
    },
  };
}

/** Records the shown phrase once the spot has rendered. */
export function useClaim(
  claim: (id: string | null) => void,
  id: string | null,
) {
  useLayoutEffect(() => claim(id));
}
