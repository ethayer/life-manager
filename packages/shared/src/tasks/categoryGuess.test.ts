import { describe, expect, it } from 'vitest';
import { buildCategoryGuesser, tokenize } from './categoryGuess.js';

const categories = [
  {
    id: 'home',
    name: 'Home',
    description: '<p>Chores, cleaning and repairs</p>',
  },
  {
    id: 'health',
    name: 'Health',
    description: 'Doctors, exercise, <em>meds</em>',
  },
  { id: 'work', name: 'Work', description: null },
];
const tasks = [
  { title: 'Do the laundry', categoryId: 'home' },
  { title: 'Wash the dishes', categoryId: 'home' },
  { title: 'Fix the kitchen tap', categoryId: 'home' },
  { title: 'Dentist appointment', categoryId: 'health' },
  { title: 'Go for a run', categoryId: 'health' },
  { title: 'Book the dentist', categoryId: 'health' },
  { title: 'Send the quarterly report', categoryId: 'work' },
  { title: 'Prepare slides for standup', categoryId: 'work' },
];

describe('tokenize', () => {
  it('drops stop words and html, and stems lightly', () => {
    expect(tokenize('<p>Wash the Dishes</p>')).toEqual(['wash', 'dish']);
    expect(tokenize('Cleaning windows')).toEqual(['clean', 'window']);
  });
});

describe('buildCategoryGuesser', () => {
  const g = buildCategoryGuesser(categories, tasks);

  it('learns from past task titles', () => {
    expect(g.guess('laundry')).toBe('home');
    expect(g.guess('Call the dentist ')).toBe('health');
    expect(g.guess('Draft report')).toBe('work');
  });

  it('uses category names and descriptions before there is history', () => {
    const fresh = buildCategoryGuesser(categories, []);
    expect(fresh.guess('Cleaning the garage')).toBe('home');
    expect(fresh.guess('Pick up meds')).toBe('health');
    expect(fresh.guess('Work on taxes')).toBe('work');
  });

  it('matches an unfinished last word by its start', () => {
    expect(g.guess('laun')).toBe('home');
    expect(g.guess('dent')).toBe('health');
    // A finished word is not stretched to fit.
    expect(g.guess('laun ')).toBeNull();
  });

  it('gives no guess without a clue', () => {
    expect(g.guess('')).toBeNull();
    expect(g.guess('the')).toBeNull();
    expect(g.guess('xylophone')).toBeNull();
    expect(g.guess('la')).toBeNull();
  });

  it('ignores tasks in unknown categories', () => {
    const h = buildCategoryGuesser(categories, [
      { title: 'zebra', categoryId: 'gone' },
    ]);
    expect(h.guess('zebra')).toBeNull();
  });

  it('holds back on a close call', () => {
    const h = buildCategoryGuesser(
      [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ],
      [
        { title: 'garden', categoryId: 'a' },
        { title: 'garden', categoryId: 'b' },
      ],
    );
    expect(h.guess('garden')).toBeNull();
  });
});
