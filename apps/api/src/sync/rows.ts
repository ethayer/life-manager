import type {
  AffirmationRow,
  CategoryRow,
  CompletionRow,
  DayPlacementRow,
  GoalRow,
  SubTaskRow,
  TagRow,
  TaskRow,
} from '@sage/shared';
import type { Affirmation } from '../affirmations/affirmation.entity.js';
import type { Category } from '../categories/category.entity.js';
import type { Goal } from '../goals/goal.entity.js';
import type { Tag } from '../tags/tag.entity.js';
import type { Completion } from '../tasks/entities/completion.entity.js';
import type { DayPlacement } from '../tasks/entities/day-placement.entity.js';
import type { SubTask } from '../tasks/entities/sub-task.entity.js';
import type { Task } from '../tasks/entities/task.entity.js';

const iso = (d: Date | null) => d?.toISOString() ?? null;

export const categoryRow = (c: Category): CategoryRow => ({
  id: c.id,
  ownerUserId: c.ownerUserId,
  name: c.name,
  icon: c.icon,
  description: c.description ?? null,
  notes: c.notes ?? null,
  sortOrder: c.sortOrder,
  version: c.version,
  deletedAt: iso(c.deletedAt),
});

export const goalRow = (g: Goal): GoalRow => ({
  id: g.id,
  ownerUserId: g.ownerUserId,
  categoryId: g.categoryId,
  title: g.title,
  why: g.why ?? null,
  notes: typeof g.notes === 'string' ? g.notes : null,
  status: g.status,
  holdUntil: iso(g.holdUntil),
  sortOrder: g.sortOrder,
  taskView: g.taskView,
  version: g.version,
  deletedAt: iso(g.deletedAt),
});

export const taskRow = (t: Task, tagIds: string[] = []): TaskRow => ({
  id: t.id,
  ownerUserId: t.ownerUserId,
  categoryId: t.categoryId,
  goalId: t.goalId ?? null,
  goalCountPer: t.goalCountPer,
  goalSortOrder: t.goalSortOrder ?? null,
  title: t.title,
  notes: typeof t.notes === 'string' ? t.notes : null,
  priority: t.priority,
  dueDate: t.dueDate,
  dueTime: t.dueTime,
  status: t.status,
  holdUntil: iso(t.holdUntil),
  repeatMode: t.repeatMode,
  repeatRule: t.repeatRule,
  repeatEvery: t.repeatEvery,
  repeatUnit: t.repeatUnit,
  completedAt: iso(t.completedAt),
  sortOrder: t.sortOrder,
  deletedAt: iso(t.deletedAt),
  tagIds,
  version: t.version,
  createdAt: t.createdAt.toISOString(),
  updatedAt: t.updatedAt.toISOString(),
});

export const subTaskRow = (s: SubTask): SubTaskRow => ({
  id: s.id,
  taskId: s.taskId,
  title: s.title,
  done: s.done,
  doneOn: s.doneOn ?? null,
  sortOrder: s.sortOrder,
  version: s.version,
});

export const completionRow = (c: Completion): CompletionRow => ({
  id: c.id,
  taskId: c.taskId,
  completedAt: c.completedAt.toISOString(),
  dueDateWas: c.dueDateWas,
  completedByUserId: c.completedByUserId,
  version: c.version,
});

export const dayPlacementRow = (p: DayPlacement): DayPlacementRow => ({
  id: p.id,
  taskId: p.taskId,
  date: p.date,
  position: p.position,
  listSize: p.listSize,
});

export const affirmationRow = (a: Affirmation): AffirmationRow => ({
  id: a.id,
  ownerUserId: a.ownerUserId,
  bucket: a.bucket,
  text: a.text,
  conditions: a.conditions ?? {},
  enabled: a.enabled,
  icon: a.icon ?? null,
  defaultKey: a.defaultKey ?? null,
  version: a.version,
  deletedAt: iso(a.deletedAt),
});

export const tagRow = (t: Tag): TagRow => ({
  id: t.id,
  ownerUserId: t.ownerUserId,
  name: t.name,
  version: t.version,
});
