import type { Weather, WeatherView } from '@sage/shared';
import { useEffect, useSyncExternalStore } from 'react';
import { api } from './api';

const KEY = 'sage.weather';
/** Ask the server again this often; it fetches at most every half hour. */
const EVERY_MS = 30 * 60_000;
/** Older than this, a kept reading no longer counts (long offline). */
const STALE_MS = 3 * 60 * 60_000;

interface Kept {
  householdId: string;
  view: WeatherView;
}

let kept: Kept | null = read();
let started: string | null = null;
const listeners = new Set<() => void>();

function read(): Kept | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

function keep(next: Kept) {
  kept = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Still in memory for this visit.
  }
  for (const listen of listeners) listen();
}

/** Ask the server for the household's weather now. */
export async function refreshWeather(householdId: string) {
  try {
    keep({ householdId, view: await api<WeatherView>('/weather') });
  } catch {
    // Offline or the server is busy: the kept reading stands for now.
  }
}

/** After a Manager changes the place, everyone here sees it at once. */
export function keepWeather(householdId: string, view: WeatherView) {
  keep({ householdId, view });
}

function start(householdId: string) {
  if (started === householdId) return;
  started = householdId;
  void refreshWeather(householdId);
  window.setInterval(() => {
    if (document.visibilityState === 'visible')
      void refreshWeather(householdId);
  }, EVERY_MS);
}

const subscribe = (listen: () => void) => {
  listeners.add(listen);
  return () => listeners.delete(listen);
};

/** The household's weather view, as last heard (null before the first). */
export function useWeatherView(householdId: string): WeatherView | null {
  useEffect(() => start(householdId), [householdId]);
  const now = useSyncExternalStore(subscribe, () => kept);
  return now?.householdId === householdId ? now.view : null;
}

/** What it's like outside now, for kind words; empty when unknown. */
export function useWeather(householdId: string): Weather[] {
  const view = useWeatherView(householdId);
  if (!view?.at || view.tempC === null) return NONE;
  if (Date.now() - new Date(view.at).getTime() > STALE_MS) return NONE;
  return view.weather;
}

const NONE: Weather[] = [];
