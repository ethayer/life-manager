import { addDays, daysBetween, type IsoDate, parts } from '@sage/shared';

/** "Today", "Yesterday", "Tomorrow", "Friday" or "Tue, Dec 8". */
export function dueLabel(date: IsoDate, today: IsoDate): string {
  if (date === today) return 'Today';
  if (date === addDays(today, -1)) return 'Yesterday';
  if (date === addDays(today, 1)) return 'Tomorrow';
  const { y, m, d } = parts(date);
  const at = new Date(Date.UTC(y, m - 1, d, 12));
  const days = daysBetween(today, date);
  const opts: Intl.DateTimeFormatOptions =
    days > 0 && days < 7
      ? { weekday: 'long', timeZone: 'UTC' }
      : {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: parts(today).y === y ? undefined : 'numeric',
          timeZone: 'UTC',
        };
  return at.toLocaleDateString(undefined, opts);
}

/** "9:30 AM" from "09:30". */
export function timeLabel(time: string): string {
  const [h, m] = time.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** When a hold ends, in the person's zone: "Tomorrow, 8:00 AM". */
export function holdLabel(until: string, timeZone: string, today: IsoDate) {
  const at = new Date(until);
  const date = at.toLocaleDateString('en-CA', { timeZone });
  const time = at.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  });
  return `${dueLabel(date, today)}, ${time}`;
}

/** "Thu, Jan 15", with the year only when it's most of a year away. */
export function shortDate(date: IsoDate, today: IsoDate): string {
  const { y, m, d } = parts(date);
  const far = Math.abs(daysBetween(today, date)) > 330;
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: far ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
}
