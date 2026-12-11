import type {
  AffirmationBucket,
  AffirmationConditions,
  DayState,
  Season,
  TimeOfDay,
} from '@sage/shared';

/** Each kind of phrase, in the order the phrases page lists them. */
export const KINDS: {
  value: AffirmationBucket;
  label: string;
  hint: string;
}[] = [
  { value: 'greeting', label: 'Greetings', hint: 'The title on Today' },
  {
    value: 'encouragement',
    label: 'Encouragement',
    hint: 'Today’s kind line, tasks, categories and goals',
  },
  { value: 'reminder', label: 'Gentle reminders', hint: 'Today’s kind line' },
  {
    value: 'rest',
    label: 'Rest',
    hint: 'Today’s kind line, empty lists and the evening',
  },
  {
    value: 'celebration',
    label: 'Celebration',
    hint: 'When everything is done, and after a check-off',
  },
  {
    value: 'lettingGo',
    label: 'Letting go',
    hint: 'After moving something to Tomorrow or On Hold',
  },
  {
    value: 'welcomeBack',
    label: 'Welcome back',
    hint: 'The first visit after a few days away',
  },
];

/** One kind, as a single phrase (for the Kind select). */
export const KIND_ONE: Record<AffirmationBucket, string> = {
  greeting: 'Greeting',
  encouragement: 'Encouragement',
  reminder: 'Gentle reminder',
  rest: 'Rest',
  celebration: 'Celebration',
  lettingGo: 'Letting go',
  welcomeBack: 'Welcome back',
};

export const TIMES: { value: TimeOfDay; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'lateNight', label: 'Late night' },
];

/** Monday first; values are 0 = Sunday … 6 = Saturday. */
export const DAYS: { value: number; label: string }[] = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
];
export const WEEKDAYS = [1, 2, 3, 4, 5];
export const WEEKEND = [0, 6];

export const DAY_STATES: { value: DayState; label: string }[] = [
  { value: 'nothingPlanned', label: 'Nothing planned' },
  { value: 'light', label: 'Light day' },
  { value: 'full', label: 'Full day' },
  { value: 'notStarted', label: 'Not started yet' },
  { value: 'underWay', label: 'Under way' },
  { value: 'overHalfway', label: 'Over halfway' },
  { value: 'lastFew', label: 'Last one or two' },
  { value: 'allDone', label: 'All done' },
];

export const SEASONS: { value: Season; label: string }[] = [
  { value: 'spring', label: 'Spring' },
  { value: 'summer', label: 'Summer' },
  { value: 'autumn', label: 'Autumn' },
  { value: 'winter', label: 'Winter' },
];

const sameSet = (a: number[], b: number[]) =>
  a.length === b.length && b.every((x) => a.includes(x));

function daysLabel(days: number[]) {
  if (sameSet(days, WEEKDAYS)) return 'Weekdays';
  if (sameSet(days, WEEKEND)) return 'Weekends';
  return DAYS.filter((d) => days.includes(d.value))
    .map((d) => d.label)
    .join(', ');
}

const labels = <T>(list: { value: T; label: string }[], chosen?: T[]) =>
  list
    .filter((o) => chosen?.includes(o.value))
    .map((o) => o.label)
    .join(' or ');

/** A phrase's rules as one quiet line: "Evening · Weekends · All done". */
export function describeConditions(
  c: AffirmationConditions,
  categoryName: (id: string) => string | undefined,
): string {
  const parts = [
    labels(TIMES, c.timesOfDay),
    c.days?.length ? daysLabel(c.days) : '',
    labels(DAY_STATES, c.dayStates),
    labels(SEASONS, c.seasons),
    (c.categoryIds ?? []).map(categoryName).filter(Boolean).join(' or '),
    c.overdue === true ? 'Something overdue' : '',
    c.overdue === false ? 'Nothing overdue' : '',
    c.movedOn ? 'After letting something go' : '',
    c.showingUp ? 'A run of good days' : '',
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Any time';
}
