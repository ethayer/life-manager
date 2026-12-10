import { describe, expect, it } from 'vitest';
import { Priority, RepeatMode, TaskStatus } from '../vocabulary.js';
import { type DayPlacementLike, orderMyDay } from './dayOrder.js';
import type { TaskLike } from './views.js';

const task = (id: string, priority: Priority = Priority.Medium): TaskLike => ({
  id,
  title: id,
  status: TaskStatus.Open,
  priority,
  dueDate: '2026-12-09',
  dueTime: null,
  holdUntil: null,
  repeatMode: RepeatMode.None,
  completedAt: null,
  deletedAt: null,
  sortOrder: 0,
});
const day = (date: string, ids: string[]): DayPlacementLike[] =>
  ids.map((taskId, position) => ({
    taskId,
    date,
    position,
    listSize: ids.length,
  }));
const ids = (ts: TaskLike[]) => ts.map((t) => t.id);
const TODAY = '2026-12-09';

describe('orderMyDay', () => {
  it('starts by priority when there is no history', () => {
    const tasks = [
      task('low', Priority.Low),
      task('mid'),
      task('high', Priority.High),
    ];
    expect(ids(orderMyDay(tasks, [], TODAY))).toEqual(['high', 'mid', 'low']);
  });

  it('keeps the order you set today exactly', () => {
    const tasks = [
      task('a', Priority.High),
      task('b'),
      task('c', Priority.Low),
    ];
    const order = orderMyDay(tasks, day(TODAY, ['c', 'a', 'b']), TODAY);
    expect(ids(order)).toEqual(['c', 'a', 'b']);
  });

  it('learns from recent days, the latest counting most', () => {
    const tasks = [task('stretch'), task('call', Priority.High), task('read')];
    const placements = [
      ...day('2026-12-01', ['call', 'stretch', 'read']),
      ...day('2026-12-07', ['stretch', 'read', 'call']),
      ...day('2026-12-08', ['stretch', 'read', 'call']),
    ];
    expect(ids(orderMyDay(tasks, placements, TODAY))).toEqual([
      'stretch',
      'read',
      'call',
    ]);
  });

  it('forgets days past the history window', () => {
    const tasks = [task('a', Priority.High), task('b', Priority.Low)];
    const old = day('2026-11-01', ['b', 'a']);
    expect(ids(orderMyDay(tasks, old, TODAY))).toEqual(['a', 'b']);
  });

  it('fits a new task in without moving the rest', () => {
    const tasks = [task('a'), task('b'), task('c'), task('new', Priority.High)];
    const order = orderMyDay(tasks, day(TODAY, ['c', 'b', 'a']), TODAY);
    expect(ids(order).filter((id) => id !== 'new')).toEqual(['c', 'b', 'a']);
    expect(ids(order)[1]).toBe('new');
  });
});
