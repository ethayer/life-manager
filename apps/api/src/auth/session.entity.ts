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

/**
 * One signed-in browser or installed app. The token lives in a cookie;
 * only its SHA-256 is stored, so a copy of the database can't sign anyone in.
 */
@Entity('sessions')
export class Session extends BaseEntity {
  @Index()
  @Column('uuid')
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user?: Relation<User>;

  @Index({ unique: true })
  @Column('varchar', { length: 64 })
  tokenHash: string;

  /** Shown in a "signed-in devices" list later, such as "Safari on iPhone". */
  @Column('varchar', { length: 120, nullable: true })
  label: string | null;

  @Column(TIMESTAMP)
  lastSeenAt: Date;

  @Column(TIMESTAMP)
  expiresAt: Date;

  @Column(TIMESTAMP, { nullable: true })
  revokedAt: Date | null;

  /** When this session last passed a second step; sensitive changes need it recent. */
  @Column(TIMESTAMP, { nullable: true })
  stepUpAt: Date | null;

  /** An admin viewing the app as this person, read-only. */
  @Column('uuid', { nullable: true })
  viewingAsUserId: string | null;

  /** When the viewing began; it ends on its own after VIEW_AS_MINUTES. */
  @Column(TIMESTAMP, { nullable: true })
  viewingStartedAt: Date | null;
}
