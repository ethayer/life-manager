import { describe, expect, it } from 'vitest';
import { type TaskLike, upcomingByDate } from './views.js';

const today = '2026-12-25';
const now = new Date('2026-12-25T18:00:00Z');

const task = (id: string, over: Partial<TaskLike> = {}): TaskLike => ({
  id,
  title: id,
  status: 'open',
  priority: 'medium',
  dueDate: null,
  dueTime: null,
  holdUntil: null,
  repeatMode: 'none',
  completedAt: null,
  deletedAt: null,
  sortOrder: 0,
  ...over,
});
const order = (tasks: TaskLike[]) =>
  upcomingByDate(tasks, today, now).map((t) => t.id);

describe('upcoming tasks by date', () => {
  it('sorts upcoming tasks and leaves the others in place', () => {
    expect(
      order([
        task('march', { dueDate: '2027-03-01' }),
        task('someday'),
        task('tomorrow', { dueDate: '2026-12-26' }),
        task('today', { dueDate: today }),
        task('january', { dueDate: '2027-01-05' }),
        task('overdue', { dueDate: '2026-12-20' }),
      ]),
    ).toEqual(['tomorrow', 'someday', 'january', 'today', 'march', 'overdue']);
  });

  it('puts earlier times first, and keeps the given order for ties', () => {
    const dueDate = '2026-12-26';
    expect(
      order([
        task('b', { dueDate }),
        task('a', { dueDate }),
        task('noon', { dueDate, dueTime: '12:00' }),
        task('morning', { dueDate, dueTime: '08:00' }),
      ]),
    ).toEqual(['morning', 'noon', 'b', 'a']);
  });

  it('leaves held tasks where they are', () => {
    expect(
      order([
        task('held', { status: 'onHold', dueDate: '2027-02-01' }),
        task('later', { dueDate: '2027-01-02' }),
        task('sooner', { dueDate: '2027-01-01' }),
      ]),
    ).toEqual(['held', 'sooner', 'later']);
  });
});
