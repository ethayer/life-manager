import { TASK_REQUEST_STATUSES, TaskRequestStatus } from '@sage/shared';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { HouseholdScopedEntity } from '../../database/base/household-scoped.entity.js';
import { TIMESTAMP } from '../../database/columns.js';
import { User } from '../../users/user.entity.js';
import { Task } from './task.entity.js';

/**
 * Phase 2. One row per ask to take on a task; on accept the task's
 * assigneeUserId is set. Built now so delegation needs no rework.
 */
@Entity('task_requests')
export class TaskRequest extends HouseholdScopedEntity {
  @Index()
  @Column('uuid')
  taskId: string;

  @ManyToOne(() => Task, { onDelete: 'CASCADE' })
  @JoinColumn()
  task?: Relation<Task>;

  @Index()
  @Column('uuid')
  fromUserId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  fromUser?: Relation<User>;

  @Index()
  @Column('uuid')
  toUserId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  toUser?: Relation<User>;

  @Column('simple-enum', {
    enum: TASK_REQUEST_STATUSES,
    default: TaskRequestStatus.Asked,
  })
  status: TaskRequestStatus;

  @Column('text', { nullable: true })
  message: string | null;

  @Column('text', { nullable: true })
  replyMessage: string | null;

  @Column(TIMESTAMP, { nullable: true })
  respondedAt: Date | null;
}
