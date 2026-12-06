import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

// scrypt from Node, with the same encoding as Photo Lab:
// scrypt$N$r$p$salt$hash, so parameters can be raised later.
const N = 16_384;
const R = 8;
const P = 1;
const KEY_LENGTH = 32;

function derive(
  password: string,
  salt: Buffer,
  n: number,
  r: number,
  p: number,
) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      KEY_LENGTH,
      { N: n, r, p, maxmem: 64 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P);
  return [
    'scrypt',
    N,
    R,
    P,
    salt.toString('base64url'),
    key.toString('base64url'),
  ].join('$');
}

/** Always does the same work, so a missing account takes as long as a wrong password. */
export async function verifyPassword(
  password: string,
  stored: string | null,
): Promise<boolean> {
  const parts = stored?.split('$') ?? [];
  const valid = parts.length === 6 && parts[0] === 'scrypt';
  const [n, r, p] = valid ? parts.slice(1, 4).map(Number) : [N, R, P];
  const salt = valid ? Buffer.from(parts[4], 'base64url') : Buffer.alloc(16);
  const expected = valid
    ? Buffer.from(parts[5], 'base64url')
    : Buffer.alloc(KEY_LENGTH);
  const key = await derive(password, salt, n, r, p);
  return (
    valid && key.length === expected.length && timingSafeEqual(key, expected)
  );
}
