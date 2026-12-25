import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { DATE } from '../../database/columns.js';
import { HouseholdScopedEntity } from '../../database/base/household-scoped.entity.js';
import { Task } from './task.entity.js';

/** A step inside a task. Checkboxes reset when a repeating task moves on. */
@Entity('sub_tasks')
export class SubTask extends HouseholdScopedEntity {
  @Index()
  @Column('uuid')
  taskId: string;

  @ManyToOne(() => Task, (t) => t.subTasks, { onDelete: 'CASCADE' })
  @JoinColumn()
  task?: Relation<Task>;

  @Column('varchar', { length: 300 })
  title: string;

  @Column('boolean', { default: false })
  done: boolean;

  /** `YYYY-MM-DD` it was ticked, in the owner's time zone; null when not. */
  @Column(DATE, { nullable: true })
  doneOn: string | null;

  @Column('integer', { default: 0 })
  sortOrder: number;
}
