import {
  AffirmationBucket as B,
  AffirmationLevel,
  type AffirmationBucket,
  type AffirmationLevel as Level,
} from '../vocabulary.js';

/** Every spot in the app where a kind line can appear. */
export const Placement = {
  TodayGreeting: 'todayGreeting',
  TodayCard: 'todayCard',
  AllDone: 'allDone',
  EmptyList: 'emptyList',
  TodayMiddle: 'todayMiddle',
  IndexPage: 'indexPage',
  PageEnd: 'pageEnd',
  TaskDetail: 'taskDetail',
  CheckOffToast: 'checkOffToast',
  LetGoToast: 'letGoToast',
  CategoryHeader: 'categoryHeader',
  GoalHeader: 'goalHeader',
  TomorrowPreview: 'tomorrowPreview',
  TidyUp: 'tidyUp',
  WelcomeBack: 'welcomeBack',
} as const;
export type Placement = (typeof Placement)[keyof typeof Placement];

interface PlacementInfo {
  /** The calmer set shows with A few places; Many places shows both. */
  set: 'few' | 'many';
  buckets: readonly AffirmationBucket[];
}

export const PLACEMENTS: Record<Placement, PlacementInfo> = {
  todayGreeting: { set: 'few', buckets: [B.Greeting] },
  todayCard: { set: 'few', buckets: [B.Encouragement, B.Reminder, B.Rest] },
  allDone: { set: 'few', buckets: [B.Celebration] },
  emptyList: { set: 'few', buckets: [B.Rest, B.Encouragement] },
  todayMiddle: { set: 'many', buckets: [B.Encouragement, B.Rest] },
  indexPage: { set: 'many', buckets: [B.Encouragement, B.Reminder] },
  // Rest only, so it never repeats a card higher on the same page.
  pageEnd: { set: 'many', buckets: [B.Rest] },
  taskDetail: { set: 'many', buckets: [B.Encouragement] },
  checkOffToast: { set: 'many', buckets: [B.Celebration, B.Encouragement] },
  letGoToast: { set: 'many', buckets: [B.LettingGo] },
  categoryHeader: { set: 'many', buckets: [B.Encouragement] },
  goalHeader: { set: 'many', buckets: [B.Encouragement] },
  tomorrowPreview: { set: 'many', buckets: [B.Rest] },
  tidyUp: { set: 'many', buckets: [B.Rest] },
  welcomeBack: { set: 'many', buckets: [B.WelcomeBack] },
};

/** Kind check-off toasts a day, at most. */
export const CHECK_OFF_TOASTS_PER_DAY = 3;
/** Kind let-go toasts a day, at most. */
export const LET_GO_TOASTS_PER_DAY = 1;

/** Whether a spot shows kind words at this person's level. */
export function placementShows(placement: Placement, level: Level): boolean {
  if (level === AffirmationLevel.Off) return false;
  return level === AffirmationLevel.Many || PLACEMENTS[placement].set === 'few';
}
