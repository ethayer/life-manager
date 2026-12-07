import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';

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

describe('Email (e2e)', () => {
  let app: INestApplication<App>;
  let sent: Sent[];
  let admin: string[];
  const http = () => request(app.getHttpServer());

  /** The token after the link's `#`, or in an invite path. */
  const tokenIn = (mail: Sent, path: string) =>
    new RegExp(`https://sage\\.example\\.com${path}([A-Za-z0-9_-]+)`).exec(
      mail.text,
    )?.[1] ?? '';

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
    admin = res.headers['set-cookie'] as unknown as string[];
  });

  afterEach(async () => {
    await app.close();
  });

  it('tells the app email is on', async () => {
    expect((await http().get('/api/config')).body).toEqual({
      emailEnabled: true,
    });
  });

  it('signs in with an emailed link, once', async () => {
    await http()
      .post('/api/auth/email-link')
      .send({ email: 'ERIK@example.com' })
      .expect(204);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      to: 'erik@example.com',
      subject: 'Your Sage sign-in link',
    });
    const token = tokenIn(sent[0], '/email-sign-in#');

    // The link is one step; the password is the second.
    const res = await http()
      .post('/api/auth/email-link/verify')
      .send({ token })
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'challenge',
      methods: ['password'],
    });
    const done = await http()
      .post('/api/auth/challenge/verify')
      .send({
        token: res.body.token,
        method: 'password',
        code: 'a calm morning',
      })
      .expect(200);
    expect(done.body.user.displayName).toBe('Erik');
    expect(done.headers['set-cookie']).toBeDefined();
    await http()
      .post('/api/auth/email-link/verify')
      .send({ token })
      .expect(410);
  });

  it('never says whether an account exists', async () => {
    await http()
      .post('/api/auth/email-link')
      .send({ email: 'nobody@example.com' })
      .expect(204);
    await http()
      .post('/api/auth/password-reset')
      .send({ email: 'nobody@example.com' })
      .expect(204);
    expect(sent).toHaveLength(0);
  });

  it('resets a password and signs out other sessions', async () => {
    await http()
      .post('/api/auth/password-reset')
      .send({ email: 'erik@example.com' })
      .expect(204);
    const token = tokenIn(sent[0], '/reset-password#');

    await http()
      .post('/api/auth/password-reset/confirm')
      .send({ token, password: 'short' })
      .expect(400);
    // No authenticator, so the reset link (email) and new password sign in.
    const res = await http()
      .post('/api/auth/password-reset/confirm')
      .send({ token, password: 'a brand new morning' })
      .expect(200);
    expect(res.body.status).toBe('signedIn');
    expect(res.headers['set-cookie']).toBeDefined();

    await http().get('/api/auth/me').set('Cookie', admin).expect(401);
    await http()
      .post('/api/auth/sign-in')
      .send({ email: 'erik@example.com', password: 'a calm morning' })
      .expect(401);
    await http()
      .post('/api/auth/sign-in')
      .send({ email: 'erik@example.com', password: 'a brand new morning' })
      .expect(200);
    await http()
      .post('/api/auth/password-reset/confirm')
      .send({ token, password: 'another new morning' })
      .expect(410);
  });

  it('does not accept a sign-in link as a reset link', async () => {
    await http()
      .post('/api/auth/email-link')
      .send({ email: 'erik@example.com' })
      .expect(204);
    const token = tokenIn(sent[0], '/email-sign-in#');
    await http()
      .post('/api/auth/password-reset/confirm')
      .send({ token, password: 'a brand new morning' })
      .expect(410);
  });

  it('emails an invite link when asked', async () => {
    const res = await http()
      .post('/api/invites')
      .set('Cookie', admin)
      .send({ email: 'sam@example.com', sendEmail: true })
      .expect(201);
    expect(res.body.emailed).toBe(true);
    expect(sent[0]).toMatchObject({
      to: 'sam@example.com',
      subject: 'Erik invited you to Sage',
    });
    expect(tokenIn(sent[0], '/invite/')).toBe(res.body.token);
  });

  it('sends admins a test email', async () => {
    await http()
      .post('/api/server/email/test')
      .set('Cookie', admin)
      .expect(204);
    expect(sent[0]).toMatchObject({
      to: 'erik@example.com',
      subject: 'Sage can send email',
    });
  });
});
