import { describe, expect, it } from 'vitest';
import { buildMoment } from './moment.js';
import { matches } from './pick.js';
import { weatherFrom } from './weather.js';

describe('weatherFrom', () => {
  it('reads the sky from the WMO code', () => {
    expect(weatherFrom({ code: 0, tempC: 15 })).toEqual(['clear']);
    expect(weatherFrom({ code: 3, tempC: 15 })).toEqual(['cloudy']);
    expect(weatherFrom({ code: 45, tempC: 15 })).toEqual(['cloudy']);
    expect(weatherFrom({ code: 61, tempC: 15 })).toEqual(['rain']);
    expect(weatherFrom({ code: 95, tempC: 15 })).toEqual(['rain']);
    expect(weatherFrom({ code: 73, tempC: -4 })).toEqual(['snow', 'cold']);
  });

  it('adds hot and cold from the temperature', () => {
    expect(weatherFrom({ code: 0, tempC: 32 })).toEqual(['clear', 'hot']);
    expect(weatherFrom({ code: 2, tempC: 1 })).toEqual(['cloudy', 'cold']);
  });
});

describe('weather rules', () => {
  const at = (weather: ReturnType<typeof weatherFrom>) =>
    buildMoment({ timeZone: 'UTC', done: 0, left: 3, name: 'Erik', weather });

  it('fit when any chosen weather is outside', () => {
    const p = { text: 'Go slow', conditions: { weather: ['rain' as const] } };
    expect(matches(p, at(['rain', 'cold']))).toBe(true);
    expect(matches(p, at(['clear']))).toBe(false);
  });

  it('never fit when the weather is unknown', () => {
    const p = { text: 'Go slow', conditions: { weather: ['rain' as const] } };
    expect(matches(p, at([]))).toBe(false);
    expect(matches({ text: 'Hi', conditions: {} }, at([]))).toBe(true);
  });
});
