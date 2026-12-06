import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { BaseEntity } from '../database/base/base.entity.js';
import { TIMESTAMP } from '../database/columns.js';
import { User } from './user.entity.js';

/** A WebAuthn credential, if passkeys make version 1. */
@Entity('passkeys')
export class Passkey extends BaseEntity {
  @Index()
  @Column('uuid')
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user?: Relation<User>;

  @Index({ unique: true })
  @Column('varchar')
  credentialId: string;

  @Column('text')
  publicKey: string;

  /** Signature counter, checked on each sign-in. */
  @Column('integer', { default: 0 })
  counter: number;

  @Column('varchar', { length: 120, nullable: true })
  label: string | null;

  @Column(TIMESTAMP, { nullable: true })
  lastUsedAt: Date | null;
}
