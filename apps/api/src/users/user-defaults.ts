import { DEFAULT_AFFIRMATIONS, DEFAULT_CATEGORIES } from '@sage/shared';
import type { EntityManager } from 'typeorm';
import { Affirmation } from '../affirmations/affirmation.entity.js';
import { Category } from '../categories/category.entity.js';
import type { User } from './user.entity.js';

/**
 * Copies the starting categories and affirmations to a new person, owned by
 * them, so each one can be renamed, recolored or deleted.
 */
export async function seedUserDefaults(manager: EntityManager, user: User) {
  const owned = { householdId: user.householdId, ownerUserId: user.id };
  await manager
    .getRepository(Category)
    .insert(
      DEFAULT_CATEGORIES.map((c, i) => ({ ...owned, ...c, sortOrder: i })),
    );
  await manager.getRepository(Affirmation).insert(
    DEFAULT_AFFIRMATIONS.map((a) => ({
      ...owned,
      bucket: a.bucket,
      text: a.text,
      timesOfDay: a.timesOfDay ?? [],
      seasons: a.seasons ?? [],
    })),
  );
}
