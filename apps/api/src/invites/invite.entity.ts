import {
  HOUSEHOLD_ROLES,
  HouseholdRole,
  INVITE_KINDS,
  type InviteKind,
} from '@sage/shared';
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
import { Household } from '../households/household.entity.js';
import { User } from '../users/user.entity.js';

/**
 * A one-time link to join Sage. Sign-up is invite only: a manager invites
 * people into their household, and an admin can invite a new household.
 * Only the token's SHA-256 is stored.
 */
@Entity('invites')
export class Invite extends BaseEntity {
  /** The household to join; empty for a new-household invite. */
  @Index()
  @Column('uuid', { nullable: true })
  householdId: string | null;

  @ManyToOne(() => Household, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn()
  household?: Relation<Household> | null;

  @Column('simple-enum', { enum: INVITE_KINDS })
  kind: InviteKind;

  @Column('simple-enum', {
    enum: HOUSEHOLD_ROLES,
    default: HouseholdRole.Member,
  })
  householdRole: HouseholdRole;

  @Index()
  @Column('uuid')
  createdByUserId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  createdByUser?: Relation<User>;

  @Column('varchar', { length: 120, nullable: true })
  displayName: string | null;

  @Column('varchar', { length: 254, nullable: true })
  email: string | null;

  @Index({ unique: true })
  @Column('varchar', { length: 64 })
  tokenHash: string;

  @Column(TIMESTAMP)
  expiresAt: Date;

  @Column(TIMESTAMP, { nullable: true })
  acceptedAt: Date | null;

  @Index()
  @Column('uuid', { nullable: true })
  acceptedByUserId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn()
  acceptedByUser?: Relation<User> | null;

  @Column(TIMESTAMP, { nullable: true })
  revokedAt: Date | null;
}
