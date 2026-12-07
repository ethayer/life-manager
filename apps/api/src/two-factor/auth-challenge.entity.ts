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

export const ChallengeKind = {
  /** Between the first and second sign-in step. */
  SignIn: 'signIn',
  /** A signed-in person confirming it's them before a sensitive change. */
  StepUp: 'stepUp',
  /** Signing in with a passkey alone: no user known until it answers. */
  PasskeySignIn: 'passkeySignIn',
  /** A signed-in person adding a passkey. */
  PasskeyRegister: 'passkeyRegister',
} as const;
export type ChallengeKind = (typeof ChallengeKind)[keyof typeof ChallengeKind];

/** What the first sign-in step was; the second must be something else. */
export const FirstFactor = {
  Password: 'password',
  Email: 'email',
} as const;
export type FirstFactor = (typeof FirstFactor)[keyof typeof FirstFactor];

/**
 * A short-lived second-step challenge. Only hashes are stored: of the token
 * the app holds, and of any code sent by email.
 */
@Entity('auth_challenges')
export class AuthChallenge extends BaseEntity {
  /** Empty only for passkey sign-in, until the passkey says who it is. */
  @Index()
  @Column('uuid', { nullable: true })
  userId: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user?: Relation<User>;

  @Column('simple-enum', { enum: Object.values(ChallengeKind) })
  kind: ChallengeKind;

  /** Sign-in challenges: the token the app sends back. */
  @Index({ unique: true })
  @Column('varchar', { length: 64, nullable: true })
  tokenHash: string | null;

  /** Step-up challenges: the session asking. */
  @Index()
  @Column('uuid', { nullable: true })
  sessionId: string | null;

  @Column('simple-enum', {
    enum: Object.values(FirstFactor),
    nullable: true,
  })
  firstFactor: FirstFactor | null;

  @Column('varchar', { length: 64, nullable: true })
  emailCodeHash: string | null;

  @Column(TIMESTAMP, { nullable: true })
  emailCodeExpiresAt: Date | null;

  /** The WebAuthn challenge the browser must sign. */
  @Column('varchar', { length: 128, nullable: true })
  webauthnChallenge: string | null;

  /** Wrong codes so far; the challenge stops working after a few. */
  @Column('integer', { default: 0 })
  attempts: number;

  @Column(TIMESTAMP)
  expiresAt: Date;

  @Column(TIMESTAMP, { nullable: true })
  usedAt: Date | null;
}
