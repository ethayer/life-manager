import {
  GOAL_COUNT_PERS,
  GoalCountPer,
  PRIORITIES,
  Priority,
  REPEAT_MODES,
  REPEAT_UNITS,
  RepeatMode,
  type RepeatUnit,
  TASK_STATUSES,
  TaskStatus,
} from '@sage/shared';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  type Relation,
} from 'typeorm';
import { Category } from '../../categories/category.entity.js';
import { OwnedEntity } from '../../database/base/owned.entity.js';
import { DATE, JSON_TEXT, TIMESTAMP } from '../../database/columns.js';
import { Goal } from '../../goals/goal.entity.js';
import { User } from '../../users/user.entity.js';
import { SubTask } from './sub-task.entity.js';
import { TaskTag } from './task-tag.entity.js';

/**
 * The center of the app. A repeating task is a single row: checking it off
 * writes a Completion and moves dueDate forward. On Hold sets status and
 * holdUntil only, never dueDate, so the task keeps its place in the schedule.
 */
@Entity('tasks')
@Index(['householdId', 'status', 'dueDate'])
export class Task extends OwnedEntity {
  /** For households later. */
  @Index()
  @Column('uuid', { nullable: true })
  assigneeUserId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn()
  assigneeUser?: Relation<User> | null;

  @Index()
  @Column('uuid')
  categoryId: string;

  // Categories are only archived (deletedAt) in the app. A hard delete happens
  // only when the whole household or person goes, and takes the tasks too.
  @ManyToOne(() => Category, { onDelete: 'CASCADE' })
  @JoinColumn()
  category?: Relation<Category>;

  @Index()
  @Column('uuid', { nullable: true })
  goalId: string | null;

  @ManyToOne(() => Goal, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn()
  goal?: Relation<Goal> | null;

  /** A repeating task on a goal: done how often per week, month or year. */
  @Column('simple-enum', { enum: GOAL_COUNT_PERS, default: GoalCountPer.Week })
  goalCountPer: GoalCountPer;

  /** Its place in its goal's own order; null until dragged there. */
  @Column('integer', { nullable: true })
  goalSortOrder: number | null;

  @Column('varchar', { length: 300 })
  title: string;

  /** Rich text, as sanitized HTML (a JSON string in this column). */
  @Column(JSON_TEXT, { nullable: true })
  notes: unknown;

  @Column('simple-enum', { enum: PRIORITIES, default: Priority.Medium })
  priority: Priority;

  /** `YYYY-MM-DD` in the owner's time zone. */
  @Column(DATE, { nullable: true })
  dueDate: string | null;

  /** `HH:mm`; off by default and shown only when set. */
  @Column('varchar', { length: 5, nullable: true })
  dueTime: string | null;

  @Column('simple-enum', { enum: TASK_STATUSES, default: TaskStatus.Open })
  status: TaskStatus;

  /** Set = returns then; empty while on hold = held with no end date. */
  @Column(TIMESTAMP, { nullable: true })
  holdUntil: Date | null;

  @Column('simple-enum', { enum: REPEAT_MODES, default: RepeatMode.None })
  repeatMode: RepeatMode;

  /** Schedule repeats as an RRULE: every Monday, the 1st of the month. */
  @Column('varchar', { length: 500, nullable: true })
  repeatRule: string | null;

  /** Interval repeats: every `repeatEvery` `repeatUnit`s, from completion. */
  @Column('integer', { nullable: true })
  repeatEvery: number | null;

  @Column('simple-enum', { enum: REPEAT_UNITS, nullable: true })
  repeatUnit: RepeatUnit | null;

  /** One-off tasks only; repeating tasks record Completions. */
  @Column(TIMESTAMP, { nullable: true })
  completedAt: Date | null;

  /** Manual order inside a list. */
  @Column('integer', { default: 0 })
  sortOrder: number;

  @OneToMany(() => SubTask, (s) => s.task)
  subTasks?: Relation<SubTask>[];

  @OneToMany(() => TaskTag, (t) => t.task)
  taskTags?: Relation<TaskTag>[];
}
