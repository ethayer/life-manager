import { THEME_NAMES, ThemeName, USER_ROLES, UserRole } from '@sage/shared';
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

  @Column('simple-enum', { enum: USER_ROLES, default: UserRole.Adult })
  role: UserRole;

  @Column('varchar', { nullable: true })
  totpSecret: string | null;

  /** IANA zone; drives due dates, "today" and greetings. */
  @Column('varchar', { length: 64, default: 'UTC' })
  timezone: string;

  @Column('simple-enum', { enum: THEME_NAMES, default: ThemeName.Meadow })
  theme: ThemeName;
}
