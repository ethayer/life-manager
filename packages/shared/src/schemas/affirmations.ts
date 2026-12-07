import { z } from 'zod';

/** Today's kind line, or null if every affirmation is turned off. */
export const dailyAffirmationSchema = z.object({ text: z.string().nullable() });
export type DailyAffirmation = z.infer<typeof dailyAffirmationSchema>;
