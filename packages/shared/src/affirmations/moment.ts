import { addDays, dateInZone, type IsoDate, weekday } from '../tasks/dates.js';
import {
  DayState,
  Season,
  TimeOfDay,
  type DayState as DayStateT,
  type Season as SeasonT,
  type TimeOfDay as TimeOfDayT,
  type Weather as WeatherT,
} from '../vocabulary.js';

/** A light day has this many tasks or fewer; a full day this many or more. */
export const LIGHT_DAY_MAX = 3;
export const FULL_DAY_MIN = 8;
/** Days in a row with something done before kind words notice. */
export const SHOWING_UP_MIN = 3;
/** Days away before a welcome back. */
export const AWAY_DAYS_MIN = 3;

/** Everything the rules can ask about, for one person at one moment. */
export interface Moment {
  date: IsoDate;
  timeOfDay: TimeOfDayT;
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
  season: SeasonT;
  dayStates: DayStateT[];
  /** Done today. */
  done: number;
  /** Still to do today, overdue included. */
  left: number;
  /** Something overdue is on today's list. */
  overdue: boolean;
  /** Something was moved to Tomorrow or put On Hold today. */
  movedOn: boolean;
  /** Days in a row with at least one thing done (0 if none). */
  streak: number;
  /** The category in view, if any. */
  categoryId: string | null;
  /** First name, for {name}. */
  name: string;
  /** Outside right now; empty when unknown (no place set, or offline long). */
  weather: WeatherT[];
}

/** Hour of the day (0–23) in a time zone. */
export function hourInZone(timeZone: string, instant = new Date()): number {
  const h = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    hourCycle: 'h23',
  }).format(instant);
  return Number(h) % 24;
}

/** Morning 5–12, afternoon 12–17, evening 17–22, late night 22–5. */
export function timeOfDayFor(hour: number): TimeOfDayT {
  if (hour >= 5 && hour < 12) return TimeOfDay.Morning;
  if (hour >= 12 && hour < 17) return TimeOfDay.Afternoon;
  if (hour >= 17 && hour < 22) return TimeOfDay.Evening;
  return TimeOfDay.LateNight;
}

/** Northern-hemisphere season for a date. */
export function seasonOf(date: IsoDate): SeasonT {
  const month = Number(date.slice(5, 7));
  if (month >= 3 && month <= 5) return Season.Spring;
  if (month >= 6 && month <= 8) return Season.Summer;
  if (month >= 9 && month <= 11) return Season.Autumn;
  return Season.Winter;
}

/** How the day is going, from what's done and what's left today. */
export function dayStatesFor(done: number, left: number): DayStateT[] {
  const total = done + left;
  if (total === 0) return [DayState.NothingPlanned];
  if (left === 0) {
    return [
      DayState.AllDone,
      ...(total <= LIGHT_DAY_MAX ? [DayState.Light] : []),
      ...(total >= FULL_DAY_MIN ? [DayState.Full] : []),
    ];
  }
  const states: DayStateT[] = [];
  if (total <= LIGHT_DAY_MAX) states.push(DayState.Light);
  if (total >= FULL_DAY_MIN) states.push(DayState.Full);
  if (done === 0) states.push(DayState.NotStarted);
  else {
    states.push(DayState.UnderWay);
    if (done / total >= 0.5) states.push(DayState.OverHalfway);
    if (left <= 2) states.push(DayState.LastFew);
  }
  return states;
}

/**
 * Days in a row with at least one thing done. Counts back from today, or
 * from yesterday when nothing is done yet today, so a morning still counts
 * the run so far.
 */
export function streakDays(
  doneDates: Iterable<IsoDate>,
  today: IsoDate,
): number {
  const days = new Set(doneDates);
  let day = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export interface MomentInput {
  timeZone: string;
  now?: Date;
  done: number;
  left: number;
  overdue?: boolean;
  movedOn?: boolean;
  streak?: number;
  categoryId?: string | null;
  name: string;
  weather?: WeatherT[];
}

export function buildMoment(input: MomentInput): Moment {
  const now = input.now ?? new Date();
  const date = dateInZone(input.timeZone, now);
  return {
    date,
    timeOfDay: timeOfDayFor(hourInZone(input.timeZone, now)),
    weekday: weekday(date),
    season: seasonOf(date),
    dayStates: dayStatesFor(input.done, input.left),
    done: input.done,
    left: input.left,
    overdue: input.overdue ?? false,
    movedOn: input.movedOn ?? false,
    streak: input.streak ?? 0,
    categoryId: input.categoryId ?? null,
    name: input.name,
    weather: input.weather ?? [],
  };
}
