import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  affirmationPatchSchema,
  affirmationPutSchema,
  ARCHIVE_DAYS,
  categoryPatchSchema,
  categoryPutSchema,
  completionPutSchema,
  DAY_ORDER_HISTORY_DAYS,
  goalPatchSchema,
  goalPutSchema,
  canEditPhrases,
  dayOrderPutSchema,
  type PullResult,
  type PushResult,
  subTaskPatchSchema,
  subTaskPutSchema,
  type SyncOp,
  tagPatchSchema,
  tagPutSchema,
  taskPatchSchema,
  taskPutSchema,
  todayNotePutSchema,
} from '@sage/shared';
import {
  type DataSource,
  type EntityManager,
  In,
  IsNull,
  LessThanOrEqual,
  MoreThan,
  MoreThanOrEqual,
} from 'typeorm';
import { Affirmation } from '../affirmations/affirmation.entity.js';
import type { AuthUser } from '../auth/auth-user.js';
import { Category } from '../categories/category.entity.js';
import { EventsService } from '../events/events.service.js';
import { Goal } from '../goals/goal.entity.js';
import { Completion } from '../tasks/entities/completion.entity.js';
import { DayPlacement } from '../tasks/entities/day-placement.entity.js';
import { SubTask } from '../tasks/entities/sub-task.entity.js';
import { Tag } from '../tags/tag.entity.js';
import { TaskTag } from '../tasks/entities/task-tag.entity.js';
import { Task } from '../tasks/entities/task.entity.js';
import { User } from '../users/user.entity.js';
import { Change } from './change.entity.js';
import { cleanRichText, type RichTextKind } from './rich-text.js';
import {
  affirmationRow,
  categoryRow,
  completionRow,
  dayPlacementRow,
  goalRow,
  subTaskRow,
  tagRow,
  taskRow,
} from './rows.js';

const DAY = 86_400_000;

/** Completions older than this stay on the server only. */
const COMPLETION_DAYS = 60;

/** Except for tasks on a goal, which count them per year at most. */
const GOAL_COMPLETION_DAYS = 367;

class Rejected extends Error {}

const toDate = (v: unknown) => (typeof v === 'string' ? new Date(v) : v);
const DATE_FIELDS = ['holdUntil', 'completedAt', 'deletedAt'] as const;

/** Turns ISO strings from the app into Dates for TypeORM. */
/** Rich text fields are stored only once sanitized. */
function withCleanText<T extends Record<string, unknown>>(
  data: T,
  field: 'notes' | 'description',
  kind: RichTextKind = 'full',
): T {
  if (!(field in data)) return data;
  return {
    ...data,
    [field]: cleanRichText(data[field] as string | null, kind),
  };
}

/** A category's description takes emphasis only; its notes, everything. */
const withCleanCategoryText = <T extends Record<string, unknown>>(data: T) =>
  withCleanText(withCleanText(data, 'description', 'simple'), 'notes');

function withDates<T extends Record<string, unknown>>(data: T): T {
  const out: Record<string, unknown> = { ...data };
  for (const f of DATE_FIELDS) if (f in out) out[f] = toDate(out[f]);
  return out as T;
}

/**
 * Offline-first sync for tasks. Devices push ops in the order they were
 * made and pull rows changed since their cursor. Ops are idempotent (a
 * retried put or patch lands the same), and patches set only the fields
 * that changed, so edits to different fields on two devices both survive.
 */
@Injectable()
export class SyncService {
  private readonly logger = new Logger('Sync');

  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly events: EventsService,
  ) {}

  /** Rows this person may see: their own and the household's shared ones. */
  private visible(user: AuthUser) {
    return [
      { householdId: user.householdId, ownerUserId: user.id },
      { householdId: user.householdId, ownerUserId: IsNull() },
    ];
  }

  async push(user: AuthUser, ops: SyncOp[]): Promise<PushResult> {
    const result: PushResult = { applied: [], rejected: [] };
    let changed = false;
    for (const op of ops) {
      try {
        await this.db.transaction(async (m) => {
          await this.apply(m, user, op);
          await m.getRepository(Change).insert({
            householdId: user.householdId,
            entity: op.entity,
            entityId: op.id,
          });
        });
        result.applied.push(op.opId);
        changed = true;
      } catch (err) {
        if (!(err instanceof Rejected)) {
          this.logger.error(
            `Op ${op.entity}.${op.kind} failed: ${(err as Error).message}`,
          );
        }
        result.rejected.push({
          opId: op.opId,
          message:
            err instanceof Rejected
              ? err.message
              : 'That change couldn’t be saved.',
        });
      }
    }
    if (changed) {
      this.events.publish(
        { type: 'sync', cursor: await this.cursor(user.householdId) },
        user.householdId,
      );
    }
    return result;
  }

  private parse<T>(
    schema: {
      safeParse: (v: unknown) => {
        success: boolean;
        data?: T;
        error?: { issues: { path: PropertyKey[]; message: string }[] };
      };
    },
    data: unknown,
  ): T {
    const r = schema.safeParse(data ?? {});
    if (!r.success) {
      const issue = r.error!.issues[0];
      throw new Rejected(`${issue.path.join('.')}: ${issue.message}`);
    }
    return r.data!;
  }

  private async task(m: EntityManager, user: AuthUser, id: string) {
    return m.getRepository(Task).findOne({
      where: this.visible(user).map((w) => ({ ...w, id })),
      withDeleted: true,
    });
  }

  private async apply(m: EntityManager, user: AuthUser, op: SyncOp) {
    switch (op.entity) {
      case 'category':
        return this.applyCategory(m, user, op);
      case 'task':
        return this.applyTask(m, user, op);
      case 'subTask':
        return this.applySubTask(m, user, op);
      case 'completion':
        return this.applyCompletion(m, user, op);
      case 'dayOrder':
        return this.applyDayOrder(m, user, op);
      case 'affirmation':
        return this.applyAffirmation(m, user, op);
      case 'tag':
        return this.applyTag(m, user, op);
      case 'goal':
        return this.applyGoal(m, user, op);
      case 'todayNote':
        return this.applyTodayNote(m, user, op);
    }
  }

  private async checkCategory(
    m: EntityManager,
    user: AuthUser,
    categoryId: string,
  ) {
    const ok = await m.getRepository(Category).exists({
      where: this.visible(user).map((w) => ({ ...w, id: categoryId })),
    });
    if (!ok) throw new Rejected('That category isn’t available.');
  }

  /** A goal a task may join: yours or the household's, archived or not. */
  private async checkGoal(m: EntityManager, user: AuthUser, goalId: string) {
    const goal = await m.getRepository(Goal).findOne({
      where: this.visible(user).map((w) => ({ ...w, id: goalId })),
      withDeleted: true,
    });
    if (!goal || goal.coldStoredAt)
      throw new Rejected('That goal isn’t available.');
  }

  /**
   * A goal. Archiving one leaves its tasks linked, so restoring it brings
   * them back together; devices treat an archived goal's tasks as having
   * none. Once it leaves the Archive for good, its tasks let go of it.
   */
  private async applyGoal(m: EntityManager, user: AuthUser, op: SyncOp) {
    const repo = m.getRepository(Goal);
    const existing = await repo.findOne({
      where: this.visible(user).map((w) => ({ ...w, id: op.id })),
      withDeleted: true,
    });
    if (op.kind === 'delete') {
      if (existing && !existing.deletedAt) {
        existing.deletedAt = new Date();
        await repo.save(existing);
      }
      return;
    }
    if (existing?.coldStoredAt) {
      throw new Rejected('That goal isn’t here any more.');
    }
    if (op.kind === 'put') {
      const data = withDates(
        withCleanText(
          this.parse(goalPutSchema, { ...op.data, id: op.id }),
          'notes',
        ),
      );
      await this.checkCategory(m, user, data.categoryId);
      if (existing) {
        await repo.save(repo.merge(existing, data as never));
      } else {
        if (await repo.exists({ where: { id: op.id }, withDeleted: true })) {
          throw new Rejected('That goal isn’t yours.');
        }
        await repo.save(
          repo.create({
            ...(data as object),
            householdId: user.householdId,
            ownerUserId: user.id,
          } as Partial<Goal>),
        );
      }
      return;
    }
    if (!existing) throw new Rejected('That goal isn’t here any more.');
    const patch = withCleanText(this.parse(goalPatchSchema, op.data), 'notes');
    if (patch.categoryId) await this.checkCategory(m, user, patch.categoryId);
    const { deletedAt, coldStoredAt, ...rest } = withDates(patch);
    if (coldStoredAt) return this.removeNow(m, Goal, existing);
    await repo.save(repo.merge(existing, rest as never));
    if (deletedAt === null && existing.deletedAt)
      await repo.restore(existing.id);
  }

  /** Tasks let go of goals that left the Archive for good. */
  private async unlinkGoals(
    m: EntityManager,
    householdId: string,
    goalIds: string[],
  ) {
    if (!goalIds.length) return;
    const tasks = await m.getRepository(Task).find({
      select: { id: true },
      where: { householdId, goalId: In(goalIds) },
      withDeleted: true,
    });
    if (!tasks.length) return;
    await m
      .createQueryBuilder()
      .update(Task)
      .set({ goalId: null })
      .where({ id: In(tasks.map((t) => t.id)) })
      .execute();
    await m
      .getRepository(Change)
      .insert(
        tasks.map((t) => ({ householdId, entity: 'task', entityId: t.id })),
      );
  }

  private async applyCategory(m: EntityManager, user: AuthUser, op: SyncOp) {
    const repo = m.getRepository(Category);
    const existing = await repo.findOne({
      where: this.visible(user).map((w) => ({ ...w, id: op.id })),
      withDeleted: true,
    });
    if (op.kind === 'delete') {
      // Its tasks stay where they are and show as having no category.
      if (existing && !existing.deletedAt) {
        existing.deletedAt = new Date();
        await repo.save(existing);
      }
      return;
    }
    // Past its 30 days in the Archive: kept, but out of reach.
    if (existing?.coldStoredAt) {
      throw new Rejected('That category isn’t here any more.');
    }
    if (op.kind === 'put') {
      const data = withCleanCategoryText(
        this.parse(categoryPutSchema, { ...op.data, id: op.id }),
      );
      if (existing) {
        await repo.save(repo.merge(existing, data));
      } else {
        if (await repo.exists({ where: { id: op.id }, withDeleted: true })) {
          throw new Rejected('That category isn’t yours.');
        }
        await repo.save(
          repo.create({
            ...data,
            householdId: user.householdId,
            ownerUserId: user.id,
          }),
        );
      }
      return;
    }
    if (!existing) throw new Rejected('That category isn’t here any more.');
    const { deletedAt, coldStoredAt, ...patch } = withCleanCategoryText(
      this.parse(categoryPatchSchema, op.data),
    );
    if (coldStoredAt) return this.removeNow(m, Category, existing);
    await repo.save(repo.merge(existing, patch));
    // Restored from the Archive.
    if (deletedAt === null && existing.deletedAt)
      await repo.restore(existing.id);
  }

  private async applyTask(m: EntityManager, user: AuthUser, op: SyncOp) {
    const repo = m.getRepository(Task);
    const existing = await this.task(m, user, op.id);
    if (op.kind === 'delete') {
      // Deleting moves to the Archive: the row stays, with deletedAt.
      if (existing && !existing.deletedAt) {
        existing.deletedAt = new Date();
        await repo.save(existing);
      }
      return;
    }
    if (existing?.coldStoredAt) {
      throw new Rejected('That task isn’t here any more.');
    }
    if (op.kind === 'put') {
      const { tagIds, ...data } = withCleanText(
        this.parse(taskPutSchema, { ...op.data, id: op.id }),
        'notes',
      );
      await this.checkCategory(m, user, data.categoryId);
      if (data.goalId) await this.checkGoal(m, user, data.goalId);
      if (existing) {
        await repo.save(repo.merge(existing, withDates(data) as never));
        if (tagIds) await this.setTaskTags(m, user, op.id, tagIds);
      } else {
        if (await repo.exists({ where: { id: op.id }, withDeleted: true })) {
          throw new Rejected('That task isn’t yours.');
        }
        await repo.save(
          repo.create({
            ...(withDates(data) as object),
            householdId: user.householdId,
            ownerUserId: user.id,
          } as Partial<Task>),
        );
        if (tagIds) await this.setTaskTags(m, user, op.id, tagIds);
      }
      return;
    }
    if (!existing) throw new Rejected('That task isn’t here any more.');
    const patch = withCleanText(this.parse(taskPatchSchema, op.data), 'notes');
    if (patch.categoryId) await this.checkCategory(m, user, patch.categoryId);
    if (patch.goalId && patch.goalId !== existing.goalId)
      await this.checkGoal(m, user, patch.goalId);
    const { deletedAt, coldStoredAt, tagIds, ...rest } = withDates(patch);
    if (coldStoredAt) return this.removeNow(m, Task, existing);
    await repo.save(repo.merge(existing, rest as never));
    if (tagIds) await this.setTaskTags(m, user, existing.id, tagIds);
    if (deletedAt === null) {
      // Restored from the Archive.
      if (existing.deletedAt) await repo.restore(existing.id);
    } else if (deletedAt !== undefined && !existing.deletedAt) {
      existing.deletedAt = deletedAt as unknown as Date;
      await repo.save(existing);
    }
  }

  /** Tags this person may use: their own and the household's. */
  private async visibleTags(m: EntityManager, user: AuthUser, ids?: string[]) {
    return m.getRepository(Tag).find({
      where: this.visible(user).map((w) => ({
        ...w,
        ...(ids ? { id: In(ids) } : {}),
      })),
    });
  }

  /** A task's tags become exactly these; ones out of reach are skipped. */
  private async setTaskTags(
    m: EntityManager,
    user: AuthUser,
    taskId: string,
    tagIds: string[],
  ) {
    const ids = [...new Set(tagIds)];
    const allowed = ids.length
      ? new Set((await this.visibleTags(m, user, ids)).map((t) => t.id))
      : new Set<string>();
    const repo = m.getRepository(TaskTag);
    await repo.delete({ taskId });
    const keep = ids.filter((id) => allowed.has(id));
    if (keep.length)
      await repo.insert(keep.map((tagId) => ({ taskId, tagId })));
  }

  /**
   * A tag. Deleting one takes it off every task (no Archive: it's only a
   * label), and those tasks are sent again so devices drop it too.
   */
  private async applyTag(m: EntityManager, user: AuthUser, op: SyncOp) {
    const repo = m.getRepository(Tag);
    const [existing] = await this.visibleTags(m, user, [op.id]);
    if (op.kind === 'delete') {
      if (!existing) return;
      const links = await m.getRepository(TaskTag).findBy({ tagId: op.id });
      await m.getRepository(TaskTag).delete({ tagId: op.id });
      await repo.delete(op.id);
      if (links.length) {
        await m.getRepository(Change).insert(
          links.map((l) => ({
            householdId: user.householdId,
            entity: 'task',
            entityId: l.taskId,
          })),
        );
      }
      return;
    }
    const { name } =
      op.kind === 'put'
        ? this.parse(tagPutSchema, { ...op.data, id: op.id })
        : this.parse(tagPatchSchema, op.data);
    if (name !== undefined) {
      const lower = name.toLocaleLowerCase();
      const clash = (await this.visibleTags(m, user)).find(
        (t) => t.id !== op.id && t.name.toLocaleLowerCase() === lower,
      );
      if (clash)
        throw new Rejected(`You already have a tag called “${clash.name}”.`);
    }
    if (existing) {
      if (name !== undefined) await repo.save(repo.merge(existing, { name }));
      return;
    }
    if (op.kind !== 'put') throw new Rejected('That tag isn’t here any more.');
    if (await repo.exists({ where: { id: op.id }, withDeleted: true })) {
      throw new Rejected('That tag isn’t yours.');
    }
    await repo.save(
      repo.create({
        id: op.id,
        name,
        householdId: user.householdId,
        ownerUserId: user.id,
      }),
    );
  }

  /**
   * A kind phrase. The household shares one set, and only its Managers
   * (and Admins) change it.
   */
  private async applyAffirmation(m: EntityManager, user: AuthUser, op: SyncOp) {
    const repo = m.getRepository(Affirmation);
    const existing = await repo.findOne({
      where: this.visible(user).map((w) => ({ ...w, id: op.id })),
      withDeleted: true,
    });
    if (!canEditPhrases(user)) {
      throw new Rejected('Only a Manager can change the phrases.');
    }
    if (op.kind === 'delete') {
      if (existing && !existing.deletedAt) {
        existing.deletedAt = new Date();
        await repo.save(existing);
      }
      return;
    }
    if (existing?.coldStoredAt) {
      throw new Rejected('That phrase isn’t here any more.');
    }
    if (op.kind === 'put') {
      const data = this.parse(affirmationPutSchema, { ...op.data, id: op.id });
      if (existing) {
        await repo.save(repo.merge(existing, data));
      } else {
        if (await repo.exists({ where: { id: op.id }, withDeleted: true })) {
          throw new Rejected('That phrase isn’t yours.');
        }
        await repo.save(
          repo.create({
            ...data,
            defaultKey: data.defaultKey ?? null,
            householdId: user.householdId,
            ownerUserId: null,
          }),
        );
      }
      return;
    }
    if (!existing) throw new Rejected('That phrase isn’t here any more.');
    const { deletedAt, coldStoredAt, ...patch } = this.parse(
      affirmationPatchSchema,
      op.data,
    );
    if (coldStoredAt) return this.removeNow(m, Affirmation, existing);
    await repo.save(repo.merge(existing, patch));
    if (deletedAt === null && existing.deletedAt)
      await repo.restore(existing.id);
  }

  /** Delete now, from the Archive: kept in the database, shown nowhere. */
  private async removeNow(
    m: EntityManager,
    target: typeof Category | typeof Task | typeof Affirmation | typeof Goal,
    row: Category | Task | Affirmation | Goal,
  ) {
    if (!row.deletedAt)
      throw new Rejected('Only archived things can be deleted.');
    await m
      .createQueryBuilder()
      .update(target)
      .set({ coldStoredAt: new Date() })
      .where({ id: row.id })
      .execute();
    if (target === Goal) await this.unlinkGoals(m, row.householdId, [row.id]);
  }

  /**
   * Things archived more than 30 days ago leave the Archive: they stay in
   * the database (coldStoredAt) but devices drop them. Runs before a pull,
   * so it needs no timer and is done by the time anyone looks.
   */
  async sweepArchive(householdId: string): Promise<boolean> {
    const cutoff = new Date(Date.now() - ARCHIVE_DAYS * DAY);
    let swept = false;
    for (const [entity, target] of [
      ['category', Category],
      ['task', Task],
      ['affirmation', Affirmation],
      ['goal', Goal],
    ] as const) {
      const repo = this.db.getRepository<Category | Task | Affirmation | Goal>(
        target,
      );
      const rows = await repo.find({
        select: { id: true },
        where: {
          householdId,
          deletedAt: LessThanOrEqual(cutoff),
          coldStoredAt: IsNull(),
        },
        withDeleted: true,
      });
      for (let i = 0; i < rows.length; i += 500) {
        const ids = rows.slice(i, i + 500).map((r) => r.id);
        await this.db.transaction(async (m) => {
          await m
            .createQueryBuilder()
            .update(target)
            .set({ coldStoredAt: new Date() })
            .where({ id: In(ids) })
            .execute();
          await m
            .getRepository(Change)
            .insert(ids.map((entityId) => ({ householdId, entity, entityId })));
          if (target === Goal) await this.unlinkGoals(m, householdId, ids);
        });
        swept = true;
      }
    }
    return swept;
  }

  private async applySubTask(m: EntityManager, user: AuthUser, op: SyncOp) {
    const repo = m.getRepository(SubTask);
    const existing = await repo.findOneBy({
      id: op.id,
      householdId: user.householdId,
    });
    if (existing && !(await this.task(m, user, existing.taskId))) {
      throw new Rejected('That step isn’t yours.');
    }
    if (op.kind === 'delete') {
      if (existing) await repo.delete(existing.id);
      return;
    }
    if (op.kind === 'put') {
      const data = this.parse(subTaskPutSchema, { ...op.data, id: op.id });
      if (!(await this.task(m, user, data.taskId))) {
        throw new Rejected('That task isn’t here any more.');
      }
      await repo.save(
        existing
          ? repo.merge(existing, data)
          : repo.create({ ...data, householdId: user.householdId }),
      );
      return;
    }
    if (!existing) throw new Rejected('That step isn’t here any more.');
    const patch = this.parse(subTaskPatchSchema, op.data);
    // Older devices untick without saying when it was ticked.
    if (patch.done === false && patch.doneOn === undefined) patch.doneOn = null;
    await repo.save(repo.merge(existing, patch));
  }

  private async applyCompletion(m: EntityManager, user: AuthUser, op: SyncOp) {
    const repo = m.getRepository(Completion);
    const existing = await repo.findOneBy({
      id: op.id,
      householdId: user.householdId,
    });
    if (op.kind === 'delete') {
      if (existing && (await this.task(m, user, existing.taskId))) {
        await repo.delete(existing.id);
      }
      return;
    }
    if (op.kind !== 'put') throw new Rejected('Completions can’t be edited.');
    const data = this.parse(completionPutSchema, { ...op.data, id: op.id });
    if (!(await this.task(m, user, data.taskId))) {
      throw new Rejected('That task isn’t here any more.');
    }
    if (existing) return;
    await repo.insert({
      ...data,
      completedAt: new Date(data.completedAt),
      householdId: user.householdId,
      completedByUserId: user.id,
    });
  }

  /**
   * A drag on My day: that day's whole list replaces what was saved for
   * it. Each person's placements are their own.
   */
  private async applyDayOrder(m: EntityManager, user: AuthUser, op: SyncOp) {
    if (op.kind !== 'put') throw new Rejected('A day order is only replaced.');
    const { date, taskIds } = this.parse(dayOrderPutSchema, op.data);
    const ids = [...new Set(taskIds)];
    const allowed = await this.visibleTaskIds(user, ids, m);
    const kept = ids.filter((id) => allowed.has(id));
    const repo = m.getRepository(DayPlacement);
    await repo.delete({ userId: user.id, date });
    if (!kept.length) return;
    await repo.insert(
      kept.map((taskId, position) => ({
        householdId: user.householdId,
        userId: user.id,
        taskId,
        date,
        position,
        listSize: kept.length,
      })),
    );
  }

  /** The lasting note on Today. Everyone has one, under their own id. */
  private async applyTodayNote(m: EntityManager, user: AuthUser, op: SyncOp) {
    if (op.kind !== 'put') throw new Rejected('The note is only replaced.');
    if (op.id !== user.id) throw new Rejected('That note isn’t yours.');
    const { text } = this.parse(todayNotePutSchema, op.data);
    await m
      .getRepository(User)
      .update(user.id, { todayNote: text?.trim() ? text : null });
  }

  private async todayNote(user: AuthUser) {
    const row = await this.db.getRepository(User).findOne({
      select: { id: true, todayNote: true },
      where: { id: user.id },
    });
    return row?.todayNote ?? null;
  }

  /** This person's placements recent enough to shape My day. */
  private async dayPlacements(user: AuthUser) {
    // A day of slack either side of the person's own time zone.
    const from = new Date(
      Date.now() - (DAY_ORDER_HISTORY_DAYS + 2) * 86_400_000,
    )
      .toISOString()
      .slice(0, 10);
    const rows = await this.db.getRepository(DayPlacement).find({
      where: {
        householdId: user.householdId,
        userId: user.id,
        date: MoreThanOrEqual(from),
      },
    });
    return rows.map(dayPlacementRow);
  }

  async cursor(householdId: string): Promise<number> {
    const row = await this.db
      .getRepository(Change)
      .createQueryBuilder('c')
      .select('MAX(c.seq)', 'max')
      .where('c.household_id = :householdId', { householdId })
      .getRawOne<{ max: number | null }>();
    return row?.max ?? 0;
  }

  async pull(user: AuthUser, since: number): Promise<PullResult> {
    await this.sweepArchive(user.householdId);
    const cursor = await this.cursor(user.householdId);
    if (since <= 0) return this.fullPull(user, cursor);

    const changes = await this.db.getRepository(Change).find({
      where: { householdId: user.householdId, seq: MoreThan(since) },
      order: { seq: 'ASC' },
    });
    const ids = (entity: string) => [
      ...new Set(
        changes.filter((c) => c.entity === entity).map((c) => c.entityId),
      ),
    ];
    const result: PullResult = {
      cursor,
      full: false,
      categories: [],
      tasks: [],
      subTasks: [],
      completions: [],
      affirmations: [],
      tags: [],
      goals: [],
      removed: [],
    };

    const categoryIds = ids('category');
    if (categoryIds.length) {
      const rows = await this.db.getRepository(Category).find({
        where: this.visible(user).map((w) => ({
          ...w,
          id: In(categoryIds),
        })),
        withDeleted: true,
      });
      for (const c of rows) {
        if (c.coldStoredAt)
          result.removed.push({ entity: 'category', id: c.id });
        else result.categories.push(categoryRow(c));
      }
    }

    const taskIds = ids('task');
    if (taskIds.length) {
      const tasks = await this.db.getRepository(Task).find({
        where: this.visible(user).map((w) => ({ ...w, id: In(taskIds) })),
        withDeleted: true,
      });
      const tagIds = await this.tagIdsByTask(tasks.map((t) => t.id));
      for (const t of tasks) {
        if (t.coldStoredAt) result.removed.push({ entity: 'task', id: t.id });
        else result.tasks.push(taskRow(t, tagIds.get(t.id)));
      }
    }

    const subIds = ids('subTask');
    if (subIds.length) {
      const subs = await this.db
        .getRepository(SubTask)
        .findBy({ householdId: user.householdId, id: In(subIds) });
      const allowed = await this.visibleTaskIds(
        user,
        subs.map((s) => s.taskId),
      );
      result.subTasks = subs
        .filter((s) => allowed.has(s.taskId))
        .map(subTaskRow);
      const found = new Set(subs.map((s) => s.id));
      for (const id of subIds) {
        if (!found.has(id)) result.removed.push({ entity: 'subTask', id });
      }
    }

    const doneIds = ids('completion');
    if (doneIds.length) {
      const rows = await this.db
        .getRepository(Completion)
        .findBy({ householdId: user.householdId, id: In(doneIds) });
      const allowed = await this.visibleTaskIds(
        user,
        rows.map((c) => c.taskId),
      );
      result.completions = rows
        .filter((c) => allowed.has(c.taskId))
        .map(completionRow);
      const found = new Set(rows.map((c) => c.id));
      for (const id of doneIds) {
        if (!found.has(id)) result.removed.push({ entity: 'completion', id });
      }
    }

    const phraseIds = ids('affirmation');
    if (phraseIds.length) {
      const rows = await this.db.getRepository(Affirmation).find({
        where: this.visible(user).map((w) => ({ ...w, id: In(phraseIds) })),
        withDeleted: true,
      });
      for (const a of rows) {
        if (a.coldStoredAt)
          result.removed.push({ entity: 'affirmation', id: a.id });
        else result.affirmations.push(affirmationRow(a));
      }
      const found = new Set(rows.map((a) => a.id));
      for (const id of phraseIds) {
        if (!found.has(id)) result.removed.push({ entity: 'affirmation', id });
      }
    }

    const changedTags = ids('tag');
    if (changedTags.length) {
      const rows = await this.visibleTags(this.db.manager, user, changedTags);
      result.tags = rows.map(tagRow);
      const found = new Set(rows.map((t) => t.id));
      for (const id of changedTags) {
        if (!found.has(id)) result.removed.push({ entity: 'tag', id });
      }
    }

    const goalIds = ids('goal');
    if (goalIds.length) {
      const rows = await this.db.getRepository(Goal).find({
        where: this.visible(user).map((w) => ({ ...w, id: In(goalIds) })),
        withDeleted: true,
      });
      for (const g of rows) {
        if (g.coldStoredAt) result.removed.push({ entity: 'goal', id: g.id });
        else result.goals!.push(goalRow(g));
      }
    }

    if (ids('dayOrder').length) {
      result.dayPlacements = await this.dayPlacements(user);
    }
    if (ids('todayNote').includes(user.id)) {
      result.todayNote = await this.todayNote(user);
    }
    return result;
  }

  /** Each task's tag ids, for the rows sent to devices. */
  private async tagIdsByTask(taskIds: string[]) {
    const out = new Map<string, string[]>();
    for (let i = 0; i < taskIds.length; i += 500) {
      const links = await this.db
        .getRepository(TaskTag)
        .findBy({ taskId: In(taskIds.slice(i, i + 500)) });
      for (const l of links) {
        const list = out.get(l.taskId) ?? [];
        list.push(l.tagId);
        out.set(l.taskId, list);
      }
    }
    return out;
  }

  private async visibleTaskIds(
    user: AuthUser,
    taskIds: string[],
    m: EntityManager = this.db.manager,
  ) {
    if (!taskIds.length) return new Set<string>();
    const tasks = await m.getRepository(Task).find({
      select: { id: true },
      where: this.visible(user).map((w) => ({
        ...w,
        id: In([...new Set(taskIds)]),
      })),
      withDeleted: true,
    });
    return new Set(tasks.map((t) => t.id));
  }

  private async fullPull(user: AuthUser, cursor: number): Promise<PullResult> {
    // Archived rows come too (for the Archive); removed ones don't.
    const where = this.visible(user).map((w) => ({
      ...w,
      coldStoredAt: IsNull(),
    }));
    const categories = await this.db.getRepository(Category).find({
      where,
      order: { sortOrder: 'ASC' },
      withDeleted: true,
    });
    const tasks = await this.db.getRepository(Task).find({
      where,
      withDeleted: true,
    });
    const affirmations = await this.db.getRepository(Affirmation).find({
      where,
      withDeleted: true,
    });
    const goals = await this.db.getRepository(Goal).find({
      where,
      order: { sortOrder: 'ASC' },
      withDeleted: true,
    });
    const taskIds = tasks.map((t) => t.id);
    const tagIds = await this.tagIdsByTask(taskIds);
    const tags = await this.visibleTags(this.db.manager, user);
    const chunks = <T>(list: T[], size = 500) =>
      Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
        list.slice(i * size, i * size + size),
      );
    const subTasks: SubTask[] = [];
    const completions: Completion[] = [];
    const since = new Date(Date.now() - COMPLETION_DAYS * 86_400_000);
    const goalSince = new Date(Date.now() - GOAL_COMPLETION_DAYS * 86_400_000);
    const onGoal = new Set(tasks.filter((t) => t.goalId).map((t) => t.id));
    for (const part of chunks(taskIds)) {
      subTasks.push(
        ...(await this.db.getRepository(SubTask).findBy({ taskId: In(part) })),
      );
      const done = await this.db
        .getRepository(Completion)
        .findBy({ taskId: In(part), completedAt: MoreThan(goalSince) });
      completions.push(
        ...done.filter((c) => onGoal.has(c.taskId) || c.completedAt > since),
      );
    }
    return {
      cursor,
      full: true,
      categories: categories.map(categoryRow),
      tasks: tasks.map((t) => taskRow(t, tagIds.get(t.id))),
      subTasks: subTasks.map(subTaskRow),
      completions: completions.map(completionRow),
      affirmations: affirmations.map(affirmationRow),
      tags: tags.map(tagRow),
      goals: goals.map(goalRow),
      dayPlacements: await this.dayPlacements(user),
      todayNote: await this.todayNote(user),
      removed: [],
    };
  }

  /** Validation of a whole push body happens in the controller; this guards ids. */
  static assertSameOrder(ops: SyncOp[]) {
    if (new Set(ops.map((o) => o.opId)).size !== ops.length) {
      throw new BadRequestException('Each change needs its own id.');
    }
  }
}
