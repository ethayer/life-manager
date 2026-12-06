import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { DataSource } from 'typeorm';

process.env.DATABASE_PATH = ':memory:';
process.env.SETUP_CODE = 'ABCD-2345';
const { AppModule } = await import('../src/app.module.js');
const { configureApp } = await import('../src/app.setup.js');
const { Invite } = await import('../src/invites/invite.entity.js');
const { Category } = await import('../src/categories/category.entity.js');

type Cookie = string[];

describe('Invites (e2e)', () => {
  let app: INestApplication<App>;
  let db: DataSource;
  let admin: Cookie;

  const http = () => request(app.getHttpServer());
  const cookieOf = (res: request.Response) =>
    res.headers['set-cookie'] as unknown as Cookie;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = configureApp(moduleRef.createNestApplication());
    await app.init();
    db = app.get(getDataSourceToken());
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
    admin = cookieOf(res);
  });

  afterEach(async () => {
    await app.close();
  });

  async function invite(cookie: Cookie, body: object = {}) {
    return (
      await http()
        .post('/api/invites')
        .set('Cookie', cookie)
        .send(body)
        .expect(201)
    ).body as { id: string; token: string };
  }

  async function accept(token: string, email: string, extra: object = {}) {
    return http()
      .post(`/api/invites/accept/${token}`)
      .send({
        displayName: 'Sam',
        email,
        password: 'a quiet evening',
        ...extra,
      });
  }

  it('lets a manager invite someone into their household', async () => {
    const { token } = await invite(admin, { displayName: 'Sam', email: '' });
    expect(token.length).toBeGreaterThan(30);

    const preview = await http()
      .get(`/api/invites/accept/${token}`)
      .expect(200);
    expect(preview.body).toEqual({
      kind: 'member',
      householdName: 'Thayer home',
      householdRole: 'member',
      invitedByName: 'Erik',
      displayName: 'Sam',
      email: null,
    });

    const joined = await accept(token, 'sam@example.com');
    expect(joined.status).toBe(201);
    expect(joined.body).toMatchObject({
      householdName: 'Thayer home',
      householdRole: 'member',
      serverRole: null,
    });
    const sam = cookieOf(joined);

    const members = await http()
      .get('/api/household/members')
      .set('Cookie', sam)
      .expect(200);
    expect(
      members.body.map((m: { displayName: string }) => m.displayName),
    ).toEqual(['Erik', 'Sam']);
    // Sam gets their own copy of the default categories.
    expect(await db.getRepository(Category).count()).toBe(14);
  });

  it('works only once', async () => {
    const { token } = await invite(admin);
    expect((await accept(token, 'sam@example.com')).status).toBe(201);
    expect((await accept(token, 'alex@example.com')).status).toBe(410);
    await http().get(`/api/invites/accept/${token}`).expect(410);
  });

  it('turns away unknown, withdrawn and expired links', async () => {
    await http().get('/api/invites/accept/not-a-real-token').expect(404);

    const withdrawn = await invite(admin);
    await http()
      .delete(`/api/invites/${withdrawn.id}`)
      .set('Cookie', admin)
      .expect(204);
    await http().get(`/api/invites/accept/${withdrawn.token}`).expect(410);

    const old = await invite(admin);
    await db
      .getRepository(Invite)
      .update(old.id, { expiresAt: new Date(Date.now() - 1000) });
    await http().get(`/api/invites/accept/${old.token}`).expect(410);
  });

  it('refuses an email that already has an account', async () => {
    const { token } = await invite(admin);
    const res = await accept(token, 'Erik@example.com');
    expect(res.status).toBe(409);
    expect(res.body.message).toContain('Sign in instead');
  });

  it('lets an admin invite a new household, managed by whoever joins', async () => {
    const { token } = await invite(admin, { kind: 'household' });
    const preview = await http()
      .get(`/api/invites/accept/${token}`)
      .expect(200);
    expect(preview.body).toMatchObject({
      kind: 'household',
      householdName: null,
    });

    const joined = await accept(token, 'alex@example.com', {
      householdName: 'Alex’s flat',
    });
    expect(joined.body).toMatchObject({
      householdName: 'Alex’s flat',
      householdRole: 'manager',
      serverRole: null,
    });
    // Households are isolated: Alex sees only their own.
    const members = await http()
      .get('/api/household/members')
      .set('Cookie', cookieOf(joined))
      .expect(200);
    expect(members.body).toHaveLength(1);
  });

  it('keeps members from inviting, and managers from adding households', async () => {
    const { token } = await invite(admin, { householdRole: 'manager' });
    const manager = cookieOf(
      await accept(token, 'pat@example.com', { displayName: 'Pat' }),
    );
    await http()
      .post('/api/invites')
      .set('Cookie', manager)
      .send({ kind: 'household' })
      .expect(403);

    const { token: memberToken } = await invite(manager);
    const member = cookieOf(await accept(memberToken, 'sam@example.com'));
    await http()
      .post('/api/invites')
      .set('Cookie', member)
      .send({})
      .expect(403);
    const seen = await http()
      .get('/api/invites')
      .set('Cookie', member)
      .expect(200);
    expect(seen.body).toEqual([]);
  });

  it('lists open invites for the household', async () => {
    await invite(admin, { displayName: 'Sam' });
    await invite(admin, { kind: 'household' });
    const list = await http()
      .get('/api/invites')
      .set('Cookie', admin)
      .expect(200);
    expect(list.body).toHaveLength(2);
    expect(list.body[0]).not.toHaveProperty('token');
  });
});
