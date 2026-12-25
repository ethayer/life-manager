import { z } from 'zod';
import { affirmationConditionsSchema } from './affirmations.js';
import {
  AFFIRMATION_BUCKETS,
  GOAL_COUNT_PERS,
  GOAL_STATUSES,
  GOAL_TASK_VIEWS,
  PRIORITIES,
  REPEAT_MODES,
  REPEAT_UNITS,
  TASK_STATUSES,
} from '../vocabulary.js';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const isoTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const instant = z.iso.datetime({ offset: true });

/**
 * Offline-first sync. The app keeps its own copy of these rows (IndexedDB),
 * writes there first, and sends the changes as ops; it pulls what changed
 * since its cursor. The server stays the source of truth.
 */

export const categoryRowSchema = z.object({
  id: z.uuid(),
  ownerUserId: z.uuid().nullable(),
  name: z.string(),
  icon: z.string(),
  /** Rich text (sanitized HTML): emphasis only. Or null. */
  description: z.string().nullable(),
  /** Rich text (sanitized HTML), or null. */
  notes: z.string().nullable(),
  sortOrder: z.number().int(),
  version: z.number().int(),
  deletedAt: instant.nullable(),
});
export type CategoryRow = z.infer<typeof categoryRowSchema>;

const categoryFields = {
  name: z.string().trim().min(1).max(80),
  /** Phosphor icon name, such as "House". */
  icon: z.string().min(1).max(64),
  /** Rich text (HTML); the server sanitizes it. Optional for older apps. */
  description: z.string().max(20_000).nullable().optional(),
  /** Rich text (HTML); the server sanitizes it. Optional for older apps. */
  notes: z.string().max(20_000).nullable().optional(),
  sortOrder: z.number().int(),
};
export const categoryPutSchema = z.object({
  id: z.uuid(),
  ...categoryFields,
});
export const categoryPatchSchema = z
  .object({
    ...categoryFields,
    /** Only ever null: brings it back from the Archive. */
    deletedAt: z.null(),
    /** Delete now: takes an archived one out of the Archive for good. */
    coldStoredAt: instant,
  })
  .partial();

/** A free label across categories, such as errand or 5-minutes. */
export const tagRowSchema = z.object({
  id: z.uuid(),
  ownerUserId: z.uuid().nullable(),
  name: z.string(),
  version: z.number().int(),
});
export type TagRow = z.infer<typeof tagRowSchema>;

export const TAG_NAME_MAX = 60;
const tagFields = { name: z.string().trim().min(1).max(TAG_NAME_MAX) };
export const tagPutSchema = z.object({ id: z.uuid(), ...tagFields });
export const tagPatchSchema = z.object(tagFields).partial();

/**
 * Something to work toward. No dates of its own: its tasks carry them.
 * Archived goals (deletedAt) come along for the Archive; their tasks keep
 * the link, so restoring a goal brings its tasks back with it.
 */
export const goalRowSchema = z.object({
  id: z.uuid(),
  ownerUserId: z.uuid().nullable(),
  categoryId: z.uuid(),
  title: z.string(),
  /** A short "why it matters". */
  why: z.string().nullable(),
  /** Rich text (sanitized HTML), or null. */
  notes: z.string().nullable(),
  status: z.enum(GOAL_STATUSES),
  holdUntil: instant.nullable(),
  sortOrder: z.number().int(),
  /** Missing from rows an older app saved. */
  taskView: z.enum(GOAL_TASK_VIEWS).optional(),
  version: z.number().int(),
  deletedAt: instant.nullable(),
});
export type GoalRow = z.infer<typeof goalRowSchema>;

export const GOAL_TITLE_MAX = 200;
export const GOAL_WHY_MAX = 500;
const goalFields = {
  categoryId: z.uuid(),
  title: z.string().trim().min(1).max(GOAL_TITLE_MAX),
  why: z.string().trim().max(GOAL_WHY_MAX).nullable(),
  /** Rich text (HTML); the server sanitizes it. */
  notes: z.string().max(20_000).nullable(),
  status: z.enum(GOAL_STATUSES),
  holdUntil: instant.nullable(),
  sortOrder: z.number().int(),
  /** Left out by older apps: the goal keeps the view it has. */
  taskView: z.enum(GOAL_TASK_VIEWS).optional(),
};
export const goalPutSchema = z.object({ id: z.uuid(), ...goalFields });
export const goalPatchSchema = z
  .object({
    ...goalFields,
    /** Only ever null: brings it back from the Archive. */
    deletedAt: z.null(),
    /** Delete now: takes an archived one out of the Archive for good. */
    coldStoredAt: instant,
  })
  .partial();

/** A task's tags, all of them: setting it replaces the ones it had. */
const tagIdsSchema = z.array(z.uuid()).max(50);

const taskFields = {
  categoryId: z.uuid(),
  /** The goal it moves forward, or null. Left out by older apps. */
  goalId: z.uuid().nullable().optional(),
  /** For a repeating task on a goal: how its goal counts it. Default week. */
  goalCountPer: z.enum(GOAL_COUNT_PERS).optional(),
  /** Its place in its goal's own order; null until dragged there. */
  goalSortOrder: z.number().int().nullable().optional(),
  title: z.string().trim().min(1).max(300),
  /** Rich text (HTML); the server sanitizes it. */
  notes: z.string().max(20_000).nullable(),
  priority: z.enum(PRIORITIES),
  dueDate: isoDate.nullable(),
  dueTime: isoTime.nullable(),
  status: z.enum(TASK_STATUSES),
  holdUntil: instant.nullable(),
  repeatMode: z.enum(REPEAT_MODES),
  repeatRule: z.string().max(500).nullable(),
  repeatEvery: z.number().int().min(1).max(999).nullable(),
  repeatUnit: z.enum(REPEAT_UNITS).nullable(),
  completedAt: instant.nullable(),
  sortOrder: z.number().int(),
  deletedAt: instant.nullable(),
};

export const taskRowSchema = z.object({
  id: z.uuid(),
  ownerUserId: z.uuid().nullable(),
  ...taskFields,
  /** Missing from rows an older app saved before tags. */
  tagIds: tagIdsSchema.optional(),
  version: z.number().int(),
  createdAt: instant,
  updatedAt: instant,
});
export type TaskRow = z.infer<typeof taskRowSchema>;

export const taskPutSchema = z.object({
  id: z.uuid(),
  ...taskFields,
  /** Left out (older apps): the task keeps the tags it has. */
  tagIds: tagIdsSchema.optional(),
});
export type TaskPut = z.infer<typeof taskPutSchema>;
export const taskPatchSchema = z
  .object({
    ...taskFields,
    tagIds: tagIdsSchema,
    /** Delete now: takes an archived one out of the Archive for good. */
    coldStoredAt: instant,
  })
  .partial();
export type TaskPatch = z.infer<typeof taskPatchSchema>;

const subTaskFields = {
  taskId: z.uuid(),
  title: z.string().trim().min(1).max(300),
  done: z.boolean(),
  /**
   * The day (owner's time zone) it was ticked, or null. On a repeating
   * task, steps ticked before its latest occurrence start fresh.
   * Optional on writes so older devices can still sync.
   */
  doneOn: isoDate.nullable().optional(),
  sortOrder: z.number().int(),
};
export const subTaskRowSchema = z.object({
  id: z.uuid(),
  ...subTaskFields,
  doneOn: isoDate.nullable(),
  version: z.number().int(),
});
export type SubTaskRow = z.infer<typeof subTaskRowSchema>;
export const subTaskPutSchema = z.object({ id: z.uuid(), ...subTaskFields });
export const subTaskPatchSchema = z
  .object(subTaskFields)
  .omit({ taskId: true })
  .partial();

const completionFields = {
  taskId: z.uuid(),
  completedAt: instant,
  /** The due date this check-off cleared, to undo it. */
  dueDateWas: isoDate.nullable(),
};
export const completionRowSchema = z.object({
  id: z.uuid(),
  ...completionFields,
  completedByUserId: z.uuid().nullable(),
  version: z.number().int(),
});
export type CompletionRow = z.infer<typeof completionRowSchema>;
export const completionPutSchema = z.object({
  id: z.uuid(),
  ...completionFields,
});

/** Where you put a task on one day's My day list. Yours only. */
export const dayPlacementRowSchema = z.object({
  id: z.uuid(),
  taskId: z.uuid(),
  date: isoDate,
  position: z.number().int(),
  listSize: z.number().int(),
});
export type DayPlacementRow = z.infer<typeof dayPlacementRowSchema>;

/** A drag on My day: the whole list for that day, top to bottom. */
export const dayOrderPutSchema = z.object({
  date: isoDate,
  taskIds: z.array(z.uuid()).max(500),
});
export type DayOrderPut = z.infer<typeof dayOrderPutSchema>;

/** Your own lasting note at the top of Today, as plain text. */
export const TODAY_NOTE_MAX = 5000;
/** Its id is your user id: everyone has one. Null when emptied. */
export const todayNotePutSchema = z.object({
  text: z.string().max(TODAY_NOTE_MAX).nullable(),
});
export type TodayNotePut = z.infer<typeof todayNotePutSchema>;

const affirmationFields = {
  bucket: z.enum(AFFIRMATION_BUCKETS),
  text: z.string().trim().min(1).max(300),
  conditions: affirmationConditionsSchema,
  enabled: z.boolean(),
  /** Phosphor icon name; null (or left out) means the leaf. */
  icon: z.string().max(64).nullable().optional(),
};

/** A kind phrase: yours, or shared with the household (ownerUserId null). */
export const affirmationRowSchema = z.object({
  id: z.uuid(),
  ownerUserId: z.uuid().nullable(),
  ...affirmationFields,
  icon: z.string().nullable(),
  defaultKey: z.string().nullable(),
  version: z.number().int(),
  deletedAt: instant.nullable(),
});
export type AffirmationRow = z.infer<typeof affirmationRowSchema>;
export const affirmationPutSchema = z.object({
  id: z.uuid(),
  ...affirmationFields,
  /** The shipped default it brings back, if any. */
  defaultKey: z.string().max(64).nullable().optional(),
});
export const affirmationPatchSchema = z
  .object({
    ...affirmationFields,
    /** Only ever null: brings it back from the Archive. */
    deletedAt: z.null(),
    /** Delete now: takes an archived one out of the Archive for good. */
    coldStoredAt: instant,
  })
  .partial();

export const SYNC_ENTITIES = [
  'category',
  'task',
  'subTask',
  'completion',
  'dayOrder',
  'affirmation',
  'tag',
  'goal',
  'todayNote',
] as const;
export type SyncEntity = (typeof SYNC_ENTITIES)[number];

/** One change made on a device. `put` creates or replaces; `patch` sets fields. */
export const syncOpSchema = z.object({
  opId: z.uuid(),
  entity: z.enum(SYNC_ENTITIES),
  kind: z.enum(['put', 'patch', 'delete']),
  id: z.uuid(),
  data: z.record(z.string(), z.unknown()).optional(),
});
export type SyncOp = z.infer<typeof syncOpSchema>;

export const pushRequestSchema = z.object({
  ops: z.array(syncOpSchema).max(500),
});
export type PushRequest = z.infer<typeof pushRequestSchema>;

export const pushResultSchema = z.object({
  applied: z.array(z.uuid()),
  /** Refused for good (bad data, not allowed); the app drops them and pulls fresh. */
  rejected: z.array(z.object({ opId: z.uuid(), message: z.string() })),
});
export type PushResult = z.infer<typeof pushResultSchema>;

export const pullResultSchema = z.object({
  cursor: z.number().int(),
  /** True when this is everything, so the app can drop rows it doesn't see. */
  full: z.boolean(),
  categories: z.array(categoryRowSchema),
  tasks: z.array(taskRowSchema),
  subTasks: z.array(subTaskRowSchema),
  completions: z.array(completionRowSchema),
  affirmations: z.array(affirmationRowSchema),
  /** An older server sends none. */
  tags: z.array(tagRowSchema).optional(),
  /** An older server sends none. */
  goals: z.array(goalRowSchema).optional(),
  /** When present, all of your recent My day placements: replace yours. */
  dayPlacements: z.array(dayPlacementRowSchema).optional(),
  /** When present, your note on Today as it is now; null when empty. */
  todayNote: z.string().nullable().optional(),
  removed: z.array(z.object({ entity: z.string(), id: z.uuid() })),
});
export type PullResult = z.infer<typeof pullResultSchema>;
