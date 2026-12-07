import type { App } from 'supertest/types.js';
import request from 'supertest';
import { currentStep, totpCode } from '../src/two-factor/totp.js';

/** A code from an authenticator holding `secret`, `offset` steps ahead. */
export const codeFor = (secret: string, offset = 0) =>
  totpCode(secret, currentStep() + offset);

/**
 * Password sign-in for someone with no second step yet (email off):
 * sets up an authenticator on the way, as the app would.
 */
export async function signInSettingUpTotp(
  server: App,
  email: string,
  password: string,
) {
  const first = await request(server)
    .post('/api/auth/sign-in')
    .send({ email, password })
    .expect(200);
  if (first.body.status !== 'challenge')
    throw new Error('Expected a challenge');
  const { token } = first.body as { token: string };
  const setup = await request(server)
    .post('/api/auth/challenge/totp-setup')
    .send({ token })
    .expect(201);
  const secret = (setup.body as { secret: string }).secret;
  const res = await request(server)
    .post('/api/auth/challenge/verify')
    .send({ token, method: 'totpSetup', code: codeFor(secret) })
    .expect(200);
  return {
    res,
    secret,
    cookie: res.headers['set-cookie'] as unknown as string[],
  };
}
