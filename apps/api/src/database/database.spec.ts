import { readdirSync } from 'node:fs';
import { QueryFailedError } from 'typeorm';
import { DataSource } from 'typeorm';
import { Category } from '../categories/category.entity.js';
import { Household } from '../households/household.entity.js';
import { Tag } from '../tags/tag.entity.js';
import { SubTask } from '../tasks/entities/sub-task.entity.js';
import { TaskTag } from '../tasks/entities/task-tag.entity.js';
import { Task } from '../tasks/entities/task.entity.js';
import { User } from '../users/user.entity.js';
import { dataSourceOptions } from './data-source.js';
import { migrations } from './migrations/index.js';

async function freshDatabase() {
  const db = new DataSource({
    ...dataSourceOptions,
    database: ':memory:',
    logging: false,
  });
  await db.initialize();
  return db;
}

describe('database', () => {
  let db: DataSource;

  beforeEach(async () => {
    db = await freshDatabase();
  });

  afterEach(async () => {
    await db.destroy();
  });

  it('registers every migration file', () => {
    const files = readdirSync(new URL('./migrations', import.meta.url))
      .filter((f) => /^\d+-.+\.ts$/.test(f))
      .map((f) => f.replace(/^(\d+)-(.+)\.ts$/, '$2$1'));
    expect(migrations.map((m) => m.name).sort()).toEqual(files.sort());
  });

  it('migrations match the entities exactly', async () => {
    const pending = await db.driver.createSchemaBuilder().log();
    expect(pending.upQueries.map((q) => q.query)).toEqual([]);
  });

  async function seed() {
    const household = await db.getRepository(Household).save({ name: 'Home' });
    const user = await db.getRepository(User).save({
      householdId: household.id,
      displayName: 'Erik',
      email: 'someone@example.com',
    });
    const category = await db.getRepository(Category).save({
      householdId: household.id,
      ownerUserId: user.id,
      name: 'Home',
      icon: 'House',
      color: '#7A9677',
    });
    const task = await db.getRepository(Task).save({
      householdId: household.id,
      ownerUserId: user.id,
      categoryId: category.id,
      title: 'Change the kitty litter',
      dueDate: '2026-12-07',
      repeatMode: 'interval',
      repeatEvery: 3,
      repeatUnit: 'day',
    });
    return { household, user, category, task };
  }

  it('stores a task with defaults, sub-tasks and tags in snake_case columns', async () => {
    const { household, task } = await seed();
    const tag = await db
      .getRepository(Tag)
      .save({ householdId: household.id, name: '5-minutes' });
    await db.getRepository(TaskTag).save({ taskId: task.id, tagId: tag.id });
    await db
      .getRepository(SubTask)
      .save({ householdId: household.id, taskId: task.id, title: 'Fresh bag' });

    const loaded = await db.getRepository(Task).findOneOrFail({
      where: { id: task.id },
      relations: { subTasks: true, taskTags: { tag: true } },
    });
    expect(loaded).toMatchObject({
      status: 'open',
      priority: 'medium',
      dueDate: '2026-12-07',
      version: 1,
      subTasks: [{ title: 'Fresh bag', done: false }],
      taskTags: [{ tag: { name: '5-minutes' } }],
    });

    const [raw] = await db.query('SELECT due_date, repeat_every FROM tasks');
    expect(raw).toEqual({ due_date: '2026-12-07', repeat_every: 3 });
  });

  it('bumps version on every change', async () => {
    const { task } = await seed();
    const repo = db.getRepository(Task);
    task.title = 'Change the litter';
    await repo.save(task);
    expect((await repo.findOneByOrFail({ id: task.id })).version).toBe(2);
  });

  it('archives instead of deleting', async () => {
    const { task } = await seed();
    const repo = db.getRepository(Task);
    await repo.softDelete(task.id);
    expect(await repo.findOneBy({ id: task.id })).toBeNull();
    const archived = await repo.findOneOrFail({
      where: { id: task.id },
      withDeleted: true,
    });
    expect(archived.deletedAt).toBeInstanceOf(Date);
  });

  it('rejects values outside the vocabulary', async () => {
    const { task } = await seed();
    await expect(
      db.query(`UPDATE tasks SET status = 'snoozed' WHERE id = ?`, [task.id]),
    ).rejects.toBeInstanceOf(QueryFailedError);
  });

  it('removes everything with its household', async () => {
    const { household } = await seed();
    await db.getRepository(Household).delete(household.id);
    expect(await db.getRepository(Task).count({ withDeleted: true })).toBe(0);
    expect(await db.getRepository(User).count()).toBe(0);
  });
});
