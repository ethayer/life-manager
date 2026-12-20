import type { AffirmationConditions } from './schemas/affirmations.js';
import type { AffirmationBucket } from './vocabulary.js';

/** Copied into a new household so every one can be edited or deleted. */
export const DEFAULT_CATEGORIES: ReadonlyArray<{
  name: string;
  icon: string;
}> = [
  { name: 'Home', icon: 'House' },
  { name: 'Health', icon: 'Heart' },
  { name: 'Work', icon: 'Briefcase' },
  { name: 'Money', icon: 'Coins' },
  { name: 'People', icon: 'Users' },
  { name: 'Errands', icon: 'Basket' },
  { name: 'Self', icon: 'Leaf' },
];

export interface DefaultAffirmation {
  /** Stable name, so a deleted default can be brought back. */
  key: string;
  bucket: AffirmationBucket;
  text: string;
  conditions?: AffirmationConditions;
  /** Phosphor icon name; none means the leaf. */
  icon?: string;
}

/**
 * The starting phrases every household gets, written to be kind and plain.
 * Agreed with Erik on 2026-12-11. A new key here reaches existing
 * households on the server's next start; edited phrases are left alone.
 * Greetings show exactly as written: put {name} where the name should go.
 */
export const DEFAULT_AFFIRMATIONS: ReadonlyArray<DefaultAffirmation> = [
  {
    key: 'greeting.morning',
    bucket: 'greeting',
    text: 'Good morning, {name}',
    conditions: { timesOfDay: ['morning'] },
  },
  {
    key: 'greeting.freshStart',
    bucket: 'greeting',
    text: 'A fresh start, {name}',
    conditions: { timesOfDay: ['morning'] },
  },
  {
    key: 'greeting.afternoon',
    bucket: 'greeting',
    text: 'Good afternoon, {name}',
    conditions: { timesOfDay: ['afternoon'] },
  },
  {
    key: 'greeting.evening',
    bucket: 'greeting',
    text: 'Good evening, {name}',
    conditions: { timesOfDay: ['evening'] },
  },
  {
    key: 'greeting.lateNight',
    bucket: 'greeting',
    text: 'Still up, {name}? Go gently',
    conditions: { timesOfDay: ['lateNight'] },
  },
  {
    key: 'greeting.takeItSlowly',
    bucket: 'greeting',
    text: 'Morning, {name}. Take it slowly',
    conditions: { timesOfDay: ['morning'] },
  },
  {
    key: 'greeting.weekend',
    bucket: 'greeting',
    text: 'Welcome to the weekend, {name}',
    conditions: { timesOfDay: ['morning'], days: [0, 6] },
  },
  {
    key: 'greeting.quietWeek',
    bucket: 'greeting',
    text: 'A quiet start to the week, {name}',
    conditions: { timesOfDay: ['morning'], days: [1] },
  },
  {
    key: 'greeting.helloAgain',
    bucket: 'greeting',
    text: 'Hello again, {name}',
    conditions: { timesOfDay: ['afternoon'] },
  },
  {
    key: 'greeting.calmEvening',
    bucket: 'greeting',
    text: 'A calm evening, {name}',
    conditions: { timesOfDay: ['evening'] },
  },
  {
    key: 'encouragement.smallStep',
    bucket: 'encouragement',
    text: 'One small step is still a step.',
  },
  {
    key: 'encouragement.notEverything',
    bucket: 'encouragement',
    text: 'You don’t have to do everything today.',
  },
  {
    key: 'encouragement.easiestThing',
    bucket: 'encouragement',
    text: 'Start with the easiest thing. Momentum is kind.',
  },
  {
    key: 'encouragement.oneThing',
    bucket: 'encouragement',
    text: 'One thing at a time is enough.',
  },
  {
    key: 'encouragement.forward',
    bucket: 'encouragement',
    text: 'Small steps still move you forward.',
  },
  {
    key: 'encouragement.progress',
    bucket: 'encouragement',
    text: 'Progress, not perfection.',
  },
  {
    key: 'encouragement.beginEasiest',
    bucket: 'encouragement',
    text: 'Begin wherever feels easiest.',
    conditions: { dayStates: ['notStarted'] },
  },
  {
    key: 'encouragement.started',
    bucket: 'encouragement',
    text: 'You’ve already started. That’s the hardest part.',
    conditions: { dayStates: ['underWay'] },
  },
  {
    key: 'encouragement.halfway',
    bucket: 'encouragement',
    text: 'More than halfway. Keep a gentle pace.',
    conditions: { dayStates: ['overHalfway'] },
  },
  {
    key: 'encouragement.justLeft',
    bucket: 'encouragement',
    text: 'Just {left} left. No rush.',
    conditions: { dayStates: ['lastFew'] },
  },
  {
    key: 'encouragement.fullDay',
    bucket: 'encouragement',
    text: 'A full day. Pick one thing and begin there.',
    conditions: { dayStates: ['full', 'notStarted'] },
  },
  {
    key: 'encouragement.lightDay',
    bucket: 'encouragement',
    text: 'A light day. Room to breathe.',
    conditions: { dayStates: ['light'] },
  },
  {
    key: 'encouragement.showingUp',
    bucket: 'encouragement',
    text: '{days} in a row. Showing up counts.',
    conditions: { showingUp: true },
  },
  {
    key: 'encouragement.monday',
    bucket: 'encouragement',
    text: 'Mondays can start slowly.',
    conditions: { timesOfDay: ['morning'], days: [1] },
  },
  {
    key: 'encouragement.afternoonWork',
    bucket: 'encouragement',
    text: 'Afternoons are for steady, quiet work.',
    conditions: { timesOfDay: ['afternoon'], dayStates: ['underWay'] },
  },
  {
    key: 'reminder.stillWaiting',
    bucket: 'reminder',
    text: 'A few things are still waiting, whenever you’re ready.',
    conditions: { overdue: true },
  },
  {
    key: 'reminder.water',
    bucket: 'reminder',
    text: 'Drink some water and take a breath.',
  },
  {
    key: 'reminder.fromEarlier',
    bucket: 'reminder',
    text: 'Something from earlier is still here. It can wait a little longer.',
    conditions: { overdue: true },
  },
  {
    key: 'reminder.shoulders',
    bucket: 'reminder',
    text: 'Stretch your shoulders and soften your jaw.',
    conditions: { timesOfDay: ['afternoon'] },
  },
  {
    key: 'reminder.stepOutside',
    bucket: 'reminder',
    text: 'Step outside for a minute if you can.',
    conditions: { timesOfDay: ['afternoon'] },
  },
  {
    key: 'reminder.eaten',
    bucket: 'reminder',
    text: 'Have you eaten something good today?',
    conditions: { timesOfDay: ['afternoon'] },
  },
  {
    key: 'reminder.restEyes',
    bucket: 'reminder',
    text: 'Look up from the screen and rest your eyes.',
  },
  {
    key: 'reminder.shortWalk',
    bucket: 'reminder',
    text: 'A short walk can reset the day.',
    conditions: { days: [0, 6] },
  },
  {
    key: 'rest.partOfTheWork',
    bucket: 'rest',
    text: 'Rest is part of the work.',
  },
  {
    key: 'rest.enoughForToday',
    bucket: 'rest',
    text: 'That’s enough for today.',
    conditions: { timesOfDay: ['evening', 'lateNight'] },
  },
  {
    key: 'rest.stillHereTomorrow',
    bucket: 'rest',
    text: 'The list will still be here tomorrow.',
  },
  {
    key: 'rest.openDay',
    bucket: 'rest',
    text: 'Nothing planned. Enjoy the open day.',
    conditions: { dayStates: ['nothingPlanned'] },
  },
  {
    key: 'rest.slowingDown',
    bucket: 'rest',
    text: 'Evenings are for slowing down.',
    conditions: { timesOfDay: ['evening'] },
  },
  {
    key: 'rest.sleep',
    bucket: 'rest',
    text: 'It’s late. Tomorrow will be kinder after sleep.',
    conditions: { timesOfDay: ['lateNight'] },
  },
  {
    key: 'rest.slowWeekend',
    bucket: 'rest',
    text: 'Weekends are allowed to be slow.',
    conditions: { days: [0, 6] },
  },
  {
    key: 'rest.winter',
    bucket: 'rest',
    text: 'Winter is a season for rest, too.',
    conditions: { seasons: ['winter'] },
  },
  {
    key: 'rest.didEnough',
    bucket: 'rest',
    text: 'You did enough today.',
    conditions: { timesOfDay: ['evening'], dayStates: ['underWay'] },
  },
  {
    key: 'rest.putItDown',
    bucket: 'rest',
    text: 'Put the list down for tonight.',
    conditions: { timesOfDay: ['lateNight'] },
  },
  {
    key: 'celebration.enjoyTheQuiet',
    bucket: 'celebration',
    text: 'Everything’s done. Enjoy the quiet.',
  },
  {
    key: 'celebration.lookWhatYouFinished',
    bucket: 'celebration',
    text: 'Look at what you finished today.',
  },
  {
    key: 'celebration.nicelyHandled',
    bucket: 'celebration',
    text: 'Done. Nicely handled.',
  },
  { key: 'celebration.oneDown', bucket: 'celebration', text: 'One down.' },
  {
    key: 'celebration.beforeNoon',
    bucket: 'celebration',
    text: 'All done before noon. Enjoy the rest of the day.',
    conditions: { timesOfDay: ['morning'], dayStates: ['allDone'] },
  },
  {
    key: 'celebration.eveningYours',
    bucket: 'celebration',
    text: 'Everything’s done. The evening is yours.',
    conditions: { timesOfDay: ['evening'], dayStates: ['allDone'] },
  },
  {
    key: 'celebration.fullDayDone',
    bucket: 'celebration',
    text: 'A full day, all done. Rest well.',
    conditions: { dayStates: ['full', 'allDone'] },
  },
  {
    key: 'celebration.daysInARow',
    bucket: 'celebration',
    text: '{days} days in a row with something done.',
    conditions: { showingUp: true },
  },
  {
    key: 'celebration.smallKindness',
    bucket: 'celebration',
    text: 'Every check is a small kindness to yourself.',
  },
  {
    key: 'lettingGo.fineChoice',
    bucket: 'lettingGo',
    text: 'Moving it to tomorrow is a fine choice.',
  },
  {
    key: 'lettingGo.planning',
    bucket: 'lettingGo',
    text: 'Letting something wait is part of planning.',
  },
  {
    key: 'lettingGo.makesRoom',
    bucket: 'lettingGo',
    text: 'Setting it aside makes room for what matters today.',
  },
  {
    key: 'lettingGo.whenReady',
    bucket: 'lettingGo',
    text: 'It will be there when you’re ready.',
  },
  {
    key: 'lettingGo.goodCall',
    bucket: 'lettingGo',
    text: 'Good call. Today has enough in it.',
  },
  {
    key: 'welcomeBack.oneSmallThing',
    bucket: 'welcomeBack',
    text: 'Welcome back. Start with one small thing.',
  },
  {
    key: 'welcomeBack.noCatchingUp',
    bucket: 'welcomeBack',
    text: 'Good to see you again. No catching up needed.',
  },
  {
    key: 'welcomeBack.settleIn',
    bucket: 'welcomeBack',
    text: 'Welcome back. The list can wait while you settle in.',
  },
  {
    key: 'welcomeBack.oneDay',
    bucket: 'welcomeBack',
    text: 'You’re back. Take it one day at a time.',
  },

  // Weather (added 2026-12-11). These show only once a Manager sets the
  // household's place in Settings.
  {
    key: 'greeting.brightMorning',
    bucket: 'greeting',
    text: 'A bright morning, {name}',
    conditions: { timesOfDay: ['morning'], weather: ['clear'] },
    icon: 'Sun',
  },
  {
    key: 'encouragement.sunOut',
    bucket: 'encouragement',
    text: 'The sun’s out. A few minutes outside between things could be nice.',
    conditions: { weather: ['clear'], timesOfDay: ['morning', 'afternoon'] },
    icon: 'Sun',
  },
  {
    key: 'encouragement.greyDay',
    bucket: 'encouragement',
    text: 'A soft grey day. One thing at a time is plenty.',
    conditions: { weather: ['cloudy'] },
    icon: 'Cloud',
  },
  {
    key: 'rest.rainyDay',
    bucket: 'rest',
    text: 'A rainy day is a fine day to go slow.',
    conditions: { weather: ['rain'] },
    icon: 'CloudRain',
  },
  {
    key: 'encouragement.rainCozy',
    bucket: 'encouragement',
    text: 'Rain outside. Something small and cozy is a good place to start.',
    conditions: { weather: ['rain'] },
    icon: 'CloudRain',
  },
  {
    key: 'rest.snowQuiet',
    bucket: 'rest',
    text: 'Snow is falling. Let the day be quiet, too.',
    conditions: { weather: ['snow'] },
    icon: 'Snowflake',
  },
  {
    key: 'rest.hotDay',
    bucket: 'rest',
    text: 'It’s a hot one. Water, shade and an easy pace.',
    conditions: { weather: ['hot'] },
    icon: 'ThermometerHot',
  },
  {
    key: 'encouragement.coldDay',
    bucket: 'encouragement',
    text: 'Cold out there. A warm drink, then one small step.',
    conditions: { weather: ['cold'] },
    icon: 'ThermometerCold',
  },
];
