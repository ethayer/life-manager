import { describe, expect, it } from 'vitest';
import {
  GoalCountPer,
  GoalStatus,
  Priority,
  RepeatMode,
  TaskStatus,
} from '../vocabulary.js';
import {
  byGoalOrder,
  countPeriodStart,
  goalGroup,
  goalProgress,
  type GoalTaskLike,
  liveGoalOf,
  readyToAchieve,
} from './goals.js';

const task = (id: string, extra: Partial<GoalTaskLike> = {}): GoalTaskLike => ({
  id,
  title: id,
  status: TaskStatus.Open,
  priority: Priority.Medium,
  dueDate: null,
  dueTime: null,
  holdUntil: null,
  repeatMode: RepeatMode.None,
  completedAt: null,
  deletedAt: null,
  sortOrder: 0,
  goalId: 'g',
  ...extra,
});
const zone = 'America/Chicago';
// Thursday, Dec 24 2026.
const today = '2026-12-24';
const now = new Date('2026-12-24T18:00:00Z');

describe('countPeriodStart', () => {
  it('starts weeks on Sunday, months on the 1st, years on Jan 1', () => {
    expect(countPeriodStart(GoalCountPer.Week, today)).toBe('2026-12-20');
    expect(countPeriodStart(GoalCountPer.Week, '2026-12-20')).toBe(
      '2026-12-20',
    );
    expect(countPeriodStart(GoalCountPer.Month, today)).toBe('2026-12-01');
    expect(countPeriodStart(GoalCountPer.Year, today)).toBe('2026-01-01');
  });
});

describe('goalProgress', () => {
  it('counts one-off tasks, held ones too, and skips other goals and the Archive', () => {
    const tasks = [
      task('a', { status: TaskStatus.Done }),
      task('b', { status: TaskStatus.OnHold }),
      task('c'),
      task('d', { goalId: 'other', status: TaskStatus.Done }),
      task('e', { deletedAt: '2026-12-01T00:00:00Z' }),
    ];
    const p = goalProgress('g', tasks, [], today, zone, now);
    expect(p.done).toBe(1);
    expect(p.total).toBe(3);
    expect(readyToAchieve(p)).toBe(false);
    expect(
      readyToAchieve(goalProgress('g', [tasks[0]!], [], today, zone, now)),
    ).toBe(true);
    expect(readyToAchieve({ done: 0, total: 0 })).toBe(false);
  });

  it('counts a repeating task’s check-offs in its own period, in the person’s zone', () => {
    const walk = task('walk', { repeatMode: RepeatMode.Interval });
    const read = task('read', {
      repeatMode: RepeatMode.Schedule,
      goalCountPer: GoalCountPer.Month,
    });
    const done = (taskId: string, completedAt: string) => ({
      taskId,
      completedAt,
    });
    const p = goalProgress(
      'g',
      [walk, read],
      [
        done('walk', '2026-12-21T15:00:00Z'),
        done('walk', '2026-12-23T15:00:00Z'),
        // Saturday evening in Chicago, though Sunday in UTC: last week.
        done('walk', '2026-12-20T03:00:00Z'),
        done('read', '2026-12-02T15:00:00Z'),
        done('read', '2026-11-30T15:00:00Z'),
      ],
      today,
      zone,
      now,
    );
    expect(p.total).toBe(0);
    expect(p.repeats.map((r) => [r.task.id, r.times, r.per])).toEqual([
      ['walk', 2, 'week'],
      ['read', 1, 'month'],
    ]);
  });

  it('names the soonest dated task still to do', () => {
    const p = goalProgress(
      'g',
      [
        task('later', { dueDate: '2027-01-10' }),
        task('soon', { dueDate: '2026-12-28' }),
        task('done', { dueDate: '2026-12-01', status: TaskStatus.Done }),
        task('held', { dueDate: '2026-12-02', status: TaskStatus.OnHold }),
      ],
      [],
      today,
      zone,
      now,
    );
    expect(p.nextDue?.id).toBe('soon');
  });
});

describe('goals', () => {
  const goal = (extra = {}) => ({
    id: 'g',
    status: GoalStatus.Active,
    holdUntil: null,
    deletedAt: null,
    ...extra,
  });

  it('groups by status, and a dated hold ends on its own', () => {
    expect(goalGroup(goal(), now)).toBe('active');
    expect(goalGroup(goal({ status: GoalStatus.Achieved }), now)).toBe(
      'achieved',
    );
    expect(goalGroup(goal({ status: GoalStatus.OnHold }), now)).toBe('onHold');
    expect(
      goalGroup(
        goal({ status: GoalStatus.OnHold, holdUntil: '2026-12-01T00:00:00Z' }),
        now,
      ),
    ).toBe('active');
  });

  it('treats an archived goal’s tasks as having none', () => {
    const goals = new Map([
      ['g', goal()],
      ['gone', goal({ id: 'gone', deletedAt: '2026-12-01T00:00:00Z' })],
    ]);
    expect(liveGoalOf({ goalId: 'g' }, goals)?.id).toBe('g');
    expect(liveGoalOf({ goalId: 'gone' }, goals)).toBeUndefined();
    expect(liveGoalOf({ goalId: null }, goals)).toBeUndefined();
  });
});

describe('byGoalOrder', () => {
  it('puts dragged tasks first, then the rest by due date', () => {
    const list = [
      task('undated'),
      task('late', { dueDate: '2027-02-01' }),
      { ...task('second'), goalSortOrder: 1 },
      task('soon', { dueDate: '2026-12-28' }),
      { ...task('first'), goalSortOrder: 0 },
    ].sort(byGoalOrder);
    expect(list.map((t) => t.id)).toEqual([
      'first',
      'second',
      'soon',
      'late',
      'undated',
    ]);
  });
});
