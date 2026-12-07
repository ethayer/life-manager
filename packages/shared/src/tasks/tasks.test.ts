import { describe, expect, it } from 'vitest';
import { addMonths, dateInZone, zonedInstant } from './dates.js';
import { holdUntil } from './hold.js';
import {
  describeRepeat,
  formatSchedule,
  nextDueDate,
  parseSchedule,
} from './repeat.js';
import { todayView } from './views.js';

const schedule = (rule: string, dueDate: string | null) => ({
  repeatMode: 'schedule' as const,
  repeatRule: rule,
  repeatEvery: null,
  repeatUnit: null,
  dueDate,
});

describe('dates', () => {
  it('keeps month ends inside the month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
  });

  it('finds wall-clock times across daylight saving', () => {
    expect(
      zonedInstant('2026-12-07', '08:00', 'America/Los_Angeles').toISOString(),
    ).toBe('2026-12-07T16:00:00.000Z');
    expect(
      zonedInstant('2026-07-07', '08:00', 'America/Los_Angeles').toISOString(),
    ).toBe('2026-07-07T15:00:00.000Z');
    expect(
      dateInZone('America/Los_Angeles', new Date('2026-12-07T01:00:00Z')),
    ).toBe('2026-12-06');
  });
});

describe('repeats on a schedule', () => {
  it('puts a late task back on schedule (due Monday, done Wednesday → next Monday)', () => {
    // 2026-12-07 is a Monday.
    expect(
      nextDueDate(schedule('FREQ=WEEKLY;BYDAY=MO', '2026-12-07'), '2026-12-09'),
    ).toBe('2026-12-14');
  });

  it('done early still moves past the due date', () => {
    expect(
      nextDueDate(schedule('FREQ=WEEKLY;BYDAY=MO', '2026-12-07'), '2026-12-05'),
    ).toBe('2026-12-14');
  });

  it('handles several weekdays, months and years', () => {
    expect(
      nextDueDate(
        schedule('FREQ=WEEKLY;BYDAY=MO,TH', '2026-12-07'),
        '2026-12-07',
      ),
    ).toBe('2026-12-10');
    expect(
      nextDueDate(
        schedule('FREQ=MONTHLY;BYMONTHDAY=31', '2026-01-31'),
        '2026-01-31',
      ),
    ).toBe('2026-02-28');
    expect(
      nextDueDate(
        schedule('FREQ=YEARLY;BYMONTH=5;BYMONTHDAY=3', '2026-05-03'),
        '2026-05-10',
      ),
    ).toBe('2027-05-03');
    expect(
      nextDueDate(schedule('FREQ=DAILY', '2026-12-01'), '2026-12-06'),
    ).toBe('2026-12-07');
  });

  it('keeps every-other-week on its own weeks', () => {
    const t = schedule('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO', '2026-12-07');
    expect(nextDueDate(t, '2026-12-07')).toBe('2026-12-21');
  });

  it('round-trips rules and describes them', () => {
    const s = parseSchedule('FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR')!;
    expect(formatSchedule(s)).toBe('FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR');
    expect(describeRepeat(schedule(formatSchedule(s), null))).toBe(
      'Every weekday',
    );
    expect(describeRepeat(schedule('FREQ=WEEKLY;BYDAY=MO,TH', null))).toBe(
      'Every Monday and Thursday',
    );
  });
});

describe('repeats every N', () => {
  it('counts from the day it was done', () => {
    const t = {
      repeatMode: 'interval' as const,
      repeatRule: null,
      repeatEvery: 3,
      repeatUnit: 'day' as const,
      dueDate: '2026-12-01',
    };
    expect(nextDueDate(t, '2026-12-04')).toBe('2026-12-07');
    expect(describeRepeat(t)).toBe('Every 3 days after it’s done');
  });
});

describe('On Hold', () => {
  // Sunday 2026-12-06, 5:30 PM in Los Angeles.
  const now = new Date('2026-12-07T01:30:00Z');
  const tz = 'America/Los_Angeles';

  it('returns at 8 AM local for tomorrow, the weekend and next week', () => {
    expect(holdUntil('tomorrow', tz, now).toISOString()).toBe(
      '2026-12-07T16:00:00.000Z',
    );
    expect(holdUntil('thisWeekend', tz, now).toISOString()).toBe(
      '2026-12-12T16:00:00.000Z',
    );
    expect(holdUntil('nextWeek', tz, now).toISOString()).toBe(
      '2026-12-07T16:00:00.000Z',
    );
    expect(holdUntil('laterToday', tz, now).toISOString()).toBe(
      '2026-12-07T04:30:00.000Z',
    );
  });
});

describe('Today', () => {
  const base = {
    title: 't',
    status: 'open' as const,
    priority: 'medium' as const,
    dueTime: null,
    holdUntil: null,
    repeatMode: 'none' as const,
    completedAt: null,
    deletedAt: null,
    sortOrder: 0,
  };
  it('sorts overdue into Still waiting and back-from-hold into today', () => {
    const now = new Date('2026-12-07T17:00:00Z');
    const view = todayView(
      [
        { ...base, id: 'late', dueDate: '2026-12-05' },
        { ...base, id: 'today', dueDate: '2026-12-07', priority: 'low' },
        { ...base, id: 'high', dueDate: '2026-12-07', priority: 'high' },
        {
          ...base,
          id: 'back',
          dueDate: '2026-12-05',
          status: 'onHold' as const,
          holdUntil: '2026-12-07T16:00:00Z',
        },
        {
          ...base,
          id: 'held',
          dueDate: '2026-12-07',
          status: 'onHold' as const,
          holdUntil: null,
        },
        { ...base, id: 'later', dueDate: '2026-12-09' },
      ],
      '2026-12-07',
      now,
    );
    expect(view.stillWaiting.map((t) => t.id)).toEqual(['late']);
    expect(view.today.map((t) => t.id)).toEqual(['high', 'back', 'today']);
  });
});
