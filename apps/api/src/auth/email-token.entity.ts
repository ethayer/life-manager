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
import { User } from '../users/user.entity.js';

export const EmailTokenPurpose = {
  SignIn: 'signIn',
  PasswordReset: 'passwordReset',
} as const;
export type EmailTokenPurpose =
  (typeof EmailTokenPurpose)[keyof typeof EmailTokenPurpose];

/** A one-time link sent by email: magic-link sign-in or password reset. Only the hash is stored. */
@Entity('email_tokens')
export class EmailToken extends BaseEntity {
  @Index()
  @Column('uuid')
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user?: Relation<User>;

  @Column('simple-enum', { enum: Object.values(EmailTokenPurpose) })
  purpose: EmailTokenPurpose;

  @Index({ unique: true })
  @Column('varchar', { length: 64 })
  tokenHash: string;

  @Column(TIMESTAMP)
  expiresAt: Date;

  @Column(TIMESTAMP, { nullable: true })
  usedAt: Date | null;
}
