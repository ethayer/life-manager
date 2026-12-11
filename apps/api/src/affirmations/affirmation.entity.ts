import {
  AFFIRMATION_BUCKETS,
  type AffirmationBucket,
  type AffirmationConditions,
} from '@sage/shared';
import { Column, Entity, Index } from 'typeorm';
import { OwnedEntity } from '../database/base/owned.entity.js';

/**
 * A kind phrase. Shipped defaults are copied in at sign-up, then fully
 * editable. Conditions say when it may show; empty means any time.
 */
@Entity('affirmations')
@Index(['householdId', 'bucket'])
export class Affirmation extends OwnedEntity {
  @Column('simple-enum', { enum: AFFIRMATION_BUCKETS })
  bucket: AffirmationBucket;

  @Column('varchar', { length: 300 })
  text: string;

  @Column('simple-json', { default: '{}' })
  conditions: AffirmationConditions;

  @Column('boolean', { default: true })
  enabled: boolean;

  /** Phosphor icon name, such as "Sun"; null shows the leaf. */
  @Column('varchar', { length: 64, nullable: true })
  icon: string | null;

  /** The shipped default this started as, so a deleted one can come back. */
  @Column('varchar', { length: 64, nullable: true })
  defaultKey: string | null;
}
