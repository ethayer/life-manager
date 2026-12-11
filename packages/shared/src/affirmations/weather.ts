import { Weather } from '../vocabulary.js';

/** At or above this (°C, about 84°F) it counts as hot. */
export const HOT_C = 29;
/** At or below this (°C, about 37°F) it counts as cold. */
export const COLD_C = 3;

/** One reading from the forecast: a WMO weather code and the temperature. */
export interface WeatherReading {
  /** WMO code, as Open-Meteo gives it. */
  code: number;
  tempC: number;
}

/**
 * What a reading means for kind words. WMO codes: 0–1 clear, 2–3 and fog
 * (45, 48) cloudy, drizzle, rain, showers and storms rain, snow and snow
 * showers snow.
 */
export function weatherFrom({ code, tempC }: WeatherReading): Weather[] {
  const out: Weather[] = [];
  if (code <= 1) out.push(Weather.Clear);
  else if (code <= 3 || code === 45 || code === 48) out.push(Weather.Cloudy);
  else if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    out.push(Weather.Snow);
  else if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    code >= 95
  )
    out.push(Weather.Rain);
  if (tempC >= HOT_C) out.push(Weather.Hot);
  if (tempC <= COLD_C) out.push(Weather.Cold);
  return out;
}
