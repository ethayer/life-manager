import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../database/base/base.entity.js';

/** A solo user gets a household of one, created silently at sign-up. */
@Entity('households')
export class Household extends BaseEntity {
  @Column('varchar', { length: 120 })
  name: string;
}
