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

export const ThemeName = {
  Meadow: 'meadow',
  Evening: 'evening',
  Shoreline: 'shoreline',
} as const;
export type ThemeName = (typeof ThemeName)[keyof typeof ThemeName];
export const THEME_NAMES = values(ThemeName);

/** How checkboxes look, from square to circle. Each person picks their own. */
export const CheckboxShape = {
  Square: 'square',
  Soft: 'soft',
  Rounded: 'rounded',
  Circle: 'circle',
} as const;
export type CheckboxShape = (typeof CheckboxShape)[keyof typeof CheckboxShape];
export const CHECKBOX_SHAPES = values(CheckboxShape);

/** Plain names for the settings screen, in order from square to circle. */
export const CHECKBOX_SHAPE_LABELS: Record<CheckboxShape, string> = {
  square: 'Square',
  soft: 'Soft square',
  rounded: 'Rounded',
  circle: 'Circle',
};

export interface HealthStatus {
  status: 'ok';
  version: string;
  database: 'ok' | 'error';
  time: string;
}
