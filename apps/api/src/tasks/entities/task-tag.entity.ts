import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { Tag } from '../../tags/tag.entity.js';
import { Task } from './task.entity.js';

/** Links tasks and tags, many to many. */
@Entity('task_tags')
export class TaskTag {
  @PrimaryColumn('uuid')
  taskId: string;

  @Index()
  @PrimaryColumn('uuid')
  tagId: string;

  @ManyToOne(() => Task, (t) => t.taskTags, { onDelete: 'CASCADE' })
  @JoinColumn()
  task?: Relation<Task>;

  @ManyToOne(() => Tag, { onDelete: 'CASCADE' })
  @JoinColumn()
  tag?: Relation<Tag>;
}
