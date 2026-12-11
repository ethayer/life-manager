import { describe, expect, it } from 'vitest';
import { PLACEMENTS } from './affirmations/placements.js';
import { DEFAULT_AFFIRMATIONS } from './defaults.js';
import { affirmationConditionsSchema } from './schemas/affirmations.js';

describe('starting phrases', () => {
  it('have one key each, and rules the app accepts', () => {
    const keys = DEFAULT_AFFIRMATIONS.map((a) => a.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const a of DEFAULT_AFFIRMATIONS) {
      expect(a.key.startsWith(`${a.bucket}.`)).toBe(true);
      expect(a.text.length).toBeLessThanOrEqual(300);
      expect(
        affirmationConditionsSchema.safeParse(a.conditions ?? {}).success,
      ).toBe(true);
    }
  });

  it('give every spot something to say', () => {
    for (const { buckets } of Object.values(PLACEMENTS)) {
      expect(DEFAULT_AFFIRMATIONS.some((a) => buckets.includes(a.bucket))).toBe(
        true,
      );
    }
  });
});
