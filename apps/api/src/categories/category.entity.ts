import { Column, Entity } from 'typeorm';
import { OwnedEntity } from '../database/base/owned.entity.js';

/** Home, Health, Work… Copied in at sign-up so every one can be edited or deleted. */
@Entity('categories')
export class Category extends OwnedEntity {
  @Column('varchar', { length: 80 })
  name: string;

  /** Phosphor icon name, such as "House". */
  @Column('varchar', { length: 64 })
  icon: string;

  /** Hex color from the palette. */
  @Column('varchar', { length: 9 })
  color: string;

  @Column('integer', { default: 0 })
  sortOrder: number;
}
