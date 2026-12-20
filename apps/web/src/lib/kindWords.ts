import {
  type AffirmationLevel,
  type AffirmationPick,
  AWAY_DAYS_MIN,
  daysBetween,
  type AffirmationRow,
  buildMoment,
  dateInZone,
  type Moment,
  pickAffirmation,
  type Placement,
  placementShows,
  streakDays,
  TimeOfDay,
  todayView,
  zonedInstant,
} from '@sage/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { useDevice, useNow } from './device';
import { movedOnToday } from './movedOn';
import { useClaim, usePageClaim } from './pageClaims';
import { useWeather } from './weather';
import { useCompletionsSince, useTasks } from './useTaskData';

const LAST = 'sage.kindWords.last.';
/** Lines a spot remembers, so it doesn't repeat itself day after day. */
const RECENT = 5;

/** How many places kind words show up for this person. */
export function useAffirmationLevel(): AffirmationLevel {
  return useDevice().user.affirmationLevel ?? 'few';
}

/** Your phrases and the household's, kept on this device. */
export function useAffirmations(): AffirmationRow[] | undefined {
  const { db } = useDevice();
  return useLiveQuery(() => db.affirmations.toArray(), [db]);
}

/**
 * Everything the rules can ask about right now, from this device's own
 * copy, so it follows each check-off as it happens, offline too.
 */
export function useMoment(categoryId: string | null = null): Moment | null {
  const { user } = useDevice();
  const now = useNow();
  const tasks = useTasks();
  const today = dateInZone(user.timezone, now);
  const startOfDay = useMemo(
    () => zonedInstant(today, '00:00', user.timezone),
    [today, user.timezone],
  );
  // Completions are kept for 60 days, enough for a run of days.
  const from = useMemo(
    () => new Date(startOfDay.getTime() - 60 * 86_400_000).toISOString(),
    [startOfDay],
  );
  const completions = useCompletionsSince(from);
  const weather = useWeather(user.householdId);

  return useMemo(() => {
    if (!tasks || !completions) return null;
    const dayStart = startOfDay.toISOString();
    const known = new Set(tasks.map((t) => t.id));
    const view = todayView(tasks, today, now);
    const done = completions.filter(
      (c) => c.completedAt >= dayStart && known.has(c.taskId),
    ).length;
    return buildMoment({
      timeZone: user.timezone,
      now,
      done,
      left: view.today.length + view.stillWaiting.length,
      overdue: view.stillWaiting.length > 0,
      movedOn: movedOnToday(today),
      streak: streakDays(
        completions.map((c) =>
          dateInZone(user.timezone, new Date(c.completedAt)),
        ),
        today,
      ),
      categoryId,
      name: user.displayName.split(/\s+/)[0] ?? '',
      weather,
    });
  }, [tasks, completions, startOfDay, today, now, user, categoryId, weather]);
}

interface Last {
  key: string;
  id: string;
  recent: string[];
}

function readLast(placement: string): Last | null {
  try {
    return JSON.parse(localStorage.getItem(LAST + placement) ?? 'null');
  } catch {
    return null;
  }
}

function writeLast(placement: string, last: Last) {
  try {
    localStorage.setItem(LAST + placement, JSON.stringify(last));
  } catch {
    // Nothing to remember with; picks are still steady for the day.
  }
}

/**
 * One kind line for a spot, or null when this person's level hides that
 * spot or nothing fits. A spot keeps its line until the time of day or
 * how the day is going moves on; a seed (a task id) keeps it per thing.
 */
export function useKindWords(
  placement: Placement,
  options: KindOptions = {},
): string | null {
  return useKindPick(placement, options)?.text ?? null;
}

interface KindOptions {
  seed?: string;
  categoryId?: string | null;
}

/** Like useKindWords, with the phrase's icon too, for cards and toasts. */
export function useKindPick(
  placement: Placement,
  options: KindOptions = {},
): AffirmationPick | null {
  const level = useAffirmationLevel();
  const phrases = useAffirmations();
  const moment = useMoment(options.categoryId ?? null);
  const { seed } = options;
  // Never the same phrase as a spot higher on the screen.
  const { skip, claim } = usePageClaim();
  const skipKey = skip.join(',');

  const pick = useMemo(() => {
    if (!placementShows(placement, level) || !phrases || !moment) return null;
    const skip = skipKey ? skipKey.split(',') : [];
    if (seed)
      return pickAffirmation(phrases, moment, placement, {
        seed,
        recent: skip,
      });
    // Spots without a seed remember their last few lines on this device,
    // so tomorrow's is a different one.
    const key = [
      moment.date,
      moment.timeOfDay,
      moment.dayStates.join(','),
    ].join('|');
    const last = readLast(placement);
    const recent = last?.recent ?? [];
    const pick = pickAffirmation(phrases, moment, placement, {
      recent: [...(last?.key === key ? recent.slice(1) : recent), ...skip],
    });
    if (pick && last?.key !== key) {
      writeLast(placement, {
        key,
        id: pick.id,
        recent: [pick.id, ...recent.filter((id) => id !== pick.id)].slice(
          0,
          RECENT,
        ),
      });
    }
    return pick;
  }, [placement, level, phrases, moment, seed, skipKey]);
  useClaim(claim, pick?.id ?? null);
  return pick;
}

/** The plain greeting, used when kind words are off or none fit. */
export function plainGreeting(moment: Moment | null): string {
  const name = moment?.name ? `, ${moment.name}` : '';
  switch (moment?.timeOfDay) {
    case TimeOfDay.Morning:
      return `Good morning${name}`;
    case TimeOfDay.Afternoon:
      return `Good afternoon${name}`;
    case TimeOfDay.Evening:
      return `Good evening${name}`;
    default:
      return `Hello${name}`;
  }
}

const LAST_OPENED = 'sage.kindWords.lastOpened';
const WELCOME_BACK = 'sage.kindWords.welcomeBack';

/**
 * True on the day you come back after a few days away. Notes today as
 * the last day Sage was opened.
 */
export function useWelcomeBack(today: string): boolean {
  const [back] = useState(() => {
    try {
      const last = localStorage.getItem(LAST_OPENED);
      localStorage.setItem(LAST_OPENED, today);
      if (last && last < today && daysBetween(last, today) >= AWAY_DAYS_MIN) {
        localStorage.setItem(WELCOME_BACK, today);
      }
      return localStorage.getItem(WELCOME_BACK) === today;
    } catch {
      return false;
    }
  });
  return back;
}

const TOASTS = 'sage.kindWords.toasts.';

/** Takes one of a spot's toasts for the day, if any are left. */
export function takeToast(placement: Placement, date: string, cap: number) {
  try {
    const raw = JSON.parse(localStorage.getItem(TOASTS + placement) ?? 'null');
    const used = raw?.date === date ? (raw.count as number) : 0;
    if (used >= cap) return false;
    localStorage.setItem(
      TOASTS + placement,
      JSON.stringify({ date, count: used + 1 }),
    );
    return true;
  } catch {
    return false;
  }
}
