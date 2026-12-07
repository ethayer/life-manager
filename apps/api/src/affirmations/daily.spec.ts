import { describe, expect, it } from 'vitest';
import { localDate, pickForDay, seasonOf } from './daily.js';

describe('daily affirmation', () => {
  it('uses the date in the person’s time zone', () => {
    const now = new Date('2026-12-07T01:30:00Z');
    expect(localDate('UTC', now)).toBe('2026-12-07');
    expect(localDate('America/Los_Angeles', now)).toBe('2026-12-06');
  });

  it('knows the season', () => {
    expect(seasonOf('2026-12-06')).toBe('winter');
    expect(seasonOf('2026-04-01')).toBe('spring');
  });

  it('picks the same one all day, whatever the order', () => {
    const items = ['c', 'a', 'b'].map((id) => ({ id }));
    const pick = pickForDay(items, '2026-12-06');
    expect(pickForDay([...items].reverse(), '2026-12-06')).toEqual(pick);
    expect(pickForDay([], '2026-12-06')).toBeNull();
  });
});
