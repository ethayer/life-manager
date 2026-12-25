import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DEFAULT_AFFIRMATIONS } from '@sage/shared';
import { DataSource } from 'typeorm';

process.env.DATABASE_PATH = ':memory:';
process.env.SETUP_CODE = 'ABCD-2345';
delete process.env.SMTP_HOST;
const { AppModule } = await import('../src/app.module.js');
const { configureApp } = await import('../src/app.setup.js');

type Cookie = string[];

describe('Sync (e2e)', () => {
  let app: INestApplication<App>;
  let erik: Cookie;
  const http = () => request(app.getHttpServer());

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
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
    erik = res.headers['set-cookie'] as unknown as Cookie;
  });

  afterEach(async () => {
    await app.close();
  });

  const pull = (cookie: Cookie, since = 0) =>
    http().get(`/api/sync?since=${since}`).set('Cookie', cookie).expect(200);
  const push = (cookie: Cookie, ops: object[]) =>
    http().post('/api/sync').set('Cookie', cookie).send({ ops }).expect(200);

  const newTask = (categoryId: string, extra: object = {}) => ({
    id: randomUUID(),
    categoryId,
    title: 'Water the garden',
    notes: null,
    priority: 'medium',
    dueDate: '2026-12-07',
    dueTime: null,
    status: 'open',
    holdUntil: null,
    repeatMode: 'none',
    repeatRule: null,
    repeatEvery: null,
    repeatUnit: null,
    completedAt: null,
    sortOrder: 0,
    deletedAt: null,
    ...extra,
  });
  const op = (entity: string, kind: string, id: string, data?: object) => ({
    opId: randomUUID(),
    entity,
    kind,
    id,
    data,
  });

  it('starts with the default categories and no tasks', async () => {
    const res = await pull(erik);
    expect(res.body.full).toBe(true);
    expect(res.body.categories.map((c: { name: string }) => c.name)).toContain(
      'Home',
    );
    expect(res.body.tasks).toEqual([]);
    expect(res.body.cursor).toBe(0);
  });

  it('hands out kind phrases and takes changes to your own', async () => {
    const first = await pull(erik);
    const phrases = first.body.affirmations as {
      id: string;
      text: string;
      conditions: object;
      defaultKey: string | null;
    }[];
    const evening = phrases.find((p) => p.defaultKey === 'greeting.evening');
    expect(evening?.conditions).toEqual({ timesOfDay: ['evening'] });
    expect(phrases.length).toBeGreaterThan(10);

    const id = randomUUID();
    const pushed = await push(erik, [
      op('affirmation', 'put', id, {
        bucket: 'celebration',
        text: '{days} in a row. Nicely done.',
        conditions: { showingUp: true, timesOfDay: ['evening'] },
        enabled: true,
      }),
      op('affirmation', 'patch', evening!.id, { enabled: false }),
      op('affirmation', 'put', randomUUID(), {
        bucket: 'shouting',
        text: 'Nope',
        conditions: {},
        enabled: true,
      }),
    ]);
    expect(pushed.body.applied).toHaveLength(2);
    expect(pushed.body.rejected).toHaveLength(1);

    const next = await pull(erik, first.body.cursor);
    const byId = new Map(
      (next.body.affirmations as { id: string }[]).map((p) => [p.id, p]),
    );
    expect(byId.get(id)).toMatchObject({
      text: '{days} in a row. Nicely done.',
      conditions: { showingUp: true, timesOfDay: ['evening'] },
    });
    expect(byId.get(evening!.id)).toMatchObject({ enabled: false });

    await push(erik, [op('affirmation', 'delete', id)]);
    const last = await pull(erik, next.body.cursor);
    expect(last.body.affirmations[0]).toMatchObject({ id });
    expect(last.body.affirmations[0].deletedAt).not.toBeNull();
  });

  it('starts with every starting phrase, and tops up ones never had', async () => {
    const first = await pull(erik);
    expect(first.body.affirmations).toHaveLength(DEFAULT_AFFIRMATIONS.length);
    const db = app.get(DataSource);
    await db.query(
      `DELETE FROM "affirmations" WHERE "default_key" = 'welcomeBack.oneDay'`,
    );
    const archived = first.body.affirmations.find(
      (p: { defaultKey: string }) => p.defaultKey === 'rest.winter',
    );
    await push(erik, [op('affirmation', 'delete', archived.id)]);
    const { PhraseDefaultsService } =
      await import('../src/affirmations/phrase-defaults.service.js');
    // The removed one comes back; the archived one stays archived.
    expect(await app.get(PhraseDefaultsService).topUp()).toBe(1);
    expect(await app.get(PhraseDefaultsService).topUp()).toBe(0);
    const after = await pull(erik, first.body.cursor);
    expect(
      after.body.affirmations.some(
        (p: { defaultKey: string }) => p.defaultKey === 'welcomeBack.oneDay',
      ),
    ).toBe(true);
  });

  it('shares one set of phrases that only Managers change', async () => {
    const invite = await http()
      .post('/api/invites')
      .set('Cookie', erik)
      .send({ kind: 'member', householdRole: 'member' })
      .expect(201);
    const joined = await http()
      .post(`/api/invites/accept/${invite.body.token}`)
      .send({
        displayName: 'Sam',
        email: 'sam@example.com',
        password: 'a quiet evening',
      })
      .expect(201);
    const sam = joined.headers['set-cookie'] as unknown as Cookie;
    const mine = (await pull(erik)).body.affirmations as { id: string }[];
    const theirs = (await pull(sam)).body.affirmations as {
      id: string;
      ownerUserId: string | null;
    }[];
    // No copies for Sam: the same household set, shared.
    expect(theirs.map((p) => p.id).sort()).toEqual(
      mine.map((p) => p.id).sort(),
    );
    expect(theirs.every((p) => p.ownerUserId === null)).toBe(true);

    const tried = await push(sam, [
      op('affirmation', 'patch', theirs[0].id, { enabled: false }),
      op('affirmation', 'put', randomUUID(), {
        bucket: 'rest',
        text: 'Mine',
        conditions: {},
        enabled: true,
      }),
      op('affirmation', 'delete', theirs[0].id),
    ]);
    expect(tried.body.rejected).toHaveLength(3);
    // Sam still chooses how often they show.
    await http()
      .patch('/api/auth/me')
      .set('Cookie', sam)
      .send({ affirmationLevel: 'many' })
      .expect(200);
  });

  it('keeps each person’s My day order and hands it back', async () => {
    const { categories, cursor } = (await pull(erik)).body;
    const a = newTask(categories[0].id);
    const b = newTask(categories[0].id, { title: 'Stretch' });
    await push(erik, [op('task', 'put', a.id, a), op('task', 'put', b.id, b)]);
    const date = new Date().toISOString().slice(0, 10);
    const res = await push(erik, [
      op('dayOrder', 'put', randomUUID(), { date, taskIds: [a.id, b.id] }),
      op('dayOrder', 'put', randomUUID(), {
        date,
        taskIds: [b.id, a.id, randomUUID()],
      }),
    ]);
    expect(res.body.rejected).toEqual([]);

    const next = await pull(erik, cursor);
    expect(next.body.dayPlacements).toHaveLength(2);
    const spots = Object.fromEntries(
      next.body.dayPlacements.map((p: { taskId: string; position: number }) => [
        p.taskId,
        p.position,
      ]),
    );
    expect(spots).toEqual({ [b.id]: 0, [a.id]: 1 });
    expect((await pull(erik)).body.dayPlacements).toHaveLength(2);
  });

  it('keeps each person’s note on Today, for them alone', async () => {
    const invite = await http()
      .post('/api/invites')
      .set('Cookie', erik)
      .send({ kind: 'member', householdRole: 'member' })
      .expect(201);
    const joined = await http()
      .post(`/api/invites/accept/${invite.body.token}`)
      .send({
        displayName: 'Robin',
        email: 'robin@example.com',
        password: 'a calm evening',
      })
      .expect(201);
    const robin = joined.headers['set-cookie'] as unknown as Cookie;
    const me = await http().get('/api/auth/me').set('Cookie', erik);
    const id = me.body.id as string;

    expect((await pull(erik)).body.todayNote).toBeNull();
    // Something has to change first: a pull since 0 is always a full one.
    await push(erik, [op('todayNote', 'put', id, { text: 'Hello' })]);
    const first = (await pull(erik)).body;
    const text = 'One thing at a time.\n<b>Breathe</b>';
    const res = await push(erik, [op('todayNote', 'put', id, { text })]);
    expect(res.body.rejected).toEqual([]);
    expect((await pull(erik, first.cursor)).body.todayNote).toBe(text);
    expect((await pull(erik)).body.todayNote).toBe(text);

    // Robin never sees it, and can't write over it.
    expect((await pull(robin, first.cursor)).body).not.toHaveProperty(
      'todayNote',
    );
    expect((await pull(robin)).body.todayNote).toBeNull();
    const tried = await push(robin, [
      op('todayNote', 'put', id, { text: 'Mine now' }),
      op('todayNote', 'delete', id),
    ]);
    expect(tried.body.rejected).toHaveLength(2);
    expect((await pull(erik)).body.todayNote).toBe(text);

    await push(erik, [op('todayNote', 'put', id, { text: ' ' })]);
    expect((await pull(erik)).body.todayNote).toBeNull();
  });

  it('takes changes made on a device and hands them to the next pull', async () => {
    const { categories } = (await pull(erik)).body;
    const task = newTask(categories[0].id);
    const step = randomUUID();
    const res = await push(erik, [
      op('task', 'put', task.id, task),
      op('subTask', 'put', step, {
        taskId: task.id,
        title: 'Check tomato beds',
        done: false,
        sortOrder: 0,
      }),
    ]);
    expect(res.body.rejected).toEqual([]);
    expect(res.body.applied).toHaveLength(2);

    const first = await pull(erik, 0);
    expect(first.body.tasks[0]).toMatchObject({
      id: task.id,
      title: 'Water the garden',
      version: 1,
    });
    expect(first.body.subTasks).toHaveLength(1);
    const cursor = first.body.cursor as number;

    // A patch changes only what it names; a retried op lands the same.
    const patch = op('task', 'patch', task.id, { priority: 'high' });
    await push(erik, [patch]);
    await push(erik, [{ ...patch, opId: randomUUID() }]);
    await push(erik, [op('subTask', 'delete', step)]);

    const next = await pull(erik, cursor);
    expect(next.body.full).toBe(false);
    expect(next.body.tasks[0]).toMatchObject({
      priority: 'high',
      title: 'Water the garden',
    });
    expect(next.body.removed).toEqual([{ entity: 'subTask', id: step }]);
    expect((await pull(erik, next.body.cursor)).body.tasks).toEqual([]);
  });

  it('records completions and archives on delete', async () => {
    const { categories } = (await pull(erik)).body;
    const task = newTask(categories[0].id, {
      repeatMode: 'interval',
      repeatEvery: 3,
      repeatUnit: 'day',
    });
    const done = randomUUID();
    await push(erik, [
      op('task', 'put', task.id, task),
      op('completion', 'put', done, {
        taskId: task.id,
        completedAt: '2026-12-07T17:00:00.000Z',
        dueDateWas: '2026-12-07',
      }),
      op('task', 'patch', task.id, { dueDate: '2026-12-10' }),
      op('task', 'delete', task.id),
    ]);
    const res = await pull(erik);
    expect(res.body.completions).toHaveLength(1);
    expect(res.body.tasks[0].dueDate).toBe('2026-12-10');
    expect(res.body.tasks[0].deletedAt).not.toBeNull();
  });

  it('keeps a category description to emphasis, and notes in full', async () => {
    const id = randomUUID();
    await push(erik, [
      op('category', 'put', id, {
        name: 'Garden',
        icon: 'Plant',
        sortOrder: 4,
        description:
          '<p><strong>Calm</strong> <a href="https://e.com">beds</a></p><ul><li>one</li></ul>',
        notes: '<ul><li><a href="https://e.com">Seeds</a></li></ul>',
      }),
    ]);
    const res = await pull(erik);
    const garden = res.body.categories.find((c: { id: string }) => c.id === id);
    expect(garden.description).toBe(
      '<p><strong>Calm</strong> beds</p><p>one</p>',
    );
    expect(garden.notes).toBe(
      '<ul><li><a href="https://e.com" target="_blank" rel="noopener noreferrer">Seeds</a></li></ul>',
    );
  });

  it('tags tasks, keeps names unique, and lets go of deleted tags', async () => {
    const start = await pull(erik);
    const categoryId = start.body.categories[0].id;
    const errand = randomUUID();
    const quick = randomUUID();
    const task = newTask(categoryId, { tagIds: [errand] });
    await push(erik, [
      op('tag', 'put', errand, { name: 'Errand' }),
      op('tag', 'put', quick, { name: 'Quick' }),
      op('task', 'put', task.id, task),
    ]);
    let res = await pull(erik);
    expect(res.body.tags.map((t: { name: string }) => t.name).sort()).toEqual([
      'Errand',
      'Quick',
    ]);
    expect(res.body.tags[0]).not.toHaveProperty('color');
    const row = () =>
      res.body.tasks.find((t: { id: string }) => t.id === task.id);
    expect(row().tagIds).toEqual([errand]);

    // Same name, other case: refused.
    const dupe = await push(erik, [
      op('tag', 'put', randomUUID(), { name: 'errand' }),
    ]);
    expect(dupe.body.rejected).toHaveLength(1);

    // Setting tagIds replaces them; unknown ids are skipped.
    await push(erik, [
      op('task', 'patch', task.id, { tagIds: [quick, randomUUID()] }),
    ]);
    res = await pull(erik);
    expect(row().tagIds).toEqual([quick]);

    // A put without tagIds (an older app) keeps the task's tags.
    const { tagIds: _t, ...older } = task;
    await push(erik, [op('task', 'put', task.id, older)]);
    res = await pull(erik);
    expect(row().tagIds).toEqual([quick]);

    // Deleting a tag takes it off its tasks, and an incremental pull says so.
    const before = res.body.cursor;
    await push(erik, [
      op('tag', 'patch', errand, { name: 'Errands' }),
      op('tag', 'delete', quick),
    ]);
    const next = await pull(erik, before);
    expect(next.body.removed).toContainEqual({ entity: 'tag', id: quick });
    expect(next.body.tags).toEqual([
      expect.objectContaining({ id: errand, name: 'Errands' }),
    ]);
    expect(
      next.body.tasks.find((t: { id: string }) => t.id === task.id).tagIds,
    ).toEqual([]);
  });

  it('adds, renames and archives categories', async () => {
    const id = randomUUID();
    await push(erik, [
      op('category', 'put', id, {
        name: 'Garden',
        icon: 'Plant',
        sortOrder: 9,
      }),
      op('category', 'patch', id, { name: 'The garden' }),
    ]);
    const first = await pull(erik);
    const garden = first.body.categories.find(
      (c: { id: string }) => c.id === id,
    );
    expect(garden).toMatchObject({
      name: 'The garden',
      icon: 'Plant',
    });
    expect(garden).not.toHaveProperty('color');

    const task = newTask(id);
    await push(erik, [
      op('task', 'put', task.id, task),
      op('category', 'delete', id),
    ]);
    const next = await pull(erik, first.body.cursor);
    expect(next.body.categories[0]).toMatchObject({ id });
    expect(next.body.categories[0].deletedAt).not.toBeNull();
    // A new task can't go into an archived category.
    const late = await push(erik, [
      op('task', 'put', randomUUID(), newTask(id)),
    ]);
    expect(late.body.rejected).toHaveLength(1);
  });

  it('stores notes and descriptions only once sanitized', async () => {
    const { categories } = (await pull(erik)).body;
    const home = categories[0];
    expect(home.description).toBeNull();
    const task = newTask(home.id, {
      notes:
        '<p onclick="x()">Buy <strong>seeds</strong><script>bad()</script></p>',
    });
    const res = await push(erik, [
      op('task', 'put', task.id, task),
      op('category', 'patch', home.id, {
        description: '<p>Inside and out<img src=x onerror=bad()></p>',
      }),
    ]);
    expect(res.body.rejected).toEqual([]);
    let body = (await pull(erik)).body;
    expect(body.tasks[0].notes).toBe('<p>Buy <strong>seeds</strong></p>');
    expect(
      body.categories.find((c: { id: string }) => c.id === home.id).description,
    ).toBe('<p>Inside and out</p>');

    // Emptying the editor clears the field.
    await push(erik, [op('task', 'patch', task.id, { notes: '<p><br></p>' })]);
    body = (await pull(erik)).body;
    expect(body.tasks[0].notes).toBeNull();
  });

  it('refuses bad data and other people’s rows', async () => {
    const { categories } = (await pull(erik)).body;
    const res = await push(erik, [
      op('task', 'put', randomUUID(), newTask(categories[0].id, { title: '' })),
      op('task', 'put', randomUUID(), newTask(randomUUID())),
      op('task', 'patch', randomUUID(), { title: 'Nope' }),
    ]);
    expect(res.body.applied).toEqual([]);
    expect(res.body.rejected).toHaveLength(3);

    // Someone in another household sees none of Erik's tasks.
    const task = newTask(categories[0].id);
    await push(erik, [op('task', 'put', task.id, task)]);
    const invite = await http()
      .post('/api/invites')
      .set('Cookie', erik)
      .send({ kind: 'household' })
      .expect(201);
    const joined = await http()
      .post(`/api/invites/accept/${invite.body.token}`)
      .send({
        displayName: 'Sam',
        email: 'sam@example.com',
        password: 'a quiet evening',
        householdName: 'Sam’s place',
      })
      .expect(201);
    const sam = joined.headers['set-cookie'] as unknown as Cookie;
    const theirs = await pull(sam);
    expect(theirs.body.tasks).toEqual([]);
    const stolen = await push(sam, [
      op('task', 'patch', task.id, { title: 'Mine now' }),
      op(
        'task',
        'put',
        task.id,
        newTask(theirs.body.categories[0].id, { id: task.id }),
      ),
    ]);
    expect(stolen.body.rejected).toHaveLength(2);
  });

  it('restores from the Archive, and removes on Delete now', async () => {
    const { categories, cursor } = (await pull(erik)).body;
    const home = categories[0];
    const task = newTask(home.id);
    await push(erik, [
      op('task', 'put', task.id, task),
      op('task', 'delete', task.id),
      op('category', 'delete', home.id),
    ]);
    // A fresh device still sees the archived category, for the Archive.
    let full = (await pull(erik)).body;
    expect(
      full.categories.find((c: { id: string }) => c.id === home.id).deletedAt,
    ).not.toBeNull();

    const restored = await push(erik, [
      op('category', 'patch', home.id, { deletedAt: null }),
      op('task', 'patch', task.id, { deletedAt: null }),
    ]);
    expect(restored.body.rejected).toEqual([]);
    full = (await pull(erik)).body;
    expect(full.tasks[0].deletedAt).toBeNull();
    expect(
      full.categories.find((c: { id: string }) => c.id === home.id).deletedAt,
    ).toBeNull();

    // Delete now works only from the Archive.
    const now = new Date().toISOString();
    const early = await push(erik, [
      op('task', 'patch', task.id, { coldStoredAt: now }),
    ]);
    expect(early.body.rejected).toHaveLength(1);
    await push(erik, [
      op('task', 'delete', task.id),
      op('task', 'patch', task.id, { coldStoredAt: now }),
    ]);
    const next = (await pull(erik, cursor)).body;
    expect(next.tasks).toEqual([]);
    expect(next.removed).toContainEqual({ entity: 'task', id: task.id });
    expect((await pull(erik)).body.tasks).toEqual([]);
    // And it can't come back.
    const late = await push(erik, [
      op('task', 'patch', task.id, { deletedAt: null }),
    ]);
    expect(late.body.rejected).toHaveLength(1);
  });

  it('removes archived things after 30 days', async () => {
    const { categories } = (await pull(erik)).body;
    const task = newTask(categories[0].id);
    const fresh = newTask(categories[0].id, { title: 'Stretch' });
    await push(erik, [
      op('task', 'put', task.id, task),
      op('task', 'put', fresh.id, fresh),
      op('task', 'delete', task.id),
      op('task', 'delete', fresh.id),
    ]);
    const { cursor } = (await pull(erik)).body;
    const db = app.get(DataSource);
    await db.query('UPDATE tasks SET deleted_at = ? WHERE id = ?', [
      new Date(Date.now() - 31 * 86_400_000)
        .toISOString()
        .replace('T', ' ')
        .replace('Z', ''),
      task.id,
    ]);
    const next = (await pull(erik, cursor)).body;
    expect(next.removed).toEqual([{ entity: 'task', id: task.id }]);
    const full = (await pull(erik)).body;
    expect(full.tasks.map((t: { id: string }) => t.id)).toEqual([fresh.id]);
    // Still in the database.
    const [row] = await db.query(
      'SELECT cold_stored_at FROM tasks WHERE id = ?',
      [task.id],
    );
    expect(row.cold_stored_at).not.toBeNull();
  });
  const newGoal = (categoryId: string, extra: object = {}) => ({
    id: randomUUID(),
    categoryId,
    title: 'Run a 5K',
    why: 'To feel strong again',
    notes: '<p>Start slow</p><script>x()</script>',
    status: 'active',
    holdUntil: null,
    sortOrder: 0,
    ...extra,
  });

  it('syncs goals and the tasks on them', async () => {
    const { categories, cursor } = (await pull(erik)).body;
    const goal = newGoal(categories[0].id);
    const walk = newTask(categories[1].id, {
      goalId: goal.id,
      repeatMode: 'interval',
      repeatEvery: 2,
      repeatUnit: 'day',
      goalCountPer: 'month',
    });
    const pushed = await push(erik, [
      op('goal', 'put', goal.id, goal),
      op('task', 'put', walk.id, walk),
      op('goal', 'patch', goal.id, {
        status: 'onHold',
        holdUntil: '2027-01-04T14:00:00.000Z',
      }),
      // A goal that isn't there can't be joined.
      op('task', 'patch', walk.id, { goalId: randomUUID() }),
    ]);
    expect(pushed.body.rejected).toHaveLength(1);

    const next = (await pull(erik, cursor)).body;
    expect(next.goals).toHaveLength(1);
    expect(next.goals[0]).toMatchObject({
      title: 'Run a 5K',
      why: 'To feel strong again',
      notes: '<p>Start slow</p>',
      status: 'onHold',
      holdUntil: '2027-01-04T14:00:00.000Z',
      deletedAt: null,
    });
    expect(next.tasks[0]).toMatchObject({
      goalId: goal.id,
      goalCountPer: 'month',
      categoryId: categories[1].id,
    });
    expect((await pull(erik)).body.goals).toHaveLength(1);
    expect(next.goals[0].taskView).toBe('order');
    expect(next.tasks[0].goalSortOrder).toBeNull();

    // Each goal keeps its own view and its own order of tasks.
    const sorted = await push(erik, [
      op('goal', 'patch', goal.id, { taskView: 'priority' }),
      op('task', 'patch', walk.id, { goalSortOrder: 3 }),
      op('goal', 'patch', goal.id, { taskView: 'sideways' }),
    ]);
    expect(sorted.body.rejected).toHaveLength(1);
    const after = (await pull(erik)).body;
    expect(after.goals[0].taskView).toBe('priority');
    expect(after.tasks[0].goalSortOrder).toBe(3);

    // Another person's goal is out of reach.
    const stranger = await push(erik, [
      op('goal', 'put', goal.id, { ...goal, categoryId: randomUUID() }),
    ]);
    expect(stranger.body.rejected).toHaveLength(1);
  });

  it('keeps tasks linked to an archived goal, and lets go on Delete now', async () => {
    const { categories } = (await pull(erik)).body;
    const goal = newGoal(categories[0].id);
    const task = newTask(categories[0].id, { goalId: goal.id });
    await push(erik, [
      op('goal', 'put', goal.id, goal),
      op('task', 'put', task.id, task),
      op('goal', 'delete', goal.id),
    ]);
    let full = (await pull(erik)).body;
    expect(full.goals[0].deletedAt).not.toBeNull();
    expect(full.tasks[0].goalId).toBe(goal.id);

    await push(erik, [op('goal', 'patch', goal.id, { deletedAt: null })]);
    full = (await pull(erik)).body;
    expect(full.goals[0].deletedAt).toBeNull();
    expect(full.tasks[0].goalId).toBe(goal.id);

    const { cursor } = full;
    await push(erik, [
      op('goal', 'delete', goal.id),
      op('goal', 'patch', goal.id, { coldStoredAt: new Date().toISOString() }),
    ]);
    const next = (await pull(erik, cursor)).body;
    expect(next.removed).toContainEqual({ entity: 'goal', id: goal.id });
    expect(next.tasks[0]).toMatchObject({ id: task.id, goalId: null });
    expect((await pull(erik)).body.goals).toEqual([]);
  });

  it('sends a year of check-offs for tasks on a goal', async () => {
    const { categories } = (await pull(erik)).body;
    const goal = newGoal(categories[0].id);
    const onGoal = newTask(categories[0].id, { goalId: goal.id });
    const plain = newTask(categories[0].id);
    const ago = (days: number) =>
      new Date(Date.now() - days * 86_400_000).toISOString();
    await push(erik, [
      op('goal', 'put', goal.id, goal),
      op('task', 'put', onGoal.id, onGoal),
      op('task', 'put', plain.id, plain),
      ...[onGoal.id, plain.id].map((taskId) =>
        op('completion', 'put', randomUUID(), {
          taskId,
          completedAt: ago(200),
          dueDateWas: null,
        }),
      ),
    ]);
    const full = (await pull(erik)).body;
    expect(full.completions.map((c: { taskId: string }) => c.taskId)).toEqual([
      onGoal.id,
    ]);
  });
});
