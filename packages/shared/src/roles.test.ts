import { describe, expect, it } from 'vitest';
import { can, displayRole, permissionsFor } from './roles.js';

describe('roles', () => {
  it('gives a member only their own work', () => {
    const member = { serverRole: null, householdRole: 'member' } as const;
    expect(permissionsFor(member)).toEqual(['own.work']);
    expect(displayRole(member)).toBe('Member');
  });

  it('lets a manager run the household but not the server', () => {
    const manager = { serverRole: null, householdRole: 'manager' } as const;
    expect(can(manager, 'household.members')).toBe(true);
    expect(can(manager, 'server.settings')).toBe(false);
    expect(displayRole(manager)).toBe('Manager');
  });

  it('adds server powers to an admin on top of their household role', () => {
    const adminMember = {
      serverRole: 'admin',
      householdRole: 'member',
    } as const;
    expect(can(adminMember, 'server.settings')).toBe(true);
    expect(can(adminMember, 'households.viewAny')).toBe(true);
    // Admin of the server, but only a member of this household.
    expect(can(adminMember, 'household.settings')).toBe(false);
    expect(displayRole(adminMember)).toBe('Admin');
  });
});
