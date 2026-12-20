import type { AffirmationConditions } from '../schemas/affirmations.js';
import type { AffirmationBucket } from '../vocabulary.js';
import { type Moment, SHOWING_UP_MIN } from './moment.js';
import { PLACEMENTS, type Placement } from './placements.js';

/** The fields the engine needs from a phrase. */
export interface PhraseLike {
  id: string;
  bucket: AffirmationBucket;
  text: string;
  conditions: AffirmationConditions;
  enabled: boolean;
  deletedAt?: string | null;
  /** Phosphor icon name; none means the leaf. */
  icon?: string | null;
}

const isSet = (v: unknown) =>
  Array.isArray(v) ? v.length > 0 : typeof v === 'boolean';

/** How many signals a phrase names. More named means more fitting. */
export function conditionCount(c: AffirmationConditions): number {
  return Object.values(c).filter(isSet).length;
}

const uses = (text: string, token: string) => text.includes(`{${token}}`);

/** Whether a phrase may show at this moment. */
export function matches(p: Pick<PhraseLike, 'text' | 'conditions'>, m: Moment) {
  const c = p.conditions;
  if (c.timesOfDay?.length && !c.timesOfDay.includes(m.timeOfDay)) return false;
  if (c.days?.length && !c.days.includes(m.weekday)) return false;
  if (c.dayStates?.length && !c.dayStates.some((s) => m.dayStates.includes(s)))
    return false;
  if (c.seasons?.length && !c.seasons.includes(m.season)) return false;
  if (
    c.categoryIds?.length &&
    (!m.categoryId || !c.categoryIds.includes(m.categoryId))
  )
    return false;
  if (c.weather?.length && !c.weather.some((w) => m.weather.includes(w)))
    return false;
  if (c.overdue !== undefined && c.overdue !== m.overdue) return false;
  if (c.movedOn !== undefined && c.movedOn !== m.movedOn) return false;
  const showingUp = m.streak >= SHOWING_UP_MIN;
  if (c.showingUp !== undefined && c.showingUp !== showingUp) return false;
  // A placeholder only makes sense when there is something to say.
  if (uses(p.text, 'days') && !showingUp) return false;
  if (uses(p.text, 'left') && m.left < 1) return false;
  if (uses(p.text, 'name') && !m.name) return false;
  return true;
}

const WORDS = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
];
const word = (n: number) => WORDS[n] ?? String(n);
const count = (n: number, one: string, many: string) =>
  `${word(n)} ${n === 1 ? one : many}`;

/**
 * Fills {name}, {left} ("two things") and {days} ("five days"). Nothing is
 * added around the text: a phrase names you only where it says {name}.
 * With no name to hand, "{name}" and the comma or space before it drop out.
 */
export function fillPhrase(text: string, m: Moment): string {
  const named = m.name ? text : text.replace(/,?[ \t]*\{name\}/g, '');
  return named
    .replaceAll('{name}', m.name)
    .replaceAll('{left}', count(m.left, 'thing', 'things'))
    .replaceAll('{days}', count(m.streak, 'day', 'days'));
}

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export interface PickOptions {
  /** Ids shown lately in this spot on this device, newest first. Skipped when possible. */
  recent?: readonly string[];
  /** Keeps a pick steady per thing, such as a task id. */
  seed?: string;
}

export interface AffirmationPick {
  id: string;
  text: string;
  /** Phosphor icon name; null means the leaf. */
  icon: string | null;
}

/**
 * One kind line for a spot, or null when nothing fits (the spot then uses
 * its own plain words). The same inputs always give the same line, so it
 * stays put while you use the app and moves on when the time of day or the
 * day itself changes.
 */
export function pickAffirmation(
  phrases: readonly PhraseLike[],
  moment: Moment,
  placement: Placement,
  options: PickOptions = {},
): AffirmationPick | null {
  const buckets = PLACEMENTS[placement].buckets;
  const fits = phrases
    .filter(
      (p) =>
        p.enabled &&
        !p.deletedAt &&
        buckets.includes(p.bucket) &&
        matches(p, moment),
    )
    .sort((a, b) => a.id.localeCompare(b.id));
  if (!fits.length) return null;
  const recent = new Set(options.recent ?? []);
  const fresh = fits.filter((p) => !recent.has(p.id));
  const pool = fresh.length ? fresh : fits;
  // Weighted: each named signal doubles a phrase's chance.
  const weights = pool.map((p) => 2 ** conditionCount(p.conditions));
  const total = weights.reduce((a, b) => a + b, 0);
  const key = [
    moment.date,
    placement,
    moment.timeOfDay,
    moment.dayStates.join(','),
    options.seed ?? '',
  ].join('|');
  let r = hash(key) % total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i]!;
    if (r < 0)
      return {
        id: pool[i]!.id,
        text: fillPhrase(pool[i]!.text, moment),
        icon: pool[i]!.icon ?? null,
      };
  }
  return null;
}
