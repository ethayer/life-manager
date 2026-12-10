/**
 * Guess a new task's category from its title, with no model: a small
 * naive Bayes word matcher trained on your own tasks (each title is an
 * example for its category), seeded with each category's name and
 * description so it has something to go on before there is history.
 * It runs in the browser, offline, and is quick enough to run on every
 * keystroke.
 */

export interface GuessCategory {
  id: string;
  name: string;
  /** Rich text (HTML) or plain text, or null. */
  description?: string | null;
}

export interface GuessTask {
  title: string;
  categoryId: string;
}

export interface CategoryGuesser {
  /**
   * The likeliest category for a title, or null when the words give no
   * real clue. While typing, the last word may be unfinished, so it also
   * matches known words that start with it.
   */
  guess(title: string): string | null;
}

/** Words that say nothing about where a task belongs. */
const STOP = new Set(
  (
    'a an the and or but of to in on at for from with by into onto up out ' +
    'off over about my our your his her their its me us them it is are be ' +
    'do get go make new some any all this that these those then than so ' +
    'just more next today tomorrow tonight week weekend morning evening ' +
    'call check buy book pick take put'
  ).split(' '),
);
// "call", "buy" and friends are on the list on purpose: they turn up in every
// category (call the vet, call mum, buy milk, buy a gift) and only add noise.

/** A light stem, so "dishes" and "dish", "cleaning" and "clean" meet. */
export function stem(word: string): string {
  let w = word;
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -3) + 'y';
  else if (w.length > 4 && w.endsWith('es') && /(sh|ch|x|ss)es$/.test(w))
    w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss'))
    w = w.slice(0, -1);
  return w;
}

const stripHtml = (s: string) =>
  s.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');

/** Lowercase words, without stop words, lightly stemmed. */
export function tokenize(text: string): string[] {
  return (
    stripHtml(text)
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  )
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);
}

/** How much a category's name and description count, in task titles. */
const NAME_WEIGHT = 3;
const DESCRIPTION_WEIGHT = 1;
/** The shortest unfinished word worth matching by its start. */
const MIN_PREFIX = 3;
/** How sure the best guess must be (its share of the probability). */
const MIN_SHARE = 0.55;
/**
 * Smoothing for words a category hasn't seen. Small, because there are
 * only a handful of examples per category and one shared word should
 * count for a lot.
 */
const ALPHA = 0.1;

export function buildCategoryGuesser(
  categories: GuessCategory[],
  tasks: GuessTask[],
): CategoryGuesser {
  const ids = categories.map((c) => c.id);
  const index = new Map(ids.map((id, i) => [id, i]));
  /** word -> its weight in each category, by index. */
  const counts = new Map<string, number[]>();
  const totals = ids.map(() => 0);
  const examples = ids.map(() => 0);

  const add = (i: number, words: string[], weight: number) => {
    for (const w of words) {
      let row = counts.get(w);
      if (!row) counts.set(w, (row = ids.map(() => 0)));
      row[i] += weight;
      totals[i] += weight;
    }
  };

  categories.forEach((c, i) => {
    add(i, tokenize(c.name), NAME_WEIGHT);
    if (c.description) add(i, tokenize(c.description), DESCRIPTION_WEIGHT);
  });
  for (const t of tasks) {
    const i = index.get(t.categoryId);
    if (i === undefined) continue;
    const words = [...new Set(tokenize(t.title))];
    add(i, words, 1);
    examples[i] += 1;
  }

  const vocabulary = [...counts.keys()];
  const v = Math.max(vocabulary.length, 1);
  const allExamples = examples.reduce((a, b) => a + b, 0);

  /** A word's weight per category, or null when it has never been seen. */
  const row = (word: string): number[] | null => counts.get(word) ?? null;
  /** Every known word that starts with this unfinished one, added up. */
  const prefixRow = (part: string): number[] | null => {
    if (part.length < MIN_PREFIX) return null;
    let sum: number[] | null = null;
    for (const w of vocabulary) {
      if (!w.startsWith(part)) continue;
      const r = counts.get(w)!;
      sum = sum ? sum.map((x, i) => x + r[i]) : [...r];
    }
    return sum;
  };

  return {
    guess(title: string): string | null {
      if (ids.length === 0) return null;
      if (ids.length === 1) return tokenize(title).length ? ids[0] : null;
      const raw = stripHtml(title).toLowerCase();
      const words = tokenize(title);
      // The last word is still being typed unless a space or mark follows.
      const unfinished =
        words.length > 0 &&
        /[\p{L}\p{N}]$/u.test(raw.trimEnd()) &&
        !/\s$/.test(raw);
      const rows: number[][] = [];
      words.forEach((w, n) => {
        const exact = row(w);
        if (exact) rows.push(exact);
        else if (unfinished && n === words.length - 1) {
          const lastRaw = raw.match(/[\p{L}\p{N}]+$/u)?.[0] ?? w;
          const p = prefixRow(lastRaw) ?? prefixRow(w);
          if (p) rows.push(p);
        }
      });
      if (rows.length === 0) return null;

      // Naive Bayes in log space, with light smoothing and a gentle
      // prior, so a busy category doesn't win every close call.
      const scores = ids.map((_, i) => {
        let s = Math.log((examples[i] + 1) / (allExamples + ids.length)) / 2;
        for (const r of rows)
          s += Math.log((r[i] + ALPHA) / (totals[i] + ALPHA * v));
        return s;
      });
      const best = scores.reduce((b, s, i) => (s > scores[b] ? i : b), 0);
      // It must have actually seen one of these words.
      if (!rows.some((r) => r[best] > 0)) return null;
      const top = Math.max(...scores);
      const sum = scores.reduce((a, s) => a + Math.exp(s - top), 0);
      return 1 / sum >= MIN_SHARE ? ids[best] : null;
    },
  };
}
