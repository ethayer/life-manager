import { describe, expect, it } from 'vitest';
import type { AffirmationConditions } from '../schemas/affirmations.js';
import type { AffirmationBucket } from '../vocabulary.js';
import { buildMoment, type Moment } from './moment.js';
import { placementShows } from './placements.js';
import {
  conditionCount,
  fillPhrase,
  matches,
  pickAffirmation,
  type PhraseLike,
} from './pick.js';

const phrase = (
  id: string,
  text: string,
  conditions: AffirmationConditions = {},
  bucket: AffirmationBucket = 'encouragement',
): PhraseLike => ({ id, bucket, text, conditions, enabled: true });

const moment = (over: Partial<Moment> = {}): Moment => ({
  ...buildMoment({
    timeZone: 'UTC',
    now: new Date('2026-12-10T09:00:00Z'), // Thursday morning
    done: 1,
    left: 4,
    name: 'Erik',
  }),
  ...over,
});

describe('matches', () => {
  it('treats an empty rule as any', () => {
    expect(matches(phrase('a', 'Hi'), moment())).toBe(true);
  });

  it('ors within a signal and ands across signals', () => {
    const p = phrase('a', 'Hi', {
      timesOfDay: ['morning', 'evening'],
      days: [0, 6],
    });
    expect(matches(p, moment())).toBe(false); // Thursday
    expect(matches(p, moment({ weekday: 6 }))).toBe(true);
    expect(matches(p, moment({ weekday: 6, timeOfDay: 'afternoon' }))).toBe(
      false,
    );
  });

  it('checks day states, overdue, moved on and categories', () => {
    expect(
      matches(phrase('a', 'x', { dayStates: ['allDone'] }), moment()),
    ).toBe(false);
    expect(
      matches(
        phrase('a', 'x', { dayStates: ['underWay', 'allDone'] }),
        moment(),
      ),
    ).toBe(true);
    expect(matches(phrase('a', 'x', { overdue: true }), moment())).toBe(false);
    expect(matches(phrase('a', 'x', { overdue: false }), moment())).toBe(true);
    expect(
      matches(phrase('a', 'x', { movedOn: true }), moment({ movedOn: true })),
    ).toBe(true);
    const cat = '5b1d3f62-6a0c-4d4f-9a8e-0c7a4f1d2e3b';
    expect(matches(phrase('a', 'x', { categoryIds: [cat] }), moment())).toBe(
      false,
    );
    expect(
      matches(
        phrase('a', 'x', { categoryIds: [cat] }),
        moment({ categoryId: cat }),
      ),
    ).toBe(true);
  });

  it('needs a run of days for showing up and for {days}', () => {
    expect(matches(phrase('a', 'x', { showingUp: true }), moment())).toBe(
      false,
    );
    expect(
      matches(phrase('a', 'x', { showingUp: true }), moment({ streak: 3 })),
    ).toBe(true);
    expect(matches(phrase('a', '{days} in a row'), moment({ streak: 2 }))).toBe(
      false,
    );
    expect(matches(phrase('a', '{days} in a row'), moment({ streak: 5 }))).toBe(
      true,
    );
  });

  it('skips {left} when nothing is left', () => {
    expect(matches(phrase('a', '{left} to go'), moment({ left: 0 }))).toBe(
      false,
    );
  });
});

describe('fillPhrase', () => {
  it('writes small numbers as words', () => {
    expect(
      fillPhrase('{name}: {left} left, {days} in a row', moment({ streak: 5 })),
    ).toBe('Erik: four things left, five days in a row');
    expect(fillPhrase('{left}', moment({ left: 1 }))).toBe('one thing');
    expect(fillPhrase('{days}', moment({ streak: 21 }))).toBe('21 days');
  });

  it('names you only where the phrase says {name}', () => {
    expect(fillPhrase('Good morning', moment())).toBe('Good morning');
    expect(fillPhrase('Still up, {name}? Go gently', moment())).toBe(
      'Still up, Erik? Go gently',
    );
  });

  it('drops {name} cleanly when there is no name', () => {
    const nameless = moment({ name: '' });
    expect(fillPhrase('Good morning, {name}', nameless)).toBe('Good morning');
    expect(fillPhrase('Still up, {name}? Go gently', nameless)).toBe(
      'Still up? Go gently',
    );
  });
});

describe('pickAffirmation', () => {
  const phrases = [
    phrase('a', 'One small step is still a step.'),
    phrase('b', 'You don’t have to do everything today.'),
    phrase('c', 'Good morning', {}, 'greeting'),
    phrase('d', 'Rest is part of the work.', {}, 'rest'),
    { ...phrase('e', 'Turned off'), enabled: false },
  ];

  it('only uses kinds that fit the spot', () => {
    expect(pickAffirmation(phrases, moment(), 'todayGreeting')?.id).toBe('c');
    expect(pickAffirmation(phrases, moment(), 'allDone')).toBeNull();
    const card = pickAffirmation(phrases, moment(), 'todayCard')?.id;
    expect(['a', 'b', 'd']).toContain(card);
  });

  it('is steady for the same moment, whatever the order', () => {
    const one = pickAffirmation(phrases, moment(), 'todayCard');
    expect(
      pickAffirmation([...phrases].reverse(), moment(), 'todayCard'),
    ).toEqual(one);
  });

  it('skips recent picks while others are left', () => {
    const pick = pickAffirmation(phrases, moment(), 'categoryHeader', {
      recent: ['a'],
    });
    expect(pick?.id).toBe('b');
    const only = pickAffirmation(phrases, moment(), 'categoryHeader', {
      recent: ['a', 'b'],
    });
    expect(['a', 'b']).toContain(only?.id);
  });

  it('never picks turned-off or archived phrases', () => {
    const p = [
      { ...phrase('x', 'Off'), enabled: false },
      { ...phrase('y', 'Archived'), deletedAt: '2026-12-01T00:00:00Z' },
    ];
    expect(pickAffirmation(p, moment(), 'todayCard')).toBeNull();
  });

  it('favours phrases that name more of the moment', () => {
    const specific = phrase('z', 'Morning, under way', {
      timesOfDay: ['morning'],
      dayStates: ['underWay'],
      days: [4],
    });
    const many = [
      specific,
      ...'abcdefgh'.split('').map((id) => phrase(id, id)),
    ];
    let hits = 0;
    for (let d = 1; d <= 28; d++) {
      const date = `2026-02-${String(d).padStart(2, '0')}`;
      if (pickAffirmation(many, moment({ date }), 'todayCard')?.id === 'z')
        hits++;
    }
    // Weight 8 against 8 × 1: about half the days, far more than 1 in 9.
    expect(hits).toBeGreaterThan(7);
  });

  it('counts named signals', () => {
    expect(conditionCount({})).toBe(0);
    expect(conditionCount({ timesOfDay: [], overdue: false })).toBe(1);
  });
});

describe('placementShows', () => {
  it('follows the level', () => {
    expect(placementShows('todayCard', 'few')).toBe(true);
    expect(placementShows('letGoToast', 'few')).toBe(false);
    expect(placementShows('letGoToast', 'many')).toBe(true);
    expect(placementShows('todayCard', 'off')).toBe(false);
  });
});
