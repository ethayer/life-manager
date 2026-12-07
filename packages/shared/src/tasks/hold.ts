import {
  addDays,
  dateInZone,
  type IsoDate,
  weekday,
  zonedInstant,
} from './dates.js';

export const HoldChoice = {
  LaterToday: 'laterToday',
  Tomorrow: 'tomorrow',
  ThisWeekend: 'thisWeekend',
  NextWeek: 'nextWeek',
} as const;
export type HoldChoice = (typeof HoldChoice)[keyof typeof HoldChoice];

/** When a held task comes back in the morning. */
export const RETURN_TIME = '08:00';
const LATER_TODAY_MS = 3 * 60 * 60_000;

/** The moment a held task returns for each fly-out choice, in the person's zone. */
export function holdUntil(
  choice: HoldChoice,
  timeZone: string,
  now = new Date(),
): Date {
  const today = dateInZone(timeZone, now);
  const at = (date: IsoDate) => zonedInstant(date, RETURN_TIME, timeZone);
  switch (choice) {
    case HoldChoice.LaterToday:
      return new Date(now.getTime() + LATER_TODAY_MS);
    case HoldChoice.Tomorrow:
      return at(addDays(today, 1));
    case HoldChoice.ThisWeekend: {
      // The coming Saturday; on a weekend, next Saturday.
      const ahead = (6 - weekday(today) + 7) % 7 || 7;
      return at(addDays(today, ahead));
    }
    case HoldChoice.NextWeek: {
      const ahead = (1 - weekday(today) + 7) % 7 || 7;
      return at(addDays(today, ahead));
    }
  }
}

/** A picked date returns that morning. */
export const holdUntilDate = (date: IsoDate, timeZone: string) =>
  zonedInstant(date, RETURN_TIME, timeZone);
