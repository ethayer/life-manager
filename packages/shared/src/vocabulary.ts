/**
 * The small, consistent vocabulary from the design brief.
 * Both the API and the web app use these values, so they never drift apart.
 */

const values = <T extends Record<string, string>>(o: T) =>
  Object.values(o) as T[keyof T][];

export const TaskStatus = {
  Open: 'open',
  Done: 'done',
  OnHold: 'onHold',
} as const;
export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];
export const TASK_STATUSES = values(TaskStatus);

export const Priority = {
  High: 'high',
  Medium: 'medium',
  Low: 'low',
} as const;
export type Priority = (typeof Priority)[keyof typeof Priority];
export const PRIORITIES = values(Priority);

export const RepeatMode = {
  None: 'none',
  /** On a calendar rule (RRULE): finishing late puts the task back on schedule. */
  Schedule: 'schedule',
  /** Every N units, counted from when it was finished. */
  Interval: 'interval',
} as const;
export type RepeatMode = (typeof RepeatMode)[keyof typeof RepeatMode];
export const REPEAT_MODES = values(RepeatMode);

export const RepeatUnit = {
  Day: 'day',
  Week: 'week',
  Month: 'month',
  Year: 'year',
} as const;
export type RepeatUnit = (typeof RepeatUnit)[keyof typeof RepeatUnit];
export const REPEAT_UNITS = values(RepeatUnit);

export const GoalStatus = {
  Active: 'active',
  OnHold: 'onHold',
  Achieved: 'achieved',
} as const;
export type GoalStatus = (typeof GoalStatus)[keyof typeof GoalStatus];
export const GOAL_STATUSES = values(GoalStatus);

/**
 * A repeating task on a goal never finishes, so its goal counts how often
 * it was done in each period instead ("4 times this week").
 */
export const GoalCountPer = {
  Week: 'week',
  Month: 'month',
  Year: 'year',
} as const;
export type GoalCountPer = (typeof GoalCountPer)[keyof typeof GoalCountPer];
export const GOAL_COUNT_PERS = values(GoalCountPer);

/** How a goal's page lays out its tasks, chosen per goal. */
export const GoalTaskView = {
  /** Your own order, dragged into place. */
  MyOrder: 'order',
  /** Today, Upcoming, Someday. */
  Due: 'due',
  Priority: 'priority',
  Category: 'category',
} as const;
export type GoalTaskView = (typeof GoalTaskView)[keyof typeof GoalTaskView];
export const GOAL_TASK_VIEWS = values(GoalTaskView);

/** Adult or child: changes wording in the app, not permissions. */
export const UserKind = {
  Adult: 'adult',
  Child: 'child',
} as const;
export type UserKind = (typeof UserKind)[keyof typeof UserKind];
export const USER_KINDS = values(UserKind);

/** Phase 2: asking another household member to take on a task. */
export const TaskRequestStatus = {
  Asked: 'asked',
  Accepted: 'accepted',
  Declined: 'declined',
  Withdrawn: 'withdrawn',
} as const;
export type TaskRequestStatus =
  (typeof TaskRequestStatus)[keyof typeof TaskRequestStatus];
export const TASK_REQUEST_STATUSES = values(TaskRequestStatus);

export const AffirmationBucket = {
  Greeting: 'greeting',
  Encouragement: 'encouragement',
  Rest: 'rest',
  Celebration: 'celebration',
  Reminder: 'reminder',
  /** After moving things to Tomorrow or putting them On Hold. */
  LettingGo: 'lettingGo',
  /** The first visit after a few days away. */
  WelcomeBack: 'welcomeBack',
} as const;
export type AffirmationBucket =
  (typeof AffirmationBucket)[keyof typeof AffirmationBucket];
export const AFFIRMATION_BUCKETS = values(AffirmationBucket);

export const TimeOfDay = {
  Morning: 'morning',
  Afternoon: 'afternoon',
  Evening: 'evening',
  LateNight: 'lateNight',
} as const;
export type TimeOfDay = (typeof TimeOfDay)[keyof typeof TimeOfDay];
export const TIMES_OF_DAY = values(TimeOfDay);

export const Season = {
  Spring: 'spring',
  Summer: 'summer',
  Autumn: 'autumn',
  Winter: 'winter',
} as const;
export type Season = (typeof Season)[keyof typeof Season];
export const SEASONS = values(Season);

/** What it's like outside, for kind words. Several can be true (rain, cold). */
export const Weather = {
  Clear: 'clear',
  Cloudy: 'cloudy',
  Rain: 'rain',
  Snow: 'snow',
  Hot: 'hot',
  Cold: 'cold',
} as const;
export type Weather = (typeof Weather)[keyof typeof Weather];
export const WEATHERS = values(Weather);

/** How the day is going. Several can be true at once (a light day, under way). */
export const DayState = {
  NothingPlanned: 'nothingPlanned',
  Light: 'light',
  Full: 'full',
  NotStarted: 'notStarted',
  UnderWay: 'underWay',
  OverHalfway: 'overHalfway',
  LastFew: 'lastFew',
  AllDone: 'allDone',
} as const;
export type DayState = (typeof DayState)[keyof typeof DayState];
export const DAY_STATES = values(DayState);

/** How many places kind words show up, per person. */
export const AffirmationLevel = {
  Many: 'many',
  Few: 'few',
  Off: 'off',
} as const;
export type AffirmationLevel =
  (typeof AffirmationLevel)[keyof typeof AffirmationLevel];
export const AFFIRMATION_LEVELS = values(AffirmationLevel);

export const ThemeName = {
  Meadow: 'meadow',
  Evening: 'evening',
  Shoreline: 'shoreline',
} as const;
export type ThemeName = (typeof ThemeName)[keyof typeof ThemeName];
export const THEME_NAMES = values(ThemeName);

/**
 * How rounded checkbox corners are, as a percent of the box: 0 is a square,
 * 50 a circle. Each person picks their own; a slightly rounded square is the default.
 */
export const CHECKBOX_ROUNDNESS_MAX = 50;
export const DEFAULT_CHECKBOX_ROUNDNESS = 22;

/** The mark inside a checked box. */
export const CheckStyle = {
  Check: 'check',
  Soft: 'soft',
  Dot: 'dot',
  Leaf: 'leaf',
} as const;
export type CheckStyle = (typeof CheckStyle)[keyof typeof CheckStyle];
export const CHECK_STYLES = values(CheckStyle);

/** How the Today list is grouped: your own order, by priority, or by category. */
export const TodayGrouping = {
  MyDay: 'day',
  Priority: 'priority',
  Category: 'category',
} as const;
export type TodayGrouping = (typeof TodayGrouping)[keyof typeof TodayGrouping];
export const TODAY_GROUPINGS = values(TodayGrouping);

/** Phosphor's six weights; each person picks one for every category icon. */
export const IconWeight = {
  Thin: 'thin',
  Light: 'light',
  Regular: 'regular',
  Bold: 'bold',
  Fill: 'fill',
  Duotone: 'duotone',
} as const;
export type IconWeight = (typeof IconWeight)[keyof typeof IconWeight];
export const ICON_WEIGHTS = values(IconWeight);
export const DEFAULT_ICON_WEIGHT: IconWeight = IconWeight.Duotone;

/** Plain names for the settings screen. */
export const ICON_WEIGHT_LABELS: Record<IconWeight, string> = {
  thin: 'Thin',
  light: 'Light',
  regular: 'Regular',
  bold: 'Bold',
  fill: 'Fill',
  duotone: 'Duotone',
};

/** Plain names for the settings screen. */
export const CHECK_STYLE_LABELS: Record<CheckStyle, string> = {
  check: 'Check',
  soft: 'Soft check',
  dot: 'Dot',
  leaf: 'Leaf',
};

export interface HealthStatus {
  status: 'ok';
  version: string;
  database: 'ok' | 'error';
  time: string;
}
