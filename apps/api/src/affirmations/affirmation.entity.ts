import {
  AFFIRMATION_BUCKETS,
  type AffirmationBucket,
  type Season,
  type TimeOfDay,
} from '@sage/shared';
import { Column, Entity, Index } from 'typeorm';
import { OwnedEntity } from '../database/base/owned.entity.js';

/**
 * A kind phrase. Shipped defaults are copied in at sign-up, then fully
 * editable. Empty timesOfDay or seasons means any.
 */
@Entity('affirmations')
@Index(['householdId', 'bucket'])
export class Affirmation extends OwnedEntity {
  @Column('simple-enum', { enum: AFFIRMATION_BUCKETS })
  bucket: AffirmationBucket;

  @Column('varchar', { length: 300 })
  text: string;

  @Column('simple-json', { default: '[]' })
  timesOfDay: TimeOfDay[];

  @Column('simple-json', { default: '[]' })
  seasons: Season[];

  @Column('boolean', { default: true })
  enabled: boolean;
}
