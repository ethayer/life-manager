import { stem } from './categoryGuess.js';

/**
 * Finds tasks you already have that look like the one you're typing, so
 * "Brush teeth" can bring back "Brush my teeth" instead of making a
 * second one. Titles are compared by their words, ignoring small ones
 * and simple endings. Unlike the category guess, verbs count here:
 * "Call mum" and "Buy mum a gift" are different tasks.
 */

/** Small words that don't change what a task is. */
const SMALL = new Set(
  (
    'a an the my our your his her their its me us to for of in on at and ' +
    'or with some any this that these those is are be'
  ).split(' '),
);

/** A title's meaningful words, lowercased and lightly stemmed. */
export function matchWords(title: string): string[] {
  return (title.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((w) => !SMALL.has(w))
    .map(stem);
}

export interface MatchableTask {
  id: string;
  title: string;
}

export interface TaskMatch<T extends MatchableTask> {
  task: T;
  /** 0 to 1: how much the two titles share. */
  score: number;
  /** The same words, so the same task. */
  exact: boolean;
}

/** Shares at least this much (Dice: shared words over both lengths). */
const MIN_SCORE = 0.5;
/** An unfinished word must be this long to match a word by its start. */
const MIN_PREFIX = 2;

/**
 * Tasks whose titles look like this one, best first. Ties keep the order
 * given, so pass tasks in your preferred order (open before done, say).
 */
export function findTaskMatches<T extends MatchableTask>(
  title: string,
  tasks: T[],
  limit = 3,
): TaskMatch<T>[] {
  const words = [...new Set(matchWords(title))];
  if (words.length === 0) return [];
  // The last word is still being typed unless a space or mark follows.
  const typing = /[\p{L}\p{N}]$/u.test(title);
  const rawLast = title.toLowerCase().match(/[\p{L}\p{N}]+$/u)?.[0] ?? '';
  const lastIsWord = typing && !SMALL.has(rawLast);
  // One short unfinished word is too little to go on.
  if (words.length === 1 && lastIsWord && rawLast.length < 3) return [];

  const found: TaskMatch<T>[] = [];
  for (const task of tasks) {
    const theirs = [...new Set(matchWords(task.title))];
    if (theirs.length === 0) continue;
    let shared = 0;
    let fullyTyped = true;
    words.forEach((w, i) => {
      if (theirs.includes(w)) {
        shared++;
        return;
      }
      const unfinished = lastIsWord && i === words.length - 1;
      if (
        unfinished &&
        rawLast.length >= MIN_PREFIX &&
        theirs.some((t) => t.startsWith(rawLast) || t.startsWith(w))
      ) {
        shared++;
        fullyTyped = false;
      }
    });
    if (shared === 0) continue;
    const score = (2 * shared) / (words.length + theirs.length);
    if (score < MIN_SCORE) continue;
    const exact =
      fullyTyped && shared === words.length && shared === theirs.length;
    found.push({ task, score, exact });
  }
  return found
    .map((m, i) => ({ m, i }))
    .sort(
      (a, b) =>
        Number(b.m.exact) - Number(a.m.exact) ||
        b.m.score - a.m.score ||
        a.i - b.i,
    )
    .slice(0, limit)
    .map(({ m }) => m);
}
