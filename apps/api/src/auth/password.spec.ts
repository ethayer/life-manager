import { hashPassword, verifyPassword } from './password.js';

describe('password', () => {
  it('verifies the right password and rejects others', async () => {
    const stored = await hashPassword('a calm morning');
    expect(stored).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(await verifyPassword('a calm morning', stored)).toBe(true);
    expect(await verifyPassword('a calm evening', stored)).toBe(false);
  });

  it('rejects when there is no password at all', async () => {
    expect(await verifyPassword('anything', null)).toBe(false);
  });
});
