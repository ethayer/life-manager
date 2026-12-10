import { describe, expect, it } from 'vitest';
import { findTaskMatches, matchWords } from './taskMatch.js';

const tasks = [
  { id: 'teeth', title: 'Brush my teeth' },
  { id: 'gift', title: 'Buy mum a gift' },
  { id: 'call', title: 'Call mum' },
  { id: 'dishes', title: 'Wash the dishes' },
  { id: 'vet', title: 'Call the vet about Rex' },
];
const ids = (title: string) =>
  findTaskMatches(title, tasks).map((m) => m.task.id);

describe('matchWords', () => {
  it('drops small words and stems', () => {
    expect(matchWords('Brush my teeth')).toEqual(['brush', 'teeth']);
    expect(matchWords('Wash the dishes')).toEqual(['wash', 'dish']);
  });
});

describe('findTaskMatches', () => {
  it('treats the same words as the same task', () => {
    const [m] = findTaskMatches('Brush teeth', tasks);
    expect(m.task.id).toBe('teeth');
    expect(m.exact).toBe(true);
    expect(findTaskMatches('wash dish', tasks)[0].exact).toBe(true);
  });

  it('keeps verbs apart', () => {
    expect(ids('Call mum')[0]).toBe('call');
    expect(ids('Call mum')).not.toContain('gift');
  });

  it('finds close matches while typing', () => {
    expect(ids('Brush')).toEqual(['teeth']);
    expect(ids('Brush tee')).toEqual(['teeth']);
    expect(findTaskMatches('Brush tee', tasks)[0].exact).toBe(false);
  });

  it('finds every task with the words typed so far', () => {
    const list = [
      { id: 'mine', title: 'Wash your bedding' },
      { id: 'rylan', title: 'Wash Rylans bedding' },
    ];
    const found = (t: string) => findTaskMatches(t, list).map((m) => m.task.id);
    expect(found('wash')).toEqual(['mine', 'rylan']);
    expect(found('wash bed')).toEqual(['mine', 'rylan']);
    expect(found('wash ry')).toEqual(['rylan']);
  });

  it('needs enough to go on', () => {
    expect(ids('')).toEqual([]);
    expect(ids('Br')).toEqual([]);
    expect(ids('the')).toEqual([]);
    expect(ids('Paint the fence')).toEqual([]);
  });

  it('puts exact matches first, then keeps the given order', () => {
    const list = [
      { id: 'a', title: 'Brush teeth and floss' },
      { id: 'b', title: 'Brush teeth' },
      { id: 'c', title: 'Brush teeth' },
    ];
    expect(findTaskMatches('brush teeth', list).map((m) => m.task.id)).toEqual([
      'b',
      'c',
      'a',
    ]);
  });
});
