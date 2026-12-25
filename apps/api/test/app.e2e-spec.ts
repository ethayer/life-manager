import { Controller, Get, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { Permission } from '@sage/shared';
import request from 'supertest';
import { signInSettingUpTotp } from './sign-in.js';
import type { App } from 'supertest/types.js';
import type { DataSource } from 'typeorm';

process.env.DATABASE_PATH = ':memory:';
process.env.SETUP_CODE = 'ABCD-2345';
const { AppModule } = await import('../src/app.module.js');
const { configureApp } = await import('../src/app.setup.js');
const { Requires } = await import('../src/auth/decorators.js');
const { hashPassword } = await import('../src/auth/password.js');
const { User } = await import('../src/users/user.entity.js');
const { Category } = await import('../src/categories/category.entity.js');

/** Routes that only exist here, to exercise the permission guard. */
@Controller('probe')
class ProbeController {
  @Get('household')
  @Requires(Permission.HouseholdSettings)
  household() {
    return { ok: true };
  }

  @Get('server')
  @Requires(Permission.ServerSettings)
  server() {
    return { ok: true };
  }
}

const setupBody = {
  code: 'abcd 2345',
  displayName: 'Erik',
  email: 'Erik@Example.com',
  password: 'a calm morning',
  timezone: 'America/Chicago',
};

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let db: DataSource;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ProbeController],
    }).compile();
    app = configureApp(moduleRef.createNestApplication());
    await app.init();
    db = app.get(getDataSourceToken());
  });

  afterEach(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  async function setUp() {
    const res = await http().post('/api/setup').send(setupBody).expect(201);
    return res.headers['set-cookie'] as unknown as string[];
  }

  it('reports health without signing in', async () => {
    const res = await http().get('/api/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'ok' });
  });

  it('keeps everything else behind sign-in', async () => {
    await http().get('/api/auth/me').expect(401);
    await http().get('/api/events').expect(401);
  });

  it('asks for setup on a fresh server and checks the code', async () => {
    expect((await http().get('/api/setup')).body).toEqual({ needsSetup: true });
    await http()
      .post('/api/setup')
      .send({ ...setupBody, code: 'WRONG-CODE' })
      .expect(403);
    const short = await http()
      .post('/api/setup')
      .send({ ...setupBody, password: 'short' })
      .expect(400);
    expect(JSON.stringify(short.body)).toContain('at least 10');
  });

  it('creates the household, admin and defaults, then closes setup', async () => {
    const cookie = await setUp();
    expect(cookie[0]).toMatch(/^sage_session=.+HttpOnly/);

    const me = await http()
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(me.body).toMatchObject({
      displayName: 'Erik',
      email: 'erik@example.com',
      householdName: 'Erik’s home',
      serverRole: 'admin',
      householdRole: 'manager',
      timezone: 'America/Chicago',
    });
    expect(me.body.permissions).toEqual(
      expect.arrayContaining(['server.settings', 'household.members']),
    );
    expect(me.body).not.toHaveProperty('sessionId');
    expect(await db.getRepository(Category).count()).toBe(7);

    expect((await http().get('/api/setup')).body).toEqual({
      needsSetup: false,
    });
    await http().post('/api/setup').send(setupBody).expect(409);
  });

  it('saves checkbox roundness and check style for the person', async () => {
    const cookie = await setUp();
    const before = await http()
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(before.body).toMatchObject({
      checkboxRoundness: 22,
      checkStyle: 'check',
    });

    await http()
      .patch('/api/auth/me')
      .set('Cookie', cookie)
      .send({ checkboxRoundness: 51 })
      .expect(400);
    await http()
      .patch('/api/auth/me')
      .set('Cookie', cookie)
      .send({ checkStyle: 'star' })
      .expect(400);
    const saved = await http()
      .patch('/api/auth/me')
      .set('Cookie', cookie)
      .send({ checkboxRoundness: 50, checkStyle: 'leaf' })
      .expect(200);
    expect(saved.body).toMatchObject({
      checkboxRoundness: 50,
      checkStyle: 'leaf',
    });

    const after = await http()
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(after.body).toMatchObject({
      checkboxRoundness: 50,
      checkStyle: 'leaf',
    });
  });

  it('remembers which categories the person closed', async () => {
    const cookie = await setUp();
    const before = await http()
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(before.body.closedCategoryIds).toEqual([]);

    await http()
      .patch('/api/auth/me')
      .set('Cookie', cookie)
      .send({ closedCategoryIds: ['not-an-id'] })
      .expect(400);
    const id = '0b6f3c1e-8a4d-4c2b-9f1e-2d3c4b5a6f70';
    await http()
      .patch('/api/auth/me')
      .set('Cookie', cookie)
      .send({ closedCategoryIds: [id] })
      .expect(200);
    const after = await http()
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(after.body.closedCategoryIds).toEqual([id]);
  });

  it('saves the icon weight the person picked', async () => {
    const cookie = await setUp();
    const before = await http()
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(before.body.iconWeight).toBe('duotone');
    await http()
      .patch('/api/auth/me')
      .set('Cookie', cookie)
      .send({ iconWeight: 'heavy' })
      .expect(400);
    await http()
      .patch('/api/auth/me')
      .set('Cookie', cookie)
      .send({ iconWeight: 'bold' })
      .expect(200);
    const after = await http()
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(after.body.iconWeight).toBe('bold');
  });

  it('saves how the person groups the Today list', async () => {
    const cookie = await setUp();
    const before = await http()
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(before.body.todayGrouping).toBe('day');
    await http()
      .patch('/api/auth/me')
      .set('Cookie', cookie)
      .send({ todayGrouping: 'routine' })
      .expect(400);
    await http()
      .patch('/api/auth/me')
      .set('Cookie', cookie)
      .send({ todayGrouping: 'category' })
      .expect(200);
    const after = await http()
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(after.body.todayGrouping).toBe('category');
  });

  it('remembers when the note on Today is folded', async () => {
    const cookie = await setUp();
    const me = () =>
      http().get('/api/auth/me').set('Cookie', cookie).expect(200);
    expect((await me()).body.todayNoteClosed).toBe(false);
    for (const todayNoteClosed of [true, false]) {
      await http()
        .patch('/api/auth/me')
        .set('Cookie', cookie)
        .send({ todayNoteClosed })
        .expect(200);
      expect((await me()).body.todayNoteClosed).toBe(todayNoteClosed);
    }
  });

  it('saves how many places kind words show up', async () => {
    const cookie = await setUp();
    const before = await http()
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(before.body.affirmationLevel).toBe('few');
    await http()
      .patch('/api/auth/me')
      .set('Cookie', cookie)
      .send({ affirmationLevel: 'lots' })
      .expect(400);
    await http()
      .patch('/api/auth/me')
      .set('Cookie', cookie)
      .send({ affirmationLevel: 'off' })
      .expect(200);
    const after = await http()
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(after.body.affirmationLevel).toBe('off');
  });

  it('signs in and out with email and password', async () => {
    await setUp();
    await http()
      .post('/api/auth/sign-in')
      .send({ email: 'erik@example.com', password: 'wrong password' })
      .expect(401);
    // Email is off and Erik has no authenticator, so sign-in sets one up.
    const first = await http()
      .post('/api/auth/sign-in')
      .send({ email: 'ERIK@example.com', password: 'a calm morning' })
      .expect(200);
    expect(first.body).toMatchObject({
      status: 'challenge',
      methods: ['totpSetup'],
    });
    expect(first.headers['set-cookie']).toBeUndefined();
    const { res, cookie } = await signInSettingUpTotp(
      app.getHttpServer(),
      'erik@example.com',
      'a calm morning',
    );
    expect(res.body.user.displayName).toBe('Erik');
    expect(res.body.recoveryCodes).toHaveLength(10);

    await http().post('/api/auth/sign-out').set('Cookie', cookie).expect(204);
    await http().get('/api/auth/me').set('Cookie', cookie).expect(401);
  });

  it('checks permissions by role', async () => {
    const adminCookie = await setUp();
    await http()
      .get('/api/probe/server')
      .set('Cookie', adminCookie)
      .expect(200);
    await http()
      .get('/api/probe/household')
      .set('Cookie', adminCookie)
      .expect(200);

    const admin = await db
      .getRepository(User)
      .findOneByOrFail({ email: 'erik@example.com' });
    await db.getRepository(User).save({
      householdId: admin.householdId,
      displayName: 'Sam',
      email: 'sam@example.com',
      passwordHash: await hashPassword('a quiet evening'),
    });
    const { res, cookie: memberCookie } = await signInSettingUpTotp(
      app.getHttpServer(),
      'sam@example.com',
      'a quiet evening',
    );
    expect(res.body.user.householdRole).toBe('member');
    await http()
      .get('/api/probe/household')
      .set('Cookie', memberCookie)
      .expect(403);
    await http()
      .get('/api/probe/server')
      .set('Cookie', memberCookie)
      .expect(403);
  });
});
