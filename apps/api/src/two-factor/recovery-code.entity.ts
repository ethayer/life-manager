import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { BaseEntity } from '../database/base/base.entity.js';
import { TIMESTAMP } from '../database/columns.js';
import { User } from '../users/user.entity.js';

/** One-time backup codes for a lost phone. Only hashes are stored. */
@Entity('recovery_codes')
export class RecoveryCode extends BaseEntity {
  @Index()
  @Column('uuid')
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user?: Relation<User>;

  @Column('varchar', { length: 64 })
  codeHash: string;

  @Column(TIMESTAMP, { nullable: true })
  usedAt: Date | null;
}
