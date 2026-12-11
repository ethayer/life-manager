import { DEFAULT_AFFIRMATIONS, DEFAULT_CATEGORIES } from '@sage/shared';
import type { EntityManager } from 'typeorm';
import { Affirmation } from '../affirmations/affirmation.entity.js';
import { Category } from '../categories/category.entity.js';
import type { User } from './user.entity.js';

/**
 * Copies the starting categories to a new person, owned by them, so each
 * one can be renamed or deleted. A new household also gets the starting
 * phrases, shared by everyone in it and looked after by its Managers.
 */
export async function seedUserDefaults(manager: EntityManager, user: User) {
  const owned = { householdId: user.householdId, ownerUserId: user.id };
  await manager
    .getRepository(Category)
    .insert(
      DEFAULT_CATEGORIES.map((c, i) => ({ ...owned, ...c, sortOrder: i })),
    );
  const phrases = manager.getRepository(Affirmation);
  if (
    await phrases.exists({
      where: { householdId: user.householdId },
      withDeleted: true,
    })
  )
    return;
  await phrases.insert(
    DEFAULT_AFFIRMATIONS.map((a) => ({
      householdId: user.householdId,
      ownerUserId: null,
      bucket: a.bucket,
      text: a.text,
      conditions: a.conditions ?? {},
      icon: a.icon ?? null,
      defaultKey: a.key,
    })),
  );
}
