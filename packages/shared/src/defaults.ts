import type { AffirmationBucket, Season, TimeOfDay } from './vocabulary.js';

/** Copied into a new household so every one can be edited or deleted. */
export const DEFAULT_CATEGORIES: ReadonlyArray<{
  name: string;
  icon: string;
  color: string;
}> = [
  { name: 'Home', icon: 'House', color: '#7A9677' },
  { name: 'Health', icon: 'Heartbeat', color: '#DAA99B' },
  { name: 'Work', icon: 'Briefcase', color: '#91AFB0' },
  { name: 'Money', icon: 'Coins', color: '#D7B781' },
  { name: 'People', icon: 'UsersThree', color: '#DAA99B' },
  { name: 'Errands', icon: 'ShoppingBag', color: '#91AFB0' },
  { name: 'Self', icon: 'Flower', color: '#7A9677' },
];

interface DefaultAffirmation {
  bucket: AffirmationBucket;
  text: string;
  timesOfDay?: TimeOfDay[];
  seasons?: Season[];
}

/** A first set in each bucket, written to be kind and plain. */
export const DEFAULT_AFFIRMATIONS: ReadonlyArray<DefaultAffirmation> = [
  { bucket: 'greeting', text: 'Good morning', timesOfDay: ['morning'] },
  { bucket: 'greeting', text: 'A fresh start', timesOfDay: ['morning'] },
  { bucket: 'greeting', text: 'Good afternoon', timesOfDay: ['afternoon'] },
  { bucket: 'greeting', text: 'Good evening', timesOfDay: ['evening'] },
  {
    bucket: 'greeting',
    text: 'Still up? Go gently',
    timesOfDay: ['lateNight'],
  },
  { bucket: 'encouragement', text: 'One small step is still a step.' },
  { bucket: 'encouragement', text: 'You don’t have to do everything today.' },
  {
    bucket: 'encouragement',
    text: 'Start with the easiest thing. Momentum is kind.',
  },
  { bucket: 'rest', text: 'Rest is part of the work.' },
  {
    bucket: 'rest',
    text: 'That’s enough for today.',
    timesOfDay: ['evening', 'lateNight'],
  },
  { bucket: 'rest', text: 'The list will still be here tomorrow.' },
  { bucket: 'celebration', text: 'Everything’s done. Enjoy the quiet.' },
  { bucket: 'celebration', text: 'Look at what you finished today.' },
  {
    bucket: 'reminder',
    text: 'A few things are still waiting, whenever you’re ready.',
  },
  { bucket: 'reminder', text: 'Drink some water and take a breath.' },
];
