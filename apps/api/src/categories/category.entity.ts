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

  /** Rich text, as sanitized HTML: emphasis only. */
  @Column('text', { nullable: true })
  description: string | null;

  /** Longer rich text notes, as sanitized HTML: lists and links too. */
  @Column('text', { nullable: true })
  notes: string | null;

  @Column('integer', { default: 0 })
  sortOrder: number;
}
