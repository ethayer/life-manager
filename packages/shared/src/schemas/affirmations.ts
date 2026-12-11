import { z } from 'zod';
import { DAY_STATES, SEASONS, TIMES_OF_DAY } from '../vocabulary.js';

/** Today's kind line, or null if every affirmation is turned off. */
export const dailyAffirmationSchema = z.object({ text: z.string().nullable() });
export type DailyAffirmation = z.infer<typeof dailyAffirmationSchema>;

/**
 * When a phrase may show. Any chosen value within a signal matches (Morning
 * or Evening); every signal that is set must match (Evening and Weekend).
 * A signal left out means any.
 */
export const affirmationConditionsSchema = z.object({
  timesOfDay: z.array(z.enum(TIMES_OF_DAY)).max(4).optional(),
  /** 0 = Sunday … 6 = Saturday. */
  days: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  dayStates: z.array(z.enum(DAY_STATES)).max(8).optional(),
  seasons: z.array(z.enum(SEASONS)).max(4).optional(),
  categoryIds: z.array(z.uuid()).max(50).optional(),
  /** true: only with something overdue; false: only with nothing overdue. */
  overdue: z.boolean().optional(),
  /** true: only after moving things to Tomorrow or On Hold today. */
  movedOn: z.boolean().optional(),
  /** true: only on a run of days with something done. */
  showingUp: z.boolean().optional(),
});
export type AffirmationConditions = z.infer<typeof affirmationConditionsSchema>;
