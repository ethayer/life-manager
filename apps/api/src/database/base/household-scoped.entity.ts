import {
  Column,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
  VersionColumn,
} from 'typeorm';
import { Household } from '../../households/household.entity.js';
import { BaseEntity } from './base.entity.js';

/**
 * A row that belongs to one household. Every query filters on householdId,
 * so no household ever sees another's data. `version` goes up on every
 * change and lets the app stay in sync over SSE.
 */
export abstract class HouseholdScopedEntity extends BaseEntity {
  @Index()
  @Column('uuid')
  householdId: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn()
  household?: Relation<Household>;

  @VersionColumn({ default: 1 })
  version: number;
}
