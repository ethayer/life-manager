import {
  GOAL_STATUSES,
  GOAL_TASK_VIEWS,
  GoalStatus,
  GoalTaskView,
} from '@sage/shared';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { Category } from '../categories/category.entity.js';
import { JSON_TEXT, TIMESTAMP } from '../database/columns.js';
import { OwnedEntity } from '../database/base/owned.entity.js';

/** Something to work toward. No dates of its own: the attached tasks carry them. */
@Entity('goals')
export class Goal extends OwnedEntity {
  @Index()
  @Column('uuid')
  categoryId: string;

  @ManyToOne(() => Category, { onDelete: 'RESTRICT' })
  @JoinColumn()
  category?: Relation<Category>;

  @Column('varchar', { length: 200 })
  title: string;

  /** A short "why it matters". */
  @Column('text', { nullable: true })
  why: string | null;

  /** Rich text, as sanitized HTML (a JSON string in this column). */
  @Column(JSON_TEXT, { nullable: true })
  notes: unknown;

  @Column('simple-enum', { enum: GOAL_STATUSES, default: GoalStatus.Active })
  status: GoalStatus;

  /** Set = returns then; empty while on hold = held with no end date. */
  @Column(TIMESTAMP, { nullable: true })
  holdUntil: Date | null;

  @Column('integer', { default: 0 })
  sortOrder: number;

  /** How its page lays out its tasks: your order, due date, priority, category. */
  @Column('simple-enum', {
    enum: GOAL_TASK_VIEWS,
    default: GoalTaskView.MyOrder,
  })
  taskView: GoalTaskView;
}
