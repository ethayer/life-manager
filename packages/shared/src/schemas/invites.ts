import { z } from 'zod';
import { HOUSEHOLD_ROLES, HouseholdRole, SERVER_ROLES } from '../roles.js';
import { USER_KINDS } from '../vocabulary.js';
import {
  displayNameSchema,
  emailSchema,
  passwordSchema,
  timezoneSchema,
} from './auth.js';

/** Join an existing household, or start a new one (admins only). */
export const InviteKind = {
  Member: 'member',
  Household: 'household',
} as const;
export type InviteKind = (typeof InviteKind)[keyof typeof InviteKind];
export const INVITE_KINDS = Object.values(InviteKind);

/** How long an invitation link works. */
export const INVITE_DAYS = 7;

const optionalText = <T extends z.ZodType<string>>(schema: T) =>
  z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    schema.optional(),
  );

export const createInviteSchema = z.object({
  kind: z.enum(INVITE_KINDS).default(InviteKind.Member),
  /** For member invites: the role they'll have in the household. */
  householdRole: z.enum(HOUSEHOLD_ROLES).default(HouseholdRole.Member),
  /** Optional, to remember who it's for and pre-fill the Join screen. */
  displayName: optionalText(displayNameSchema),
  email: optionalText(emailSchema),
  /** Also email the link, when there's an address and email is set up. */
  sendEmail: z.boolean().default(false),
});
export type CreateInvite = z.input<typeof createInviteSchema>;

export const inviteViewSchema = z.object({
  id: z.uuid(),
  kind: z.enum(INVITE_KINDS),
  householdRole: z.enum(HOUSEHOLD_ROLES),
  displayName: z.string().nullable(),
  email: z.string().nullable(),
  createdByName: z.string(),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
});
export type InviteView = z.infer<typeof inviteViewSchema>;

/** Returned once, when the invite is made. The token is never shown again. */
export const createdInviteSchema = inviteViewSchema.extend({
  token: z.string(),
  /** The link was emailed to `email`. */
  emailed: z.boolean(),
});
export type CreatedInvite = z.infer<typeof createdInviteSchema>;

/** What the Join screen shows before someone accepts. */
export const invitePreviewSchema = z.object({
  kind: z.enum(INVITE_KINDS),
  /** Empty for a new-household invite. */
  householdName: z.string().nullable(),
  householdRole: z.enum(HOUSEHOLD_ROLES),
  invitedByName: z.string(),
  displayName: z.string().nullable(),
  email: z.string().nullable(),
});
export type InvitePreview = z.infer<typeof invitePreviewSchema>;

export const acceptInviteSchema = z.object({
  displayName: displayNameSchema,
  email: emailSchema,
  password: passwordSchema,
  /** New-household invites only. */
  householdName: optionalText(z.string().trim().min(1).max(120)),
  timezone: timezoneSchema.default('UTC'),
});
export type AcceptInvite = z.input<typeof acceptInviteSchema>;

export const householdMemberSchema = z.object({
  id: z.uuid(),
  displayName: z.string(),
  email: z.string().nullable(),
  householdRole: z.enum(HOUSEHOLD_ROLES),
  serverRole: z.enum(SERVER_ROLES).nullable(),
  kind: z.enum(USER_KINDS),
  /** Has an authenticator app set up. */
  totpEnabled: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type HouseholdMember = z.infer<typeof householdMemberSchema>;
