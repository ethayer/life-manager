import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { HouseholdScopedEntity } from '../../database/base/household-scoped.entity.js';
import { DATE } from '../../database/columns.js';
import { User } from '../../users/user.entity.js';
import { Task } from './task.entity.js';

/**
 * Where a person put a task on Today, saved after sorting. A weighted
 * average of recent placements lays out the next day.
 */
@Entity('day_placements')
@Index(['userId', 'taskId', 'date'], { unique: true })
@Index(['userId', 'date'])
export class DayPlacement extends HouseholdScopedEntity {
  @Column('uuid')
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user?: Relation<User>;

  @Index()
  @Column('uuid')
  taskId: string;

  @ManyToOne(() => Task, { onDelete: 'CASCADE' })
  @JoinColumn()
  task?: Relation<Task>;

  @Column(DATE)
  date: string;

  /** 0-based position on that day's list. */
  @Column('integer')
  position: number;

  /** How long the list was, so positions compare across days. */
  @Column('integer')
  listSize: number;
}
