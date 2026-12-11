/**
 * Roles and permissions. One list in the app (Admin, Manager, Member) from
 * two layers: a server role on the user, and a role inside their household.
 * An admin is usually also the manager of their own household.
 */

/** Server-wide. Empty for everyone but the people who run the server. */
export const ServerRole = {
  Admin: 'admin',
} as const;
export type ServerRole = (typeof ServerRole)[keyof typeof ServerRole];
export const SERVER_ROLES = Object.values(ServerRole);

/** Inside one household. A child is always a member. */
export const HouseholdRole = {
  Manager: 'manager',
  Member: 'member',
} as const;
export type HouseholdRole = (typeof HouseholdRole)[keyof typeof HouseholdRole];
export const HOUSEHOLD_ROLES = Object.values(HouseholdRole);

export const Permission = {
  /** SMTP, sign-up rules, storage: everything about the server itself. */
  ServerSettings: 'server.settings',
  /** List households and invite new ones (sign-up is invite only). */
  ServerHouseholds: 'server.households',
  /** Read any household's data, for support and product work. */
  HouseholdsViewAny: 'households.viewAny',
  /** Household name, shared categories, tags and affirmations, defaults. */
  HouseholdSettings: 'household.settings',
  /** Invite, remove and change the role of people in the household. */
  HouseholdMembers: 'household.members',
  /** Your own tasks, goals, categories, tags and personal settings. */
  OwnWork: 'own.work',
} as const;
export type Permission = (typeof Permission)[keyof typeof Permission];

const serverRolePermissions: Record<ServerRole, Permission[]> = {
  admin: [
    Permission.ServerSettings,
    Permission.ServerHouseholds,
    Permission.HouseholdsViewAny,
  ],
};

const householdRolePermissions: Record<HouseholdRole, Permission[]> = {
  manager: [
    Permission.HouseholdSettings,
    Permission.HouseholdMembers,
    Permission.OwnWork,
  ],
  member: [Permission.OwnWork],
};

export interface RoleHolder {
  serverRole: ServerRole | null;
  householdRole: HouseholdRole;
}

export function permissionsFor(user: RoleHolder): Permission[] {
  const granted = new Set<Permission>(
    householdRolePermissions[user.householdRole],
  );
  if (user.serverRole) {
    for (const p of serverRolePermissions[user.serverRole]) granted.add(p);
  }
  return [...granted];
}

export function can(user: RoleHolder, permission: Permission): boolean {
  return permissionsFor(user).includes(permission);
}

/** The single role shown in the app. */
export function displayRole(user: RoleHolder): 'Admin' | 'Manager' | 'Member' {
  if (user.serverRole === ServerRole.Admin) return 'Admin';
  return user.householdRole === HouseholdRole.Manager ? 'Manager' : 'Member';
}

export interface Person extends RoleHolder {
  id: string;
  householdId: string;
}

/**
 * Who may reset someone's two-factor (for a lost phone): admins for anyone,
 * managers for people in their own household who aren't admins. Never
 * yourself, so a stolen session can't quietly remove your own second step.
 */
export function canResetTwoFactor(actor: Person, target: Person): boolean {
  if (actor.id === target.id) return false;
  if (actor.serverRole === ServerRole.Admin) return true;
  return (
    actor.householdRole === HouseholdRole.Manager &&
    actor.householdId === target.householdId &&
    target.serverRole !== ServerRole.Admin
  );
}

/** How long viewing the app as someone lasts before it ends on its own. */
export const VIEW_AS_MINUTES = 60;

/** Sent with a 403 when something is tried while viewing as someone. */
export const VIEWING_READ_ONLY = 'viewing_read_only';

/**
 * Who may view the app as someone else, read-only: admins, for anyone who
 * isn't an admin. Never yourself.
 */
export function canViewAs(actor: Person, target: Person): boolean {
  if (actor.id === target.id) return false;
  return (
    actor.serverRole === ServerRole.Admin &&
    target.serverRole !== ServerRole.Admin
  );
}

/**
 * Who may write the household's kind phrases: Managers and Admins. Everyone
 * chooses for themselves how many places they show up.
 */
export function canEditPhrases(user: RoleHolder): boolean {
  return (
    user.serverRole === ServerRole.Admin ||
    can(user, Permission.HouseholdSettings)
  );
}
