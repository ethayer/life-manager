import type {
  AffirmationBucket,
  AffirmationConditions,
  DayState,
  Season,
  TimeOfDay,
  Weather,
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

export const WEATHER: { value: Weather; label: string }[] = [
  { value: 'clear', label: 'Sunny or clear' },
  { value: 'cloudy', label: 'Cloudy' },
  { value: 'rain', label: 'Rain' },
  { value: 'snow', label: 'Snow' },
  { value: 'hot', label: 'Hot' },
  { value: 'cold', label: 'Cold' },
];

const WHEN_WEATHER: Record<Weather, string> = {
  clear: 'it’s sunny or clear',
  cloudy: 'it’s cloudy',
  rain: 'it’s raining',
  snow: 'it’s snowing',
  hot: 'it’s hot',
  cold: 'it’s cold',
};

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

const WHEN_TIME: Record<TimeOfDay, string> = {
  morning: 'in the morning',
  afternoon: 'in the afternoon',
  evening: 'in the evening',
  lateNight: 'late at night',
};

const WHEN_DAY: Record<DayState, string> = {
  nothingPlanned: 'nothing is planned',
  light: 'it’s a light day',
  full: 'it’s a full day',
  notStarted: 'you haven’t started yet',
  underWay: 'the day is under way',
  overHalfway: 'you’re over halfway',
  lastFew: 'one or two things are left',
  allDone: 'everything is done',
};

const DAY_NAMES = [
  'Sundays',
  'Mondays',
  'Tuesdays',
  'Wednesdays',
  'Thursdays',
  'Fridays',
  'Saturdays',
];

/** "a, b or c" */
const either = (words: string[]) =>
  words.length < 2
    ? (words[0] ?? '')
    : `${words.slice(0, -1).join(', ')} or ${words.at(-1)}`;

/** "a, b and c" */
const all = (words: string[]) =>
  words.length < 2
    ? (words[0] ?? '')
    : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

/**
 * A phrase's rules as a plain sentence: "Shows in the morning on weekdays,
 * when the day is under way and something is overdue."
 */
export function describeWhen(
  c: AffirmationConditions,
  categoryName: (id: string) => string | undefined,
): string {
  const parts: string[] = [];
  if (c.timesOfDay?.length)
    parts.push(either(c.timesOfDay.map((t) => WHEN_TIME[t])));
  if (c.days?.length) {
    const label = daysLabel(c.days);
    parts.push(
      label === 'Weekdays' || label === 'Weekends'
        ? `on ${label.toLowerCase()}`
        : `on ${either(DAYS.filter((d) => c.days!.includes(d.value)).map((d) => DAY_NAMES[d.value]!))}`,
    );
  }
  if (c.seasons?.length)
    parts.push(
      `in ${either(labels(SEASONS, c.seasons).toLowerCase().split(' or '))}`,
    );
  const names = (c.categoryIds ?? []).map(categoryName).filter(Boolean);
  if (names.length) parts.push(`in ${either(names as string[])}`);

  const whens: string[] = [];
  if (c.weather?.length)
    whens.push(either(c.weather.map((w) => WHEN_WEATHER[w])));
  if (c.dayStates?.length)
    whens.push(either(c.dayStates.map((d) => WHEN_DAY[d])));
  if (c.overdue === true) whens.push('something is overdue');
  if (c.overdue === false) whens.push('nothing is overdue');
  if (c.showingUp) whens.push('you’ve shown up a few days in a row');
  if (whens.length) parts.push(`when ${all(whens)}`);
  if (c.movedOn) parts.push('after you’ve let something go today');

  return parts.length
    ? `Shows ${parts.join(', ')}.`
    : 'Shows any time, wherever its kind fits.';
}
