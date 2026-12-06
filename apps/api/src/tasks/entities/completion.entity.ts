import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { HouseholdScopedEntity } from '../../database/base/household-scoped.entity.js';
import { DATE, TIMESTAMP } from '../../database/columns.js';
import { User } from '../../users/user.entity.js';
import { Task } from './task.entity.js';

/** One check-off. History for repeating tasks and gentle stats. */
@Entity('completions')
@Index(['taskId', 'completedAt'])
export class Completion extends HouseholdScopedEntity {
  @Column('uuid')
  taskId: string;

  @ManyToOne(() => Task, { onDelete: 'CASCADE' })
  @JoinColumn()
  task?: Relation<Task>;

  @Index()
  @Column('uuid', { nullable: true })
  completedByUserId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn()
  completedByUser?: Relation<User> | null;

  @Column(TIMESTAMP)
  completedAt: Date;

  /** The due date this check-off cleared. */
  @Column(DATE, { nullable: true })
  dueDateWas: string | null;

  /** Phase 2: a parent confirms a child's chore. */
  @Index()
  @Column('uuid', { nullable: true })
  checkedByUserId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn()
  checkedByUser?: Relation<User> | null;
}
