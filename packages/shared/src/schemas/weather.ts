import { z } from 'zod';
import { WEATHERS } from '../vocabulary.js';

/** Where the household's weather comes from: a town, found by name. */
export const weatherPlaceSchema = z.object({
  name: z.string().trim().min(1).max(120),
  /** Region and country, to tell places apart ("Illinois, United States"). */
  detail: z.string().max(200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
export type WeatherPlace = z.infer<typeof weatherPlaceSchema>;

/** Set the household's place, or null to stop using weather. */
export const weatherPlaceUpdateSchema = z.object({
  place: weatherPlaceSchema.nullable(),
});
export type WeatherPlaceUpdate = z.infer<typeof weatherPlaceUpdateSchema>;

/** What it's like outside for your household right now. */
export const weatherViewSchema = z.object({
  place: weatherPlaceSchema.nullable(),
  /** Empty when there's no place or no recent reading. */
  weather: z.array(z.enum(WEATHERS)),
  tempC: z.number().nullable(),
  /** When the reading was taken. */
  at: z.iso.datetime().nullable(),
});
export type WeatherView = z.infer<typeof weatherViewSchema>;
