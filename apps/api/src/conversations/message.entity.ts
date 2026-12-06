import {
  Column,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { HouseholdScopedEntity } from '../database/base/household-scoped.entity.js';
import { JSON_TEXT, TIMESTAMP } from '../database/columns.js';
import { Task } from '../tasks/entities/task.entity.js';
import { User } from '../users/user.entity.js';

/** A task's conversation; for one person, notes to self. */
@Entity('messages')
@Index(['taskId', 'createdAt'])
export class Message extends HouseholdScopedEntity {
  @Column('uuid')
  taskId: string;

  @ManyToOne(() => Task, { onDelete: 'CASCADE' })
  @JoinColumn()
  task?: Relation<Task>;

  @Index()
  @Column('uuid', { nullable: true })
  authorUserId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn()
  authorUser?: Relation<User> | null;

  /** Editor JSON. */
  @Column(JSON_TEXT)
  body: unknown;

  @Column(TIMESTAMP, { nullable: true })
  editedAt: Date | null;

  @DeleteDateColumn()
  deletedAt: Date | null;
}
