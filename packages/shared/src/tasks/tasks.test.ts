import { describe, expect, it } from 'vitest';
import { addMonths, dateInZone, zonedInstant } from './dates.js';
import { holdUntil } from './hold.js';
import {
  describeRepeat,
  formatSchedule,
  nextDueDate,
  parseSchedule,
  staleSteps,
  stepsFreshFrom,
  upcoming,
} from './repeat.js';
import { editPatch, todayView } from './views.js';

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

describe('monthly repeats', () => {
  it('lands on a chosen day, the last day, or the nth weekday', () => {
    const on15 = parseSchedule('FREQ=MONTHLY;BYMONTHDAY=15')!;
    expect(upcoming(on15, '2026-12-08', 3)).toEqual([
      '2026-12-15',
      '2027-01-15',
      '2027-02-15',
    ]);
    const last = parseSchedule('FREQ=MONTHLY;BYMONTHDAY=-1')!;
    expect(upcoming(last, '2027-01-31', 3)).toEqual([
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
    ]);
    // December 2026 starts on a Tuesday.
    const firstSat = parseSchedule('FREQ=MONTHLY;BYDAY=1SA')!;
    expect(upcoming(firstSat, '2026-12-08', 2)).toEqual([
      '2027-01-02',
      '2027-02-06',
    ]);
    const lastFri = parseSchedule('FREQ=MONTHLY;INTERVAL=2;BYDAY=-1FR')!;
    expect(upcoming(lastFri, '2026-12-01', 2)).toEqual([
      '2026-12-25',
      '2027-02-26',
    ]);
  });

  it('keeps a late finish on the schedule', () => {
    expect(
      nextDueDate(
        schedule('FREQ=MONTHLY;BYDAY=1SA', '2027-01-02'),
        '2027-01-05',
      ),
    ).toBe('2027-02-06');
  });

  it('round-trips and describes them', () => {
    for (const rule of [
      'FREQ=MONTHLY;BYMONTHDAY=-1',
      'FREQ=MONTHLY;INTERVAL=2;BYDAY=3TU',
      'FREQ=MONTHLY;BYDAY=-1FR',
    ]) {
      expect(formatSchedule(parseSchedule(rule)!)).toBe(rule);
    }
    expect(describeRepeat(schedule('FREQ=MONTHLY;BYMONTHDAY=15', null))).toBe(
      'Every month on the 15th',
    );
    expect(describeRepeat(schedule('FREQ=MONTHLY;BYMONTHDAY=-1', null))).toBe(
      'Every month on the last day',
    );
    expect(describeRepeat(schedule('FREQ=MONTHLY;BYDAY=1SA', null))).toBe(
      'Every month on the first Saturday',
    );
    expect(
      describeRepeat(schedule('FREQ=MONTHLY;INTERVAL=2;BYDAY=-1FR', null)),
    ).toBe('Every 2 months on the last Friday');
  });
});

describe('yearly repeats', () => {
  it('lands on a date, the nth weekday of a month, or every few years', () => {
    // Thanksgiving: the fourth Thursday of November.
    const t = parseSchedule('FREQ=YEARLY;BYMONTH=11;BYDAY=4TH')!;
    expect(upcoming(t, '2026-12-08', 2)).toEqual(['2027-11-25', '2028-11-23']);
    const leap = parseSchedule('FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1')!;
    expect(upcoming(leap, '2027-01-01', 2)).toEqual([
      '2027-02-28',
      '2028-02-29',
    ]);
    const every2 = parseSchedule(
      'FREQ=YEARLY;INTERVAL=2;BYMONTH=5;BYMONTHDAY=3',
    )!;
    expect(upcoming(every2, '2026-12-08', 2)).toEqual([
      '2027-05-03',
      '2029-05-03',
    ]);
  });

  it('round-trips and describes them', () => {
    for (const rule of [
      'FREQ=YEARLY;BYMONTH=5;BYMONTHDAY=3',
      'FREQ=YEARLY;INTERVAL=2;BYMONTH=11;BYDAY=4TH',
      'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1',
    ]) {
      expect(formatSchedule(parseSchedule(rule)!)).toBe(rule);
    }
    expect(
      describeRepeat(schedule('FREQ=YEARLY;BYMONTH=11;BYDAY=4TH', null)),
    ).toBe('Every year on the fourth Thursday of November');
    expect(
      describeRepeat(
        schedule('FREQ=YEARLY;INTERVAL=2;BYMONTH=2;BYMONTHDAY=-1', null),
      ),
    ).toBe('Every 2 years on the last day of February');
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
    expect(describeRepeat(t)).toBe('3 days after you finish it');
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

  it('lets go of a task back from a hold once it gets a later date', () => {
    const now = new Date('2026-12-07T17:00:00Z');
    const back = {
      ...base,
      id: 'back',
      dueDate: '2026-12-05',
      status: 'onHold' as const,
      holdUntil: '2026-12-07T16:00:00Z',
    };
    const moved = {
      ...back,
      ...editPatch(back, { dueDate: '2027-03-01' }, now),
    };
    expect(todayView([moved], '2026-12-07', now).today).toEqual([]);

    const someday = { ...back, ...editPatch(back, { dueDate: null }, now) };
    expect(todayView([someday], '2026-12-07', now).today).toEqual([]);
  });

  it('keeps a hold through other edits, and while it still runs', () => {
    const now = new Date('2026-12-07T17:00:00Z');
    const held = {
      ...base,
      id: 'held',
      dueDate: '2026-12-07',
      status: 'onHold' as const,
      holdUntil: '2026-12-10T16:00:00Z',
    };
    const later = { dueDate: '2026-12-20' };
    expect(editPatch(held, later, now)).toEqual(later);
    const back = { ...held, holdUntil: '2026-12-07T16:00:00Z' };
    expect(editPatch(back, {}, now)).toEqual({});
  });
});

describe('stepsFreshFrom', () => {
  const interval = (every: number, unit: 'day' | 'week', dueDate: string) => ({
    repeatMode: 'interval' as const,
    repeatRule: null,
    repeatEvery: every,
    repeatUnit: unit,
    dueDate,
  });

  it('is null while the task is not past its due date', () => {
    expect(
      stepsFreshFrom(schedule('FREQ=DAILY', '2026-12-25'), '2026-12-25'),
    ).toBeNull();
    expect(
      stepsFreshFrom(schedule('FREQ=DAILY', '2026-12-26'), '2026-12-25'),
    ).toBeNull();
  });

  it('is null for one-offs and tasks with no date', () => {
    const oneOff = {
      ...schedule('FREQ=DAILY', '2026-12-20'),
      repeatMode: 'none' as const,
    };
    expect(stepsFreshFrom(oneOff, '2026-12-25')).toBeNull();
    expect(
      stepsFreshFrom(schedule('FREQ=DAILY', null), '2026-12-25'),
    ).toBeNull();
  });

  it('a daily task left unchecked starts fresh each new day', () => {
    expect(
      stepsFreshFrom(schedule('FREQ=DAILY', '2026-12-24'), '2026-12-25'),
    ).toBe('2026-12-25');
    expect(
      stepsFreshFrom(schedule('FREQ=DAILY', '2026-12-20'), '2026-12-25'),
    ).toBe('2026-12-25');
  });

  it('a weekly task waits for its next weekday', () => {
    // Mondays; due Mon 21 Dec.
    const t = schedule('FREQ=WEEKLY;BYDAY=MO', '2026-12-21');
    expect(stepsFreshFrom(t, '2026-12-25')).toBeNull();
    expect(stepsFreshFrom(t, '2026-12-28')).toBe('2026-12-28');
  });

  it('a monthly task keeps its ticks until next month comes round', () => {
    const t = schedule('FREQ=MONTHLY;BYMONTHDAY=15', '2026-12-15');
    expect(stepsFreshFrom(t, '2026-12-20')).toBeNull();
    expect(stepsFreshFrom(t, '2027-01-15')).toBe('2027-01-15');
  });

  it('counts every N units from the due date', () => {
    const t = interval(3, 'day', '2026-12-20');
    expect(stepsFreshFrom(t, '2026-12-22')).toBeNull();
    expect(stepsFreshFrom(t, '2026-12-25')).toBe('2026-12-23');
  });
});

describe('staleSteps', () => {
  const daily = schedule('FREQ=DAILY', '2026-12-24');
  it('unticks steps ticked before today on a daily task left unchecked', () => {
    const steps = [
      { id: 'a', done: true, doneOn: '2026-12-24' },
      { id: 'b', done: true, doneOn: '2026-12-25' },
      { id: 'c', done: false, doneOn: null },
      { id: 'd', done: true, doneOn: null },
    ];
    expect(staleSteps(daily, steps, '2026-12-25').map((s) => s.id)).toEqual([
      'a',
      'd',
    ]);
  });
  it('leaves steps alone while the occurrence is current', () => {
    expect(
      staleSteps(daily, [{ done: true, doneOn: '2026-12-23' }], '2026-12-24'),
    ).toEqual([]);
  });
});
