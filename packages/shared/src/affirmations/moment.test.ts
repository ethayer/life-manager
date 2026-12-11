import { describe, expect, it } from 'vitest';
import {
  buildMoment,
  dayStatesFor,
  seasonOf,
  streakDays,
  timeOfDayFor,
} from './moment.js';

describe('moment', () => {
  it('names the time of day', () => {
    expect(timeOfDayFor(4)).toBe('lateNight');
    expect(timeOfDayFor(5)).toBe('morning');
    expect(timeOfDayFor(12)).toBe('afternoon');
    expect(timeOfDayFor(17)).toBe('evening');
    expect(timeOfDayFor(22)).toBe('lateNight');
  });

  it('knows the season', () => {
    expect(seasonOf('2026-12-06')).toBe('winter');
    expect(seasonOf('2026-04-01')).toBe('spring');
    expect(seasonOf('2026-07-01')).toBe('summer');
    expect(seasonOf('2026-10-01')).toBe('autumn');
  });

  it('says how the day is going', () => {
    expect(dayStatesFor(0, 0)).toEqual(['nothingPlanned']);
    expect(dayStatesFor(0, 2)).toEqual(['light', 'notStarted']);
    expect(dayStatesFor(0, 9)).toEqual(['full', 'notStarted']);
    expect(dayStatesFor(1, 5)).toEqual(['underWay']);
    expect(dayStatesFor(4, 2)).toEqual(['underWay', 'overHalfway', 'lastFew']);
    expect(dayStatesFor(3, 0)).toEqual(['allDone', 'light']);
    expect(dayStatesFor(9, 0)).toEqual(['allDone', 'full']);
  });

  it('counts days in a row, from yesterday when today is still empty', () => {
    const days = ['2026-12-08', '2026-12-09', '2026-12-10'];
    expect(streakDays(days, '2026-12-10')).toBe(3);
    expect(streakDays(days, '2026-12-11')).toBe(3);
    expect(streakDays(days, '2026-12-12')).toBe(0);
    expect(streakDays([...days, '2026-12-06'], '2026-12-10')).toBe(3);
  });

  it('builds a moment in the person’s time zone', () => {
    // 02:30 UTC on Friday the 11th is 20:30 on Thursday the 10th in Chicago.
    const m = buildMoment({
      timeZone: 'America/Chicago',
      now: new Date('2026-12-11T02:30:00Z'),
      done: 2,
      left: 1,
      name: 'Erik',
    });
    expect(m.date).toBe('2026-12-10');
    expect(m.weekday).toBe(4);
    expect(m.timeOfDay).toBe('evening');
    expect(m.season).toBe('winter');
    expect(m.dayStates).toEqual([
      'light',
      'underWay',
      'overHalfway',
      'lastFew',
    ]);
  });
});
