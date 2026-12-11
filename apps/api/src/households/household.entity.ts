import type { WeatherPlace } from '@sage/shared';
import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../database/base/base.entity.js';

/** The last forecast reading for a household's place. */
export interface WeatherReadingRow {
  code: number;
  tempC: number;
  /** When it was fetched, ISO. */
  at: string;
}

/** A solo user gets a household of one, created silently at sign-up. */
@Entity('households')
export class Household extends BaseEntity {
  @Column('varchar', { length: 120 })
  name: string;

  /** Where kind words look for the weather; set by a Manager. */
  @Column('simple-json', { nullable: true })
  weatherPlace: WeatherPlace | null;

  /** The last reading, kept so a slow or failed fetch still has one. */
  @Column('simple-json', { nullable: true })
  weatherReading: WeatherReadingRow | null;
}
