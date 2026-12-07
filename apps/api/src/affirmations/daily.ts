import type { Season } from '@sage/shared';

/** Calendar date (YYYY-MM-DD) in a time zone. */
export function localDate(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Northern-hemisphere season for a YYYY-MM-DD date. */
export function seasonOf(date: string): Season {
  const month = Number(date.slice(5, 7));
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

/** The same pick all day, a different one tomorrow. */
export function pickForDay<T extends { id: string }>(
  items: T[],
  date: string,
): T | null {
  if (!items.length) return null;
  const sorted = [...items].sort((a, b) => a.id.localeCompare(b.id));
  let hash = 0;
  for (const ch of date) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return sorted[hash % sorted.length];
}
