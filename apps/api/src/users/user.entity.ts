import {
  AFFIRMATION_LEVELS,
  AffirmationLevel,
  CHECK_STYLES,
  CheckStyle,
  ICON_WEIGHTS,
  IconWeight,
  TODAY_GROUPINGS,
  TodayGrouping,
  DEFAULT_CHECKBOX_ROUNDNESS,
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
import { TIMESTAMP } from '../database/columns.js';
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

  /** Authenticator key, encrypted (see two-factor/secret-box.ts). Set once confirmed. */
  @Column('varchar', { nullable: true })
  totpSecret: string | null;

  /** A key being set up, until the first code confirms it. Encrypted. */
  @Column('varchar', { nullable: true })
  totpPendingSecret: string | null;

  /** Last 30-second step a code was accepted for, so codes can't be replayed. */
  @Column('integer', { nullable: true })
  totpLastStep: number | null;

  @Column(TIMESTAMP, { nullable: true })
  totpEnabledAt: Date | null;

  /** IANA zone; drives due dates, "today" and greetings. */
  @Column('varchar', { length: 64, default: 'UTC' })
  timezone: string;

  @Column('simple-enum', { enum: THEME_NAMES, default: ThemeName.Meadow })
  theme: ThemeName;

  /** Checkbox corners, 0 (square) to 50 (circle); the same on every device. */
  @Column('integer', { default: DEFAULT_CHECKBOX_ROUNDNESS })
  checkboxRoundness: number;

  /** The mark inside a checked box. */
  @Column('simple-enum', { enum: CHECK_STYLES, default: CheckStyle.Check })
  checkStyle: CheckStyle;

  /**
   * Categories this person closed on the Categories list. They start open,
   * and stay as left on every device.
   */
  @Column('simple-json', { default: '[]' })
  closedCategoryIds: string[];

  /** The weight every category icon is drawn in, thin to duotone. */
  @Column('simple-enum', { enum: ICON_WEIGHTS, default: IconWeight.Duotone })
  iconWeight: IconWeight;

  /** How the Today list is grouped, as this person last picked it. */
  @Column('simple-enum', {
    enum: TODAY_GROUPINGS,
    default: TodayGrouping.MyDay,
  })
  todayGrouping: TodayGrouping;

  /** Their lasting note at the top of Today, plain text. Synced, theirs only. */
  @Column('text', { nullable: true })
  todayNote: string | null;

  /** That note is folded to a quiet line, as they last left it. */
  @Column('boolean', { default: false })
  todayNoteClosed: boolean;

  /** How many places kind words show up for this person. */
  @Column('simple-enum', {
    enum: AFFIRMATION_LEVELS,
    default: AffirmationLevel.Few,
  })
  affirmationLevel: AffirmationLevel;
}
