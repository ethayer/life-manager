import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { DataSource } from 'typeorm';
import { codeFor } from './sign-in.js';

process.env.DATABASE_PATH = ':memory:';
process.env.SETUP_CODE = 'ABCD-2345';
process.env.SMTP_HOST = 'smtp.example.com';
process.env.PUBLIC_URL = 'https://sage.example.com/';
const { AppModule } = await import('../src/app.module.js');
const { configureApp } = await import('../src/app.setup.js');
const { MAIL_TRANSPORT } = await import('../src/mail/mail.service.js');
const { User } = await import('../src/users/user.entity.js');

interface Sent {
  to: string;
  subject: string;
  text: string;
}
type Cookie = string[];

describe('Two-factor (e2e)', () => {
  let app: INestApplication<App>;
  let db: DataSource;
  let sent: Sent[];
  let admin: Cookie;
  const http = () => request(app.getHttpServer());
  const lastCode = () => /\b(\d{6})\b/.exec(sent.at(-1)!.text)![1];

  beforeEach(async () => {
    sent = [];
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MAIL_TRANSPORT)
      .useValue({ sendMail: async (m: Sent) => void sent.push(m) })
      .compile();
    app = configureApp(moduleRef.createNestApplication());
    await app.init();
    db = moduleRef.get(getDataSourceToken());
    const res = await http()
      .post('/api/setup')
      .send({
        code: 'ABCD-2345',
        displayName: 'Erik',
        householdName: 'Thayer home',
        email: 'erik@example.com',
        password: 'a calm morning',
      })
      .expect(201);
    admin = res.headers['set-cookie'] as unknown as Cookie;
  });

  afterEach(async () => {
    await app.close();
  });

  const signInStart = (email: string, password: string) =>
    http().post('/api/auth/sign-in').send({ email, password }).expect(200);

  /** Password, then a code by email. */
  async function signInByEmailCode(email: string, password: string) {
    const first = await signInStart(email, password);
    await http()
      .post('/api/auth/challenge/email-code')
      .send({ token: first.body.token })
      .expect(204);
    const res = await http()
      .post('/api/auth/challenge/verify')
      .send({ token: first.body.token, method: 'email', code: lastCode() })
      .expect(200);
    return res.headers['set-cookie'] as unknown as Cookie;
  }

  async function stepUpByEmail(cookie: Cookie) {
    await http()
      .post('/api/auth/step-up/email-code')
      .set('Cookie', cookie)
      .expect(204);
    await http()
      .post('/api/auth/step-up')
      .set('Cookie', cookie)
      .send({ method: 'email', code: lastCode() })
      .expect(204);
  }

  async function addTotp(cookie: Cookie) {
    const setup = await http()
      .post('/api/auth/two-factor/totp')
      .set('Cookie', cookie)
      .expect(201);
    const confirm = await http()
      .post('/api/auth/two-factor/totp/confirm')
      .set('Cookie', cookie)
      .send({ code: codeFor(setup.body.secret) })
      .expect(201);
    return {
      secret: setup.body.secret as string,
      codes: confirm.body.codes as string[],
    };
  }

  async function addMember(email: string) {
    const invite = await http()
      .post('/api/invites')
      .set('Cookie', admin)
      .send({ displayName: 'Sam', email })
      .expect(201);
    const res = await http()
      .post(`/api/invites/accept/${invite.body.token}`)
      .send({ displayName: 'Sam', email, password: 'a quiet evening' })
      .expect(201);
    return res.headers['set-cookie'] as unknown as Cookie;
  }

  it('asks for a second step after the password', async () => {
    const first = await signInStart('erik@example.com', 'a calm morning');
    expect(first.body).toMatchObject({
      status: 'challenge',
      methods: ['email'],
      emailHint: 'e••••@example.com',
    });
    expect(first.headers['set-cookie']).toBeUndefined();
    const { token } = first.body;

    await http()
      .post('/api/auth/challenge/verify')
      .send({ token, method: 'totp', code: '123456' })
      .expect(400);
    await http()
      .post('/api/auth/challenge/email-code')
      .send({ token })
      .expect(204);
    expect(sent.at(-1)!.subject).toMatch(/^\d{6} is your Sage code$/);
    const code = lastCode();
    await http()
      .post('/api/auth/challenge/verify')
      .send({
        token,
        method: 'email',
        code: code === '000000' ? '111111' : '000000',
      })
      .expect(401);
    const res = await http()
      .post('/api/auth/challenge/verify')
      .send({ token, method: 'email', code })
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'signedIn',
      user: { displayName: 'Erik' },
    });
    // The challenge is spent.
    await http()
      .post('/api/auth/challenge/verify')
      .send({ token, method: 'email', code })
      .expect(410);
  });

  it('stops a challenge after five wrong codes', async () => {
    const { token } = (await signInStart('erik@example.com', 'a calm morning'))
      .body;
    await http().post('/api/auth/challenge/email-code').send({ token });
    const code = lastCode();
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      await http()
        .post('/api/auth/challenge/verify')
        .send({ token, method: 'email', code: wrong })
        .expect(401);
    }
    await http()
      .post('/api/auth/challenge/verify')
      .send({ token, method: 'email', code })
      .expect(410);
  });

  it('needs a fresh confirmation before adding an authenticator', async () => {
    const res = await http()
      .post('/api/auth/two-factor/totp')
      .set('Cookie', admin)
      .expect(403);
    expect(res.body.code).toBe('step_up_required');
    const status = await http()
      .get('/api/auth/two-factor')
      .set('Cookie', admin)
      .expect(200);
    expect(status.body).toEqual({
      totpEnabled: false,
      emailAvailable: true,
      recoveryCodesLeft: 0,
      passkeys: 0,
      stepUpMethods: ['email'],
      stepUpFresh: false,
    });
    await stepUpByEmail(admin);
    const { secret, codes } = await addTotp(admin);
    expect(codes).toHaveLength(10);

    const first = await signInStart('erik@example.com', 'a calm morning');
    expect(first.body.methods).toEqual(['totp', 'email', 'recovery']);
    // Codes can't be replayed: a used step is refused next time.
    const code = codeFor(secret, 1);
    await http()
      .post('/api/auth/challenge/verify')
      .send({ token: first.body.token, method: 'totp', code })
      .expect(200);
    const again = await signInStart('erik@example.com', 'a calm morning');
    await http()
      .post('/api/auth/challenge/verify')
      .send({ token: again.body.token, method: 'totp', code })
      .expect(401);
    // A recovery code works once.
    await http()
      .post('/api/auth/challenge/verify')
      .send({
        token: again.body.token,
        method: 'recovery',
        code: codes[0].toUpperCase(),
      })
      .expect(200);
    const third = await signInStart('erik@example.com', 'a calm morning');
    await http()
      .post('/api/auth/challenge/verify')
      .send({ token: third.body.token, method: 'recovery', code: codes[0] })
      .expect(401);
  });

  it('keeps the authenticator after a password reset', async () => {
    await stepUpByEmail(admin);
    const { secret } = await addTotp(admin);
    await http()
      .post('/api/auth/password-reset')
      .send({ email: 'erik@example.com' })
      .expect(204);
    const token = /reset-password#([A-Za-z0-9_-]+)/.exec(sent.at(-1)!.text)![1];
    const res = await http()
      .post('/api/auth/password-reset/confirm')
      .send({ token, password: 'a brand new morning' })
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'challenge',
      methods: ['totp', 'recovery'],
    });
    expect(res.headers['set-cookie']).toBeUndefined();
    await http()
      .post('/api/auth/challenge/verify')
      .send({ token: res.body.token, method: 'totp', code: codeFor(secret, 1) })
      .expect(200);
  });

  it('lets a manager reset two-factor after confirming it’s them', async () => {
    const sam = await addMember('sam@example.com');
    await stepUpByEmail(sam);
    await addTotp(sam);
    const samUser = await db
      .getRepository(User)
      .findOneByOrFail({ email: 'sam@example.com' });
    const members = await http()
      .get('/api/household/members')
      .set('Cookie', admin)
      .expect(200);
    expect(
      members.body.find((m: { id: string }) => m.id === samUser.id).totpEnabled,
    ).toBe(true);

    const path = `/api/household/members/${samUser.id}/reset-two-factor`;
    await http().post(path).set('Cookie', admin).expect(403);
    await stepUpByEmail(admin);
    await http().post(path).set('Cookie', admin).expect(204);
    expect(sent.at(-1)!.subject).toBe('Your Sage two-factor was reset');
    const after = await db
      .getRepository(User)
      .findOneByOrFail({ id: samUser.id });
    expect(after.totpSecret).toBeNull();

    // A member can't reset anyone, and no one resets themselves this way.
    const erik = await db
      .getRepository(User)
      .findOneByOrFail({ email: 'erik@example.com' });
    await stepUpByEmail(sam);
    await http()
      .post(`/api/household/members/${erik.id}/reset-two-factor`)
      .set('Cookie', sam)
      .expect(403);
    await http()
      .post(`/api/household/members/${erik.id}/reset-two-factor`)
      .set('Cookie', admin)
      .expect(403);
  });

  it('stores the authenticator key encrypted', async () => {
    await stepUpByEmail(admin);
    const { secret } = await addTotp(admin);
    const erik = await db
      .getRepository(User)
      .findOneByOrFail({ email: 'erik@example.com' });
    expect(erik.totpSecret).toMatch(/^v1\./);
    expect(erik.totpSecret).not.toContain(secret);
  });

  it('signs in by email code for anyone with an address', async () => {
    const cookie = await signInByEmailCode(
      'erik@example.com',
      'a calm morning',
    );
    await http().get('/api/auth/me').set('Cookie', cookie).expect(200);
  });
});
