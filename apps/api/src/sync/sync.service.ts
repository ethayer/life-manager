import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  categoryPatchSchema,
  categoryPutSchema,
  completionPutSchema,
  DAY_ORDER_HISTORY_DAYS,
  dayOrderPutSchema,
  type PullResult,
  type PushResult,
  subTaskPatchSchema,
  subTaskPutSchema,
  type SyncOp,
  taskPatchSchema,
  taskPutSchema,
} from '@sage/shared';
import {
  type DataSource,
  type EntityManager,
  In,
  IsNull,
  MoreThan,
  MoreThanOrEqual,
} from 'typeorm';
import type { AuthUser } from '../auth/auth-user.js';
import { Category } from '../categories/category.entity.js';
import { EventsService } from '../events/events.service.js';
import { Completion } from '../tasks/entities/completion.entity.js';
import { DayPlacement } from '../tasks/entities/day-placement.entity.js';
import { SubTask } from '../tasks/entities/sub-task.entity.js';
import { Task } from '../tasks/entities/task.entity.js';
import { Change } from './change.entity.js';
import { cleanRichText, type RichTextKind } from './rich-text.js';
import {
  categoryRow,
  completionRow,
  dayPlacementRow,
  subTaskRow,
  taskRow,
} from './rows.js';

/** Completions older than this stay on the server only. */
const COMPLETION_DAYS = 60;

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
    await repo.save(
      repo.merge(
        existing,
        withCleanCategoryText(this.parse(categoryPatchSchema, op.data)),
      ),
    );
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
    if (op.kind === 'put') {
      const data = withCleanText(
        this.parse(taskPutSchema, { ...op.data, id: op.id }),
        'notes',
      );
      await this.checkCategory(m, user, data.categoryId);
      if (existing) {
        await repo.save(repo.merge(existing, withDates(data) as never));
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
      }
      return;
    }
    if (!existing) throw new Rejected('That task isn’t here any more.');
    const patch = withCleanText(this.parse(taskPatchSchema, op.data), 'notes');
    if (patch.categoryId) await this.checkCategory(m, user, patch.categoryId);
    await repo.save(repo.merge(existing, withDates(patch) as never));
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
    await repo.save(
      repo.merge(existing, this.parse(subTaskPatchSchema, op.data)),
    );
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
      result.categories = rows.map(categoryRow);
    }

    const taskIds = ids('task');
    if (taskIds.length) {
      const tasks = await this.db.getRepository(Task).find({
        where: this.visible(user).map((w) => ({ ...w, id: In(taskIds) })),
        withDeleted: true,
      });
      result.tasks = tasks.map(taskRow);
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

    if (ids('dayOrder').length) {
      result.dayPlacements = await this.dayPlacements(user);
    }
    return result;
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
    const categories = await this.db.getRepository(Category).find({
      where: this.visible(user),
      order: { sortOrder: 'ASC' },
    });
    const tasks = await this.db.getRepository(Task).find({
      where: this.visible(user),
      withDeleted: true,
    });
    const taskIds = tasks.map((t) => t.id);
    const chunks = <T>(list: T[], size = 500) =>
      Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
        list.slice(i * size, i * size + size),
      );
    const subTasks: SubTask[] = [];
    const completions: Completion[] = [];
    const since = new Date(Date.now() - COMPLETION_DAYS * 86_400_000);
    for (const part of chunks(taskIds)) {
      subTasks.push(
        ...(await this.db.getRepository(SubTask).findBy({ taskId: In(part) })),
      );
      completions.push(
        ...(await this.db
          .getRepository(Completion)
          .findBy({ taskId: In(part), completedAt: MoreThan(since) })),
      );
    }
    return {
      cursor,
      full: true,
      categories: categories.map(categoryRow),
      tasks: tasks.map(taskRow),
      subTasks: subTasks.map(subTaskRow),
      completions: completions.map(completionRow),
      dayPlacements: await this.dayPlacements(user),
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
