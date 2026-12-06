import {
  Column,
  DeleteDateColumn,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { User } from '../../users/user.entity.js';
import { TIMESTAMP } from '../columns.js';
import { HouseholdScopedEntity } from './household-scoped.entity.js';

/**
 * Something a person organizes: a category, tag, goal, task or affirmation.
 * Owned by one user (private) or, when ownerUserId is empty, by the household.
 * Deleting moves it to the Archive (deletedAt) for 30 days; after that it is
 * cold-stored (coldStoredAt): hidden for good but kept in the database.
 */
export abstract class OwnedEntity extends HouseholdScopedEntity {
  @Index()
  @Column('uuid', { nullable: true })
  ownerUserId: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn()
  ownerUser?: Relation<User> | null;

  @DeleteDateColumn()
  deletedAt: Date | null;

  @Column(TIMESTAMP, { nullable: true })
  coldStoredAt: Date | null;
}
