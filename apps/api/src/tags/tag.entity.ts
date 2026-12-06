import { Column, Entity } from 'typeorm';
import { OwnedEntity } from '../database/base/owned.entity.js';

/** A free label across categories: errand, 5-minutes, outdoors. */
@Entity('tags')
export class Tag extends OwnedEntity {
  @Column('varchar', { length: 60 })
  name: string;

  @Column('varchar', { length: 9, nullable: true })
  color: string | null;
}
