import { Column, Entity } from 'typeorm';
import { OwnedEntity } from '../database/base/owned.entity.js';

/**
 * A free label across categories: errand, 5-minutes, outdoors. Tags have
 * no colour, like categories. Names are unique per person, ignoring case.
 */
@Entity('tags')
export class Tag extends OwnedEntity {
  @Column('varchar', { length: 60 })
  name: string;
}
