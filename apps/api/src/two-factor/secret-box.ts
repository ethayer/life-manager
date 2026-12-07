import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { config } from '../config.js';

/**
 * Encrypts small secrets (authenticator keys) before they reach the database,
 * so a copy of the database alone can't make codes. The key comes from
 * SECRET_KEY, or a key file made once next to the database.
 */
let cached: Buffer | null = null;

export function secretKeyFile() {
  return resolve(dirname(config.databasePath), 'secret.key');
}

function key(): Buffer {
  if (cached) return cached;
  let material = config.secretKey;
  if (!material && config.databasePath === ':memory:') {
    // Tests: nothing outlives the process, so neither does the key.
    material = randomBytes(32).toString('base64url');
  }
  if (!material) {
    const file = secretKeyFile();
    if (!existsSync(file)) {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, randomBytes(32).toString('base64url'), {
        mode: 0o600,
        flag: 'wx',
      });
    }
    material = readFileSync(file, 'utf8').trim();
  }
  cached = createHash('sha256').update(material).digest();
  return cached;
}

export function seal(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return ['v1', iv, cipher.getAuthTag(), body]
    .map((p) => (typeof p === 'string' ? p : p.toString('base64url')))
    .join('.');
}

export function open(sealed: string): string {
  const [version, iv, tag, body] = sealed.split('.');
  if (version !== 'v1' || !iv || !tag || !body) {
    throw new Error('Unknown secret format');
  }
  const decipher = createDecipheriv(
    'aes-256-gcm',
    key(),
    Buffer.from(iv, 'base64url'),
  );
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(body, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}
