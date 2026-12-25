import {
  type Permission,
  permissionsFor,
  type SessionUser,
  sessionUserSchema,
} from '@sage/shared';
import type { Household } from '../households/household.entity.js';
import type { User } from '../users/user.entity.js';

/** The signed-in person attached to each request. */
export interface AuthUser extends SessionUser {
  permissions: Permission[];
  sessionId: string;
  /** The admin looking, while they view the app as this person. */
  viewedBy?: { id: string; displayName: string; until: string } | null;
}

export function toAuthUser(
  user: User,
  household: Household,
  sessionId: string,
  viewedBy: AuthUser['viewedBy'] = null,
): AuthUser {
  return {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    householdId: user.householdId,
    householdName: household.name,
    serverRole: user.serverRole,
    householdRole: user.householdRole,
    kind: user.kind,
    timezone: user.timezone,
    theme: user.theme,
    checkboxRoundness: user.checkboxRoundness,
    checkStyle: user.checkStyle,
    closedCategoryIds: user.closedCategoryIds ?? [],
    iconWeight: user.iconWeight ?? 'duotone',
    todayGrouping: user.todayGrouping ?? 'day',
    todayNoteClosed: user.todayNoteClosed ?? false,
    affirmationLevel: user.affirmationLevel ?? 'few',
    permissions: permissionsFor(user),
    sessionId,
    viewedBy,
  };
}

/** What the app receives: the session user without internal ids. */
export function publicSessionUser(user: AuthUser): SessionUser {
  return sessionUserSchema.strip().parse(user);
}
