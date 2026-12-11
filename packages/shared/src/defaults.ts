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
}

const morning: AffirmationConditions = { timesOfDay: ['morning'] };

/** A first set in each bucket, written to be kind and plain. */
export const DEFAULT_AFFIRMATIONS: ReadonlyArray<DefaultAffirmation> = [
  {
    key: 'greeting.morning',
    bucket: 'greeting',
    text: 'Good morning',
    conditions: morning,
  },
  {
    key: 'greeting.freshStart',
    bucket: 'greeting',
    text: 'A fresh start',
    conditions: morning,
  },
  {
    key: 'greeting.afternoon',
    bucket: 'greeting',
    text: 'Good afternoon',
    conditions: { timesOfDay: ['afternoon'] },
  },
  {
    key: 'greeting.evening',
    bucket: 'greeting',
    text: 'Good evening',
    conditions: { timesOfDay: ['evening'] },
  },
  {
    key: 'greeting.lateNight',
    bucket: 'greeting',
    text: 'Still up? Go gently',
    conditions: { timesOfDay: ['lateNight'] },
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
    key: 'reminder.stillWaiting',
    bucket: 'reminder',
    text: 'A few things are still waiting, whenever you’re ready.',
  },
  {
    key: 'reminder.water',
    bucket: 'reminder',
    text: 'Drink some water and take a breath.',
  },
];
