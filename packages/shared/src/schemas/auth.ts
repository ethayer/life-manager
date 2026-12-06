import { z } from 'zod';
import { HOUSEHOLD_ROLES, SERVER_ROLES } from '../roles.js';
import { THEME_NAMES, USER_KINDS } from '../vocabulary.js';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'That email address doesn’t look quite right.' }));

export const passwordSchema = z
  .string()
  .min(10, { error: 'Use at least 10 characters.' })
  .max(200);

export const displayNameSchema = z.string().trim().min(1).max(120);

export const timezoneSchema = z
  .string()
  .max(64)
  .refine(
    (tz) => {
      try {
        new Intl.DateTimeFormat('en', { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    },
    { error: 'Unknown time zone.' },
  );

export const setupStatusSchema = z.object({
  needsSetup: z.boolean(),
});
export type SetupStatus = z.infer<typeof setupStatusSchema>;

/** First run: creates the first household and its admin. */
export const setupRequestSchema = z.object({
  /** The one-time code from SETUP_CODE or the server log. */
  code: z.string().trim().min(1).max(64),
  displayName: displayNameSchema,
  householdName: z.string().trim().min(1).max(120).optional(),
  email: emailSchema,
  password: passwordSchema,
  timezone: timezoneSchema.default('UTC'),
});
export type SetupRequest = z.input<typeof setupRequestSchema>;

export const signInRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
});
export type SignInRequest = z.input<typeof signInRequestSchema>;

/** The signed-in person, as the app sees them. */
export const sessionUserSchema = z.object({
  id: z.uuid(),
  displayName: z.string(),
  email: z.string().nullable(),
  householdId: z.uuid(),
  householdName: z.string(),
  serverRole: z.enum(SERVER_ROLES).nullable(),
  householdRole: z.enum(HOUSEHOLD_ROLES),
  kind: z.enum(USER_KINDS),
  timezone: z.string(),
  theme: z.enum(THEME_NAMES),
  permissions: z.array(z.string()),
});
export type SessionUser = z.infer<typeof sessionUserSchema>;
