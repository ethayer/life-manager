import { useEffect, useState } from 'react';
// Every Phosphor icon (2.1.1) in duotone, with its search words, from
// @phosphor-icons/core (MIT, see ./phosphor/LICENSE). About 250 KB over
// the wire, so it loads only when a picker searches or a category wears
// an icon beyond our own picks.
import libraryUrl from './phosphor/duotone.json?url';

export interface LibraryIcon {
  /** Phosphor's name, as stored on a category: "House", "PawPrint". */
  name: string;
  /** Tags and categories, lower case, for search. */
  tags: string;
  /** The SVG paths, for a 256 × 256 view box. */
  body: string;
}
export type IconLibrary = Map<string, LibraryIcon>;

let loading: Promise<IconLibrary> | null = null;
let loaded: IconLibrary | null = null;

export function loadIconLibrary(): Promise<IconLibrary> {
  loading ??= fetch(libraryUrl)
    .then((r) => {
      if (!r.ok) throw new Error(`Icons: ${r.status}`);
      return r.json() as Promise<{ icons: [string, string, string][] }>;
    })
    .then((d) => {
      loaded = new Map(
        d.icons.map(([name, tags, body]) => [name, { name, tags, body }]),
      );
      return loaded;
    })
    .catch((err: unknown) => {
      // Let the next try fetch again, say once back online.
      loading = null;
      throw err;
    });
  return loading;
}

/** The whole set, once loaded; null until then, or when it couldn't load. */
export function useIconLibrary(enabled = true) {
  const [library, setLibrary] = useState<IconLibrary | null>(loaded);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled || library) return;
    let live = true;
    loadIconLibrary().then(
      (l) => live && setLibrary(l),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [enabled, library, attempt]);
  const retry = () => {
    setFailed(false);
    setAttempt((n) => n + 1);
  };
  return { library, failed, retry };
}

/** "PawPrint" → "paw print". */
export const iconWords = (name: string) =>
  name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();

/**
 * Icons matching every word typed, best first: a name that starts with
 * it, then one that contains it, then a tag.
 */
export function searchIcons(library: IconLibrary, query: string) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const scored: { icon: LibraryIcon; score: number }[] = [];
  for (const icon of library.values()) {
    const words = iconWords(icon.name);
    const compact = icon.name.toLowerCase();
    const tagWords = ` ${icon.tags} `;
    let score = 0;
    for (const t of terms) {
      if (compact.startsWith(t) || ` ${words}`.includes(` ${t}`)) score += 3;
      else if (compact.includes(t)) score += 2;
      else if (tagWords.includes(` ${t}`)) score += 1;
      else {
        score = 0;
        break;
      }
    }
    if (score) scored.push({ icon, score });
  }
  return scored
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.icon.name.length - b.icon.name.length ||
        a.icon.name.localeCompare(b.icon.name),
    )
    .map((s) => s.icon);
}
