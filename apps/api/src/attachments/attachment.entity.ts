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
import { Task } from '../tasks/entities/task.entity.js';
import { User } from '../users/user.entity.js';

/**
 * A file on a task. The bytes live in the attachments folder at storageKey;
 * the database holds only this record. Kept with the task in cold storage.
 */
@Entity('attachments')
export class Attachment extends HouseholdScopedEntity {
  @Index()
  @Column('uuid')
  taskId: string;

  @ManyToOne(() => Task, { onDelete: 'CASCADE' })
  @JoinColumn()
  task?: Relation<Task>;

  @Index()
  @Column('uuid', { nullable: true })
  uploadedByUserId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn()
  uploadedByUser?: Relation<User> | null;

  @Column('varchar', { length: 255 })
  fileName: string;

  @Column('varchar', { length: 127 })
  mimeType: string;

  @Column('integer')
  sizeBytes: number;

  /** Path inside the attachments folder. */
  @Index({ unique: true })
  @Column('varchar', { length: 255 })
  storageKey: string;

  @Index()
  @Column('varchar', { length: 64 })
  sha256: string;

  @DeleteDateColumn()
  deletedAt: Date | null;
}
