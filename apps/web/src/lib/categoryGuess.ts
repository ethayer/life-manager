import { buildCategoryGuesser, type CategoryGuesser } from '@sage/shared';
import { useMemo } from 'react';
import { useCategories, useTasks } from './useTaskData';

/** The category a new task went into last, on this device. */
export const LAST_CATEGORY = 'sage.lastCategory';

/**
 * Guesses a new task's category from its title, learning from your own
 * tasks and each category's name and description. No model and no
 * server: it rebuilds when tasks or categories change, here in the app.
 */
export function useCategoryGuesser(): CategoryGuesser {
  const categories = useCategories();
  const tasks = useTasks();
  return useMemo(
    () => buildCategoryGuesser(categories ?? [], tasks ?? []),
    [categories, tasks],
  );
}

/** The last category used, while it still exists, or the first one. */
export function defaultCategoryId(
  categories: Array<{ id: string }>,
): string | undefined {
  const last = localStorage.getItem(LAST_CATEGORY);
  return categories.some((c) => c.id === last) ? last! : categories[0]?.id;
}
