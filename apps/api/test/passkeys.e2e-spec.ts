import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { SoftAuthenticator } from './soft-authenticator.js';

process.env.DATABASE_PATH = ':memory:';
process.env.SETUP_CODE = 'ABCD-2345';
process.env.SMTP_HOST = 'smtp.example.com';
process.env.PUBLIC_URL = 'https://sage.example.com/';
const { AppModule } = await import('../src/app.module.js');
const { configureApp } = await import('../src/app.setup.js');
const { MAIL_TRANSPORT } = await import('../src/mail/mail.service.js');

interface Sent {
  to: string;
  subject: string;
  text: string;
}
type Cookie = string[];

describe('Passkeys (e2e)', () => {
  let app: INestApplication<App>;
  let sent: Sent[];
  let admin: Cookie;
  const http = () => request(app.getHttpServer());
  const lastCode = () => /\b(\d{6})\b/.exec(sent.at(-1)!.text)![1];
  const phone = () =>
    new SoftAuthenticator('https://sage.example.com', 'sage.example.com');

  beforeEach(async () => {
    sent = [];
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MAIL_TRANSPORT)
      .useValue({ sendMail: async (m: Sent) => void sent.push(m) })
      .compile();
    app = configureApp(moduleRef.createNestApplication());
    await app.init();
    const res = await http()
      .post('/api/setup')
      .send({
        code: 'ABCD-2345',
        displayName: 'Erik',
        email: 'erik@example.com',
        password: 'a calm morning',
      })
      .expect(201);
    admin = res.headers['set-cookie'] as unknown as Cookie;
  });

  afterEach(async () => {
    await app.close();
  });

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

  async function addPasskey(cookie: Cookie, device: SoftAuthenticator) {
    const opts = await http()
      .post('/api/auth/passkeys/options')
      .set('Cookie', cookie)
      .expect(201);
    expect(opts.body.options.rp).toEqual({
      name: 'Sage',
      id: 'sage.example.com',
    });
    const res = await http()
      .post('/api/auth/passkeys')
      .set('Cookie', cookie)
      .set('User-Agent', 'Mozilla/5.0 (Macintosh) Safari/605.1.15')
      .send({
        token: opts.body.token,
        credential: device.create(opts.body.options),
      })
      .expect(201);
    return res.body as { id: string; label: string };
  }

  it('adds a passkey after confirming it’s you, then signs in with it alone', async () => {
    await http()
      .post('/api/auth/passkeys/options')
      .set('Cookie', admin)
      .expect(403);
    await stepUpByEmail(admin);
    const device = phone();
    const added = await addPasskey(admin, device);
    expect(added.label).toBeTruthy();

    const list = await http()
      .get('/api/auth/passkeys')
      .set('Cookie', admin)
      .expect(200);
    expect(list.body).toHaveLength(1);

    const opts = await http().post('/api/auth/passkey/options').expect(200);
    const res = await http()
      .post('/api/auth/passkey/verify')
      .send({
        token: opts.body.token,
        credential: device.get(opts.body.options),
      })
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'signedIn',
      user: { displayName: 'Erik' },
    });
    expect(res.headers['set-cookie']).toBeDefined();
    // The challenge works once.
    await http()
      .post('/api/auth/passkey/verify')
      .send({
        token: opts.body.token,
        credential: device.get(opts.body.options),
      })
      .expect(410);
  });

  it('refuses a passkey Sage doesn’t know', async () => {
    const opts = await http().post('/api/auth/passkey/options').expect(200);
    await http()
      .post('/api/auth/passkey/verify')
      .send({
        token: opts.body.token,
        credential: phone().get(opts.body.options),
      })
      .expect(401);
  });

  it('offers the passkey as a second step after a password', async () => {
    await stepUpByEmail(admin);
    const device = phone();
    await addPasskey(admin, device);
    const first = await http()
      .post('/api/auth/sign-in')
      .send({ email: 'erik@example.com', password: 'a calm morning' })
      .expect(200);
    expect(first.body.methods).toEqual(['passkey', 'email']);
    const opts = await http()
      .post('/api/auth/challenge/passkey-options')
      .send({ token: first.body.token })
      .expect(200);
    // Someone else's passkey doesn't count.
    await http()
      .post('/api/auth/challenge/passkey')
      .send({
        token: first.body.token,
        credential: phone().get(opts.body.options),
      })
      .expect(401);
    await http()
      .post('/api/auth/challenge/passkey')
      .send({
        token: first.body.token,
        credential: device.get(opts.body.options),
      })
      .expect(200);
  });

  it('confirms it’s you with a passkey, renames and removes it', async () => {
    await stepUpByEmail(admin);
    const device = phone();
    const { id } = await addPasskey(admin, device);
    await http()
      .patch(`/api/auth/passkeys/${id}`)
      .set('Cookie', admin)
      .send({ label: 'Erik’s iPhone' })
      .expect(204);

    // A new sign-in, so the confirmation isn't fresh.
    const opts = await http().post('/api/auth/passkey/options').expect(200);
    const signIn = await http()
      .post('/api/auth/passkey/verify')
      .send({
        token: opts.body.token,
        credential: device.get(opts.body.options),
      })
      .expect(200);
    const cookie = signIn.headers['set-cookie'] as unknown as Cookie;
    const status = await http()
      .get('/api/auth/two-factor')
      .set('Cookie', cookie);
    expect(status.body.stepUpMethods[0]).toBe('passkey');
    expect(status.body.passkeys).toBe(1);

    // Confirming with the passkey itself.
    const stepOpts = await http()
      .post('/api/auth/step-up/passkey-options')
      .set('Cookie', cookie)
      .expect(201);
    await http()
      .post('/api/auth/step-up/passkey')
      .set('Cookie', cookie)
      .send({ credential: device.get(stepOpts.body.options) })
      .expect(204);
    const list = await http().get('/api/auth/passkeys').set('Cookie', cookie);
    expect(list.body[0].label).toBe('Erik’s iPhone');
    await http()
      .delete(`/api/auth/passkeys/${id}`)
      .set('Cookie', cookie)
      .expect(204);
    expect(
      (await http().get('/api/auth/passkeys').set('Cookie', cookie)).body,
    ).toEqual([]);
  });
});
