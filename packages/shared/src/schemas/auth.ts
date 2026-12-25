import { z } from 'zod';
import { HOUSEHOLD_ROLES, SERVER_ROLES } from '../roles.js';
import {
  AFFIRMATION_LEVELS,
  CHECK_STYLES,
  CHECKBOX_ROUNDNESS_MAX,
  ICON_WEIGHTS,
  THEME_NAMES,
  TODAY_GROUPINGS,
  USER_KINDS,
} from '../vocabulary.js';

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
  checkboxRoundness: z.number(),
  checkStyle: z.enum(CHECK_STYLES),
  /** Categories closed on the Categories list; the rest are open. */
  closedCategoryIds: z.array(z.string()),
  /** The weight category icons are drawn in. */
  iconWeight: z.enum(ICON_WEIGHTS),
  /** How the Today list is grouped, as last picked. */
  todayGrouping: z.enum(TODAY_GROUPINGS),
  /** The Keep in Mind note on Today is folded to its quiet line. */
  todayNoteClosed: z.boolean(),
  /** How many places kind words show up: many, a few, or off. */
  affirmationLevel: z.enum(AFFIRMATION_LEVELS),
  permissions: z.array(z.string()),
  /**
   * Set while an admin is viewing the app as this person: who is looking.
   * Everything is read-only until they exit.
   */
  viewedBy: z
    .object({ id: z.uuid(), displayName: z.string(), until: z.string() })
    .nullable()
    .optional(),
});
export type SessionUser = z.infer<typeof sessionUserSchema>;

/** Personal choices that follow someone to every device. Send only what changes. */
export const preferencesUpdateSchema = z
  .object({
    checkboxRoundness: z.int().min(0).max(CHECKBOX_ROUNDNESS_MAX),
    checkStyle: z.enum(CHECK_STYLES),
    closedCategoryIds: z.array(z.uuid()).max(1000),
    iconWeight: z.enum(ICON_WEIGHTS),
    todayGrouping: z.enum(TODAY_GROUPINGS),
    todayNoteClosed: z.boolean(),
    affirmationLevel: z.enum(AFFIRMATION_LEVELS),
  })
  .partial();
export type PreferencesUpdate = z.input<typeof preferencesUpdateSchema>;

/** What the app needs to know about the server before sign-in. */
export const appConfigSchema = z.object({
  /** SMTP and PUBLIC_URL are set, so email links work. */
  emailEnabled: z.boolean(),
});
export type AppConfig = z.infer<typeof appConfigSchema>;

/** Ask for a sign-in link or a password reset. The reply never says if the account exists. */
export const emailRequestSchema = z.object({ email: emailSchema });
export type EmailRequest = z.input<typeof emailRequestSchema>;

export const emailLinkSignInSchema = z.object({
  token: z.string().min(1).max(200),
});
export type EmailLinkSignIn = z.input<typeof emailLinkSignInSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(200),
  password: passwordSchema,
});
export type ResetPassword = z.input<typeof resetPasswordSchema>;

/**
 * Second sign-in step. Everyone signs in with two different things:
 * a password, their email, an authenticator app, or a recovery code.
 */
export const SecondFactor = {
  /** 6-digit code from an authenticator app. */
  Totp: 'totp',
  /** 6-digit code sent by email. */
  Email: 'email',
  /** One of the saved one-time recovery codes. */
  Recovery: 'recovery',
  /** The password, after signing in by email link. */
  Password: 'password',
  /** No second factor yet: set up an authenticator app now. */
  TotpSetup: 'totpSetup',
  /** A passkey on this device or a phone. */
  Passkey: 'passkey',
} as const;
export type SecondFactor = (typeof SecondFactor)[keyof typeof SecondFactor];
export const SECOND_FACTORS = Object.values(SecondFactor);

export const signInChallengeSchema = z.object({
  status: z.literal('challenge'),
  /** Kept in memory by the app for the second step; never stored. */
  token: z.string(),
  /** In order of preference; the first is shown first. */
  methods: z.array(z.enum(SECOND_FACTORS)),
  /** Masked, such as e••••@thayer.io, when email codes are offered. */
  emailHint: z.string().nullable(),
  expiresAt: z.iso.datetime(),
});
export type SignInChallenge = z.infer<typeof signInChallengeSchema>;

export const signInResultSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('signedIn'),
    user: sessionUserSchema,
    /** Only right after an authenticator is set up: shown once. */
    recoveryCodes: z.array(z.string()).optional(),
  }),
  signInChallengeSchema,
]);
export type SignInResult = z.infer<typeof signInResultSchema>;

export const challengeTokenSchema = z.object({
  token: z.string().min(1).max(200),
});
export type ChallengeToken = z.input<typeof challengeTokenSchema>;

export const challengeVerifySchema = z.object({
  token: z.string().min(1).max(200),
  method: z.enum(SECOND_FACTORS),
  code: z.string().trim().min(1).max(200),
});
export type ChallengeVerify = z.input<typeof challengeVerifySchema>;

/** A new authenticator secret, for the QR code or typing in by hand. */
export const totpSetupSchema = z.object({
  secret: z.string(),
  uri: z.string(),
});
export type TotpSetup = z.infer<typeof totpSetupSchema>;

export const codeSchema = z.object({ code: z.string().trim().min(1).max(200) });
export type CodeInput = z.input<typeof codeSchema>;

export const recoveryCodesSchema = z.object({ codes: z.array(z.string()) });
export type RecoveryCodes = z.infer<typeof recoveryCodesSchema>;

export const twoFactorStatusSchema = z.object({
  totpEnabled: z.boolean(),
  /** Email codes work: the server can send email and you have an address. */
  emailAvailable: z.boolean(),
  recoveryCodesLeft: z.number().int(),
  passkeys: z.number().int(),
  /** Ways to confirm it's you before a sensitive change. */
  stepUpMethods: z.array(z.enum(SECOND_FACTORS)),
  /** Confirmed recently enough for sensitive changes. */
  stepUpFresh: z.boolean(),
});
export type TwoFactorStatus = z.infer<typeof twoFactorStatusSchema>;

export const stepUpRequestSchema = z.object({
  method: z.enum(SECOND_FACTORS),
  code: z.string().trim().min(1).max(200),
});
export type StepUpRequest = z.input<typeof stepUpRequestSchema>;

/** Error code the API sends when a change needs a fresh confirmation. */
export const STEP_UP_REQUIRED = 'step_up_required';

/** A browser WebAuthn response, passed through to the server as JSON. */
export const webauthnCredentialSchema = z.looseObject({
  id: z.string().min(1).max(1024),
  type: z.literal('public-key'),
});

/** Options for navigator.credentials, and a token to send back with the answer. */
export const passkeyOptionsSchema = z.object({
  token: z.string(),
  options: z.record(z.string(), z.unknown()),
});
export type PasskeyOptions = z.infer<typeof passkeyOptionsSchema>;

export const passkeyAnswerSchema = z.object({
  token: z.string().min(1).max(200),
  credential: webauthnCredentialSchema,
});
export type PasskeyAnswer = z.input<typeof passkeyAnswerSchema>;

export const addPasskeySchema = z.object({
  token: z.string().min(1).max(200),
  credential: webauthnCredentialSchema,
  label: z.string().trim().max(120).optional(),
});
export type AddPasskey = z.input<typeof addPasskeySchema>;

export const renamePasskeySchema = z.object({
  label: z.string().trim().min(1).max(120),
});
export type RenamePasskey = z.input<typeof renamePasskeySchema>;

export const passkeyViewSchema = z.object({
  id: z.uuid(),
  label: z.string(),
  createdAt: z.iso.datetime(),
  lastUsedAt: z.iso.datetime().nullable(),
  /** Synced through a password manager or iCloud, not tied to one device. */
  synced: z.boolean(),
});
export type PasskeyView = z.infer<typeof passkeyViewSchema>;

export const stepUpPasskeySchema = z.object({
  credential: webauthnCredentialSchema,
});
export type StepUpPasskey = z.input<typeof stepUpPasskeySchema>;

export const webauthnOptionsSchema = z.object({
  options: z.record(z.string(), z.unknown()),
});
export type WebauthnOptions = z.infer<typeof webauthnOptionsSchema>;
