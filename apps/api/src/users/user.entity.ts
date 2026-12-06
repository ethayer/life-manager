import {
  HOUSEHOLD_ROLES,
  HouseholdRole,
  SERVER_ROLES,
  type ServerRole,
  THEME_NAMES,
  ThemeName,
  USER_KINDS,
  UserKind,
} from '@sage/shared';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { BaseEntity } from '../database/base/base.entity.js';
import { Household } from '../households/household.entity.js';

@Entity('users')
export class User extends BaseEntity {
  @Index()
  @Column('uuid')
  householdId: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn()
  household?: Relation<Household>;

  @Column('varchar', { length: 120 })
  displayName: string;

  /** Children may sign in by QR code later, so email is optional. */
  @Index({ unique: true })
  @Column('varchar', { length: 254, nullable: true })
  email: string | null;

  @Column('varchar', { nullable: true })
  passwordHash: string | null;

  /** Server-wide role; empty for everyone but the people who run the server. */
  @Column('simple-enum', { enum: SERVER_ROLES, nullable: true })
  serverRole: ServerRole | null;

  /** Role inside their household. */
  @Column('simple-enum', {
    enum: HOUSEHOLD_ROLES,
    default: HouseholdRole.Member,
  })
  householdRole: HouseholdRole;

  /** Adult or child: changes wording, not permissions. */
  @Column('simple-enum', { enum: USER_KINDS, default: UserKind.Adult })
  kind: UserKind;

  @Column('varchar', { nullable: true })
  totpSecret: string | null;

  /** IANA zone; drives due dates, "today" and greetings. */
  @Column('varchar', { length: 64, default: 'UTC' })
  timezone: string;

  @Column('simple-enum', { enum: THEME_NAMES, default: ThemeName.Meadow })
  theme: ThemeName;
}
