/**
 * The small, consistent vocabulary from the design brief.
 * Both the API and the web app use these values, so they never drift apart.
 */

export const TaskStatus = {
  Open: 'open',
  Done: 'done',
  OnHold: 'onHold',
} as const;
export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export const Priority = {
  High: 'high',
  Medium: 'medium',
  Low: 'low',
} as const;
export type Priority = (typeof Priority)[keyof typeof Priority];

export const RepeatMode = {
  None: 'none',
  /** On a calendar rule (RRULE): finishing late puts the task back on schedule. */
  Schedule: 'schedule',
  /** Every N units, counted from when it was finished. */
  Interval: 'interval',
} as const;
export type RepeatMode = (typeof RepeatMode)[keyof typeof RepeatMode];

export const RepeatUnit = {
  Day: 'day',
  Week: 'week',
  Month: 'month',
  Year: 'year',
} as const;
export type RepeatUnit = (typeof RepeatUnit)[keyof typeof RepeatUnit];

export const ThemeName = {
  Meadow: 'meadow',
  Evening: 'evening',
  Shoreline: 'shoreline',
} as const;
export type ThemeName = (typeof ThemeName)[keyof typeof ThemeName];

export interface HealthStatus {
  status: 'ok';
  version: string;
  database: 'ok' | 'error';
  time: string;
}
