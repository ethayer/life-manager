import { RepeatMode, type RepeatUnit } from '../vocabulary.js';
import {
  addDays,
  addMonths,
  daysBetween,
  daysInMonth,
  type IsoDate,
  parts,
  toIsoDate,
  weekday,
} from './dates.js';

/**
 * Scheduled repeats are stored as a small RRULE subset, so they read like
 * the standard and can move to a full library later:
 *   FREQ=DAILY[;INTERVAL=n]
 *   FREQ=WEEKLY[;INTERVAL=n];BYDAY=MO,WE,FR
 *   FREQ=MONTHLY[;INTERVAL=n];BYMONTHDAY=15   (29–31 fall on the last day in
 *                                             short months; -1 is the last day)
 *   FREQ=MONTHLY[;INTERVAL=n];BYDAY=1SA       (first Saturday; -1FR is the last Friday)
 *   FREQ=YEARLY[;INTERVAL=n];BYMONTH=5;BYMONTHDAY=3
 *   FREQ=YEARLY[;INTERVAL=n];BYMONTH=11;BYDAY=4TH  (fourth Thursday of November)
 */
export type Schedule =
  | { freq: 'daily'; interval: number }
  | { freq: 'weekly'; interval: number; days: number[] }
  | { freq: 'monthly'; interval: number; day: number }
  | { freq: 'monthly'; interval: number; nth: number; weekday: number }
  | { freq: 'yearly'; interval: number; month: number; day: number }
  | {
      freq: 'yearly';
      interval: number;
      month: number;
      nth: number;
      weekday: number;
    };

/** Which day of a month a monthly or yearly schedule lands on. */
type DayRule = { day: number } | { nth: number; weekday: number };

const DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** BYMONTHDAY value for "the last day of the month". */
export const LAST_DAY = -1;

function parseDayRule(
  byDay: string | undefined,
  byMonthDay: string | undefined,
): DayRule | null {
  const m = /^(-1|[1-4])(SU|MO|TU|WE|TH|FR|SA)$/.exec(byDay ?? '');
  if (m) return { nth: Number(m[1]), weekday: DAY_CODES.indexOf(m[2]!) };
  const day = Number(byMonthDay);
  return day === LAST_DAY || (day >= 1 && day <= 31) ? { day } : null;
}

const formatDayRule = (on: DayRule) =>
  'day' in on
    ? `BYMONTHDAY=${on.day}`
    : `BYDAY=${on.nth}${DAY_CODES[on.weekday]}`;

export function parseSchedule(rule: string): Schedule | null {
  const f = Object.fromEntries(
    rule
      .split(';')
      .map((p) => p.split('='))
      .filter((p) => p.length === 2)
      .map(([k, v]) => [k!.toUpperCase(), v!.toUpperCase()]),
  );
  const interval = Math.max(1, Number(f.INTERVAL ?? 1) || 1);
  switch (f.FREQ) {
    case 'DAILY':
      return { freq: 'daily', interval };
    case 'WEEKLY': {
      const days = (f.BYDAY ?? '')
        .split(',')
        .map((c: string) => DAY_CODES.indexOf(c))
        .filter((i: number) => i >= 0)
        .sort();
      return days.length ? { freq: 'weekly', interval, days } : null;
    }
    case 'MONTHLY': {
      const on = parseDayRule(f.BYDAY, f.BYMONTHDAY);
      return on ? { freq: 'monthly', interval, ...on } : null;
    }
    case 'YEARLY': {
      const month = Number(f.BYMONTH);
      const on = parseDayRule(f.BYDAY, f.BYMONTHDAY);
      return on && month >= 1 && month <= 12
        ? { freq: 'yearly', interval, month, ...on }
        : null;
    }
    default:
      return null;
  }
}

export function formatSchedule(s: Schedule): string {
  const every =
    'interval' in s && s.interval > 1 ? `;INTERVAL=${s.interval}` : '';
  switch (s.freq) {
    case 'daily':
      return `FREQ=DAILY${every}`;
    case 'weekly':
      return `FREQ=WEEKLY${every};BYDAY=${s.days.map((d) => DAY_CODES[d]).join(',')}`;
    case 'monthly':
      return `FREQ=MONTHLY${every};${formatDayRule(s)}`;
    case 'yearly':
      return `FREQ=YEARLY${every};BYMONTH=${s.month};${formatDayRule(s)}`;
  }
}

const clampDay = (y: number, m: number, day: number) =>
  toIsoDate(
    y,
    m,
    day === LAST_DAY ? daysInMonth(y, m) : Math.min(day, daysInMonth(y, m)),
  );

/** The day a monthly or yearly schedule falls on in month `m` of year `y`. */
function dayInMonth(s: DayRule, y: number, m: number): IsoDate {
  if ('day' in s) return clampDay(y, m, s.day);
  if (s.nth === LAST_DAY) {
    const last = toIsoDate(y, m, daysInMonth(y, m));
    return addDays(last, -((weekday(last) - s.weekday + 7) % 7));
  }
  const first = toIsoDate(y, m, 1);
  const firstMatch = addDays(first, (s.weekday - weekday(first) + 7) % 7);
  return addDays(firstMatch, (s.nth - 1) * 7);
}

/**
 * The first date the schedule falls on strictly after `after`. `anchor` is
 * the date the series counts from, for "every 2 weeks" and the like.
 */
export function nextOccurrence(
  s: Schedule,
  after: IsoDate,
  anchor: IsoDate = after,
): IsoDate {
  switch (s.freq) {
    case 'daily': {
      const gap = Math.max(0, daysBetween(anchor, after));
      return addDays(anchor, (Math.floor(gap / s.interval) + 1) * s.interval);
    }
    case 'weekly': {
      // Week blocks start on the anchor's Sunday.
      const anchorSunday = addDays(anchor, -weekday(anchor));
      for (let i = 1; i <= 7 * s.interval * 2 + 7; i++) {
        const day = addDays(after, i);
        const weeks = Math.floor(daysBetween(anchorSunday, day) / 7);
        if (weeks % s.interval === 0 && s.days.includes(weekday(day))) {
          return day;
        }
      }
      return addDays(after, 7);
    }
    case 'monthly': {
      const a = parts(anchor);
      const { y, m } = parts(after);
      let monthsFromAnchor = (y - a.y) * 12 + (m - a.m);
      monthsFromAnchor -=
        ((monthsFromAnchor % s.interval) + s.interval) % s.interval;
      for (let k = 0; k < 4; k++) {
        const start = addMonths(
          toIsoDate(a.y, a.m, 1),
          monthsFromAnchor + k * s.interval,
        );
        const p = parts(start);
        const candidate = dayInMonth(s, p.y, p.m);
        if (candidate > after) return candidate;
      }
      return addMonths(after, s.interval);
    }
    case 'yearly': {
      const a = parts(anchor).y;
      let years = parts(after).y - a;
      years -= ((years % s.interval) + s.interval) % s.interval;
      for (let k = 0; k < 3; k++) {
        const candidate = dayInMonth(s, a + years + k * s.interval, s.month);
        if (candidate > after) return candidate;
      }
      return addMonths(after, 12 * s.interval);
    }
  }
}

/**
 * The first date the schedule falls on, on or after `from`. The series
 * starts there, so "every 2 years on May 3" begins with the next May 3.
 */
export const firstOccurrence = (s: Schedule, from: IsoDate): IsoDate =>
  nextOccurrence({ ...s, interval: 1 }, addDays(from, -1), from);

/** The next `count` dates of a schedule, starting on or after `from`. */
export function upcoming(s: Schedule, from: IsoDate, count: number): IsoDate[] {
  const out = [firstOccurrence(s, from)];
  while (out.length < count) out.push(nextOccurrence(s, out.at(-1)!, out[0]));
  return out;
}

export function addInterval(
  date: IsoDate,
  every: number,
  unit: RepeatUnit,
): IsoDate {
  switch (unit) {
    case 'day':
      return addDays(date, every);
    case 'week':
      return addDays(date, every * 7);
    case 'month':
      return addMonths(date, every);
    case 'year':
      return addMonths(date, every * 12);
  }
}

export interface Repeating {
  repeatMode: RepeatMode;
  repeatRule: string | null;
  repeatEvery: number | null;
  repeatUnit: RepeatUnit | null;
  dueDate: IsoDate | null;
}

/**
 * The next due date after checking off a repeating task on `doneOn`, or
 * null for a one-off. On a schedule, finishing late puts it back on the
 * schedule; every N units counts from the day it was done.
 */
export function nextDueDate(task: Repeating, doneOn: IsoDate): IsoDate | null {
  if (task.repeatMode === RepeatMode.Interval) {
    if (!task.repeatEvery || !task.repeatUnit) return null;
    return addInterval(doneOn, task.repeatEvery, task.repeatUnit);
  }
  if (task.repeatMode === RepeatMode.Schedule && task.repeatRule) {
    const s = parseSchedule(task.repeatRule);
    if (!s) return null;
    const from = task.dueDate && task.dueDate > doneOn ? task.dueDate : doneOn;
    return nextOccurrence(s, from, task.dueDate ?? doneOn);
  }
  return null;
}

export const isRepeating = (t: Pick<Repeating, 'repeatMode'>) =>
  t.repeatMode !== RepeatMode.None;

/** The day a repeating task comes round after `date`, by its own rule. */
function comesRoundAfter(task: Repeating, date: IsoDate): IsoDate | null {
  if (task.repeatMode === RepeatMode.Interval) {
    if (!task.repeatEvery || !task.repeatUnit) return null;
    return addInterval(date, task.repeatEvery, task.repeatUnit);
  }
  if (task.repeatMode === RepeatMode.Schedule && task.repeatRule) {
    const s = parseSchedule(task.repeatRule);
    return s ? nextOccurrence(s, date, task.dueDate ?? date) : null;
  }
  return null;
}

/** Enough for a daily task left for a few years. */
const MAX_MISSED = 2000;

/**
 * When a repeating task was left unchecked past its due date, the latest
 * day it has come round again since (up to `today`), or null when it
 * hasn't. Steps ticked before that day were for an occurrence that has
 * gone by, so they start fresh. A daily task left yesterday starts fresh
 * today; a monthly one stays as it is until next month's date arrives, so
 * work spread over several days keeps its ticks.
 */
export function stepsFreshFrom(
  task: Repeating,
  today: IsoDate,
): IsoDate | null {
  if (!isRepeating(task) || !task.dueDate || task.dueDate >= today) return null;
  let latest: IsoDate | null = null;
  let day = task.dueDate;
  for (let i = 0; i < MAX_MISSED; i++) {
    const next = comesRoundAfter(task, day);
    if (!next || next <= day || next > today) break;
    latest = next;
    day = next;
  }
  return latest;
}

/** The ticked steps that belong to an occurrence that has gone by. */
export function staleSteps<
  S extends { done: boolean; doneOn?: IsoDate | null },
>(task: Repeating, steps: S[], today: IsoDate): S[] {
  const from = stepsFreshFrom(task, today);
  if (!from) return [];
  return steps.filter((s) => s.done && (!s.doneOn || s.doneOn < from));
}

/** Ordinals for "the first Saturday"; index 0 is the last one. */
export const NTH = ['last', 'first', 'second', 'third', 'fourth'];

/** Plain words for a repeat, such as "Every Monday and Thursday". */
export function describeRepeat(
  task: Omit<Repeating, 'dueDate'>,
): string | null {
  if (
    task.repeatMode === RepeatMode.Interval &&
    task.repeatEvery &&
    task.repeatUnit
  ) {
    const unit =
      task.repeatEvery === 1 ? task.repeatUnit : `${task.repeatUnit}s`;
    return `${task.repeatEvery} ${unit} after you finish it`;
  }
  if (task.repeatMode !== RepeatMode.Schedule || !task.repeatRule) return null;
  const s = parseSchedule(task.repeatRule);
  if (!s) return null;
  const names = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const ordinal = (n: number) =>
    `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
  switch (s.freq) {
    case 'daily':
      return s.interval === 1 ? 'Every day' : `Every ${s.interval} days`;
    case 'weekly': {
      if (s.interval === 1 && s.days.join() === '1,2,3,4,5')
        return 'Every weekday';
      const list = s.days.map((d) => names[d]);
      const joined =
        list.length > 1
          ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`
          : list[0];
      return s.interval === 1
        ? `Every ${joined}`
        : `Every ${s.interval} weeks on ${joined}`;
    }
    case 'monthly': {
      const on =
        'day' in s
          ? s.day === LAST_DAY
            ? 'the last day'
            : `the ${ordinal(s.day)}`
          : `the ${NTH[s.nth === LAST_DAY ? 0 : s.nth]} ${names[s.weekday]}`;
      return s.interval === 1
        ? `Every month on ${on}`
        : `Every ${s.interval} months on ${on}`;
    }
    case 'yearly': {
      const month = months[s.month - 1];
      const on =
        'day' in s
          ? s.day === LAST_DAY
            ? `the last day of ${month}`
            : `${month} ${s.day}`
          : `the ${NTH[s.nth === LAST_DAY ? 0 : s.nth]} ${names[s.weekday]} of ${month}`;
      return s.interval === 1
        ? `Every year on ${on}`
        : `Every ${s.interval} years on ${on}`;
    }
  }
}
