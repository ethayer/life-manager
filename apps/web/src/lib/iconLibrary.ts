import { DEFAULT_ICON_WEIGHT, type IconWeight } from '@sage/shared';
import { useEffect, useState } from 'react';
// Every Phosphor icon (2.1.1), from @phosphor-icons/core (MIT, see
// ./phosphor/LICENSE): one file of search words, and one of SVG paths per
// weight, each about 200 KB over the wire. They load only when a picker
// searches or a category wears an icon beyond our own picks.
import boldUrl from './phosphor/bold.json?url';
import duotoneUrl from './phosphor/duotone.json?url';
import fillUrl from './phosphor/fill.json?url';
import lightUrl from './phosphor/light.json?url';
import regularUrl from './phosphor/regular.json?url';
import tagsUrl from './phosphor/tags.json?url';
import thinUrl from './phosphor/thin.json?url';

// Our own icons, drawn to match (see scripts/custom-icons), join Phosphor's
// here. They have names Phosphor doesn't use.
const customIcons = () => import('./customIcons.json').then((m) => m.default);

const WEIGHT_URLS: Record<IconWeight, string> = {
  thin: thinUrl,
  light: lightUrl,
  regular: regularUrl,
  bold: boldUrl,
  fill: fillUrl,
  duotone: duotoneUrl,
};

/** An icon's SVG paths, for a 256 × 256 view box, by Phosphor name. */
export type IconBodies = Map<string, string>;
/** Each icon's search words (tags and categories, lower case), by name. */
export type IconTags = Map<string, string>;

interface Source<T> {
  get: () => T | null;
  load: () => Promise<T>;
}

/** Fetches a file once; a failed fetch can be tried again later. */
function once<T>(load: () => Promise<T>): Source<T> {
  let loading: Promise<T> | null = null;
  let value: T | null = null;
  return {
    get: () => value,
    load: () =>
      (loading ??= load().then(
        (v) => (value = v),
        (err: unknown) => {
          loading = null;
          throw err;
        },
      )),
  };
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Icons: ${r.status}`);
  return (await r.json()) as T;
}

const bodies = Object.fromEntries(
  Object.entries(WEIGHT_URLS).map(([w, url]) => [
    w,
    once<IconBodies>(async () => {
      const [phosphor, custom] = await Promise.all([
        getJson<Record<string, string>>(url),
        customIcons(),
      ]);
      return new Map(
        Object.entries({ ...phosphor, ...custom.bodies[w as IconWeight] }),
      );
    }),
  ]),
) as Record<IconWeight, Source<IconBodies>>;

const tags = once<IconTags>(async () => {
  const [phosphor, custom] = await Promise.all([
    getJson<{ icons: [string, string][] }>(tagsUrl),
    customIcons(),
  ]);
  return new Map([...phosphor.icons, ...Object.entries(custom.tags)]);
});

/** Loads something on first use; null until it's here, with a retry. */
function useLoaded<T>(source: Source<T>, enabled: boolean) {
  const [value, setValue] = useState<T | null>(source.get);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const current = source.get() ?? value;
  useEffect(() => {
    if (!enabled || source.get()) return;
    let live = true;
    source.load().then(
      (v) => live && setValue(v),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [enabled, source, attempt]);
  const retry = () => {
    setFailed(false);
    setAttempt((n) => n + 1);
  };
  return { value: current, failed: failed && !current, retry };
}

/** Every icon's paths in one weight. */
export function useIconBodies(
  weight: IconWeight = DEFAULT_ICON_WEIGHT,
  enabled = true,
) {
  const { value, failed, retry } = useLoaded(bodies[weight], enabled);
  return { bodies: value, failed, retry };
}

/** Every icon's search words. */
export function useIconTags(enabled = true) {
  const { value, failed, retry } = useLoaded(tags, enabled);
  return { tags: value, failed, retry };
}

/** "PawPrint" → "paw print". */
export const iconWords = (name: string) =>
  name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();

/**
 * Icons matching every word typed, best first: a name that starts with
 * it, then one that contains it, then a tag.
 */
export function searchIcons(all: IconTags, query: string): string[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const scored: { name: string; score: number }[] = [];
  for (const [name, words] of all) {
    const spaced = ` ${iconWords(name)}`;
    const compact = name.toLowerCase();
    const tagWords = ` ${words} `;
    let score = 0;
    for (const t of terms) {
      if (compact.startsWith(t) || spaced.includes(` ${t}`)) score += 3;
      else if (compact.includes(t)) score += 2;
      else if (tagWords.includes(` ${t}`)) score += 1;
      else {
        score = 0;
        break;
      }
    }
    if (score) scored.push({ name, score });
  }
  return scored
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.name.length - b.name.length ||
        a.name.localeCompare(b.name),
    )
    .map((s) => s.name);
}
