import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { type WeatherPlace, type WeatherView, weatherFrom } from '@sage/shared';
import { DataSource } from 'typeorm';
import {
  Household,
  type WeatherReadingRow,
} from '../households/household.entity.js';

const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING = 'https://geocoding-api.open-meteo.com/v1/search';
/** A reading older than this is fetched again. */
const REFRESH_MS = 30 * 60_000;
/** A reading older than this is too old to trust, so no weather. */
const STALE_MS = 3 * 60 * 60_000;
/** After a failed fetch, wait this long before trying that place again. */
const RETRY_MS = 10 * 60_000;
const TIMEOUT_MS = 5_000;

/**
 * The weather where each household lives, from Open-Meteo (free, no key).
 * Fetched at most every half hour per household, whoever asks, and the
 * last reading is kept in the database.
 */
@Injectable()
export class WeatherService {
  private readonly log = new Logger(WeatherService.name);
  private readonly failedAt = new Map<string, number>();
  private readonly inflight = new Map<string, Promise<void>>();

  constructor(@InjectDataSource() private readonly db: DataSource) {}

  private get repo() {
    return this.db.getRepository(Household);
  }

  async view(householdId: string): Promise<WeatherView> {
    const household = await this.repo.findOneByOrFail({ id: householdId });
    const place = household.weatherPlace ?? null;
    let reading = household.weatherReading ?? null;
    if (place && this.due(householdId, reading)) {
      reading = (await this.refresh(household, place)) ?? reading;
    }
    const fresh =
      !!place &&
      !!reading &&
      Date.now() - new Date(reading.at).getTime() < STALE_MS;
    return {
      place,
      weather: fresh ? weatherFrom(reading!) : [],
      tempC: fresh ? reading!.tempC : null,
      at: fresh ? reading!.at : null,
    };
  }

  /** A new place starts fresh: the old place's reading is dropped. */
  async setPlace(
    householdId: string,
    place: WeatherPlace | null,
  ): Promise<WeatherView> {
    await this.repo.update(householdId, {
      weatherPlace: place,
      weatherReading: null,
    });
    this.failedAt.delete(householdId);
    return this.view(householdId);
  }

  /** Towns matching a name or postcode, for a Manager to pick from. */
  async places(query: string): Promise<WeatherPlace[]> {
    const q = query.trim();
    if (q.length < 2) return [];
    const url = new URL(GEOCODING);
    url.searchParams.set('name', q);
    url.searchParams.set('count', '6');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');
    const body = (await this.getJson(url)) as {
      results?: {
        name: string;
        latitude: number;
        longitude: number;
        admin1?: string;
        country?: string;
      }[];
    } | null;
    return (body?.results ?? []).map((r) => ({
      name: r.name.slice(0, 120),
      detail: [r.admin1, r.country].filter(Boolean).join(', ').slice(0, 200),
      latitude: r.latitude,
      longitude: r.longitude,
    }));
  }

  private due(householdId: string, reading: WeatherReadingRow | null) {
    const failed = this.failedAt.get(householdId);
    if (failed && Date.now() - failed < RETRY_MS) return false;
    return !reading || Date.now() - new Date(reading.at).getTime() > REFRESH_MS;
  }

  private async refresh(
    household: Household,
    place: WeatherPlace,
  ): Promise<WeatherReadingRow | null> {
    // Devices asking at once share one fetch.
    let pending = this.inflight.get(household.id);
    if (!pending) {
      pending = this.fetchReading(household.id, place).finally(() =>
        this.inflight.delete(household.id),
      );
      this.inflight.set(household.id, pending);
    }
    await pending;
    const after = await this.repo.findOneBy({ id: household.id });
    return after?.weatherReading ?? null;
  }

  private async fetchReading(householdId: string, place: WeatherPlace) {
    const url = new URL(FORECAST);
    url.searchParams.set('latitude', place.latitude.toFixed(3));
    url.searchParams.set('longitude', place.longitude.toFixed(3));
    url.searchParams.set('current', 'temperature_2m,weather_code');
    const body = (await this.getJson(url)) as {
      current?: { temperature_2m?: number; weather_code?: number };
    } | null;
    const code = body?.current?.weather_code;
    const tempC = body?.current?.temperature_2m;
    if (typeof code !== 'number' || typeof tempC !== 'number') {
      this.failedAt.set(householdId, Date.now());
      return;
    }
    this.failedAt.delete(householdId);
    await this.repo.update(householdId, {
      weatherReading: { code, tempC, at: new Date().toISOString() },
    });
  }

  private async getJson(url: URL): Promise<unknown> {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) {
        this.log.warn(`Open-Meteo answered ${res.status}`);
        return null;
      }
      return await res.json();
    } catch (err) {
      this.log.warn(`Open-Meteo didn't answer: ${String(err)}`);
      return null;
    }
  }
}
