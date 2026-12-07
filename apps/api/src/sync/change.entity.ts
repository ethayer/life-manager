import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * The household's change log. Each write appends a row; devices pull the
 * rows after their cursor (seq) to learn what changed. Old rows can be
 * trimmed: a device with an older cursor gets a full pull.
 */
@Entity('changes')
@Index(['householdId', 'seq'])
export class Change {
  @PrimaryGeneratedColumn('increment')
  seq: number;

  @Column('uuid')
  householdId: string;

  @Column('varchar', { length: 32 })
  entity: string;

  @Column('uuid')
  entityId: string;

  @CreateDateColumn()
  createdAt: Date;
}
