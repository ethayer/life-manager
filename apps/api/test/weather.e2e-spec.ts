import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';

process.env.DATABASE_PATH = ':memory:';
process.env.SETUP_CODE = 'ABCD-2345';
delete process.env.SMTP_HOST;
const { AppModule } = await import('../src/app.module.js');
const { configureApp } = await import('../src/app.setup.js');

type Cookie = string[];

const CHICAGO = {
  name: 'Chicago',
  detail: 'Illinois, United States',
  latitude: 41.85,
  longitude: -87.65,
};

describe('Weather (e2e)', () => {
  let app: INestApplication<App>;
  let erik: Cookie;
  const http = () => request(app.getHttpServer());
  const calls: string[] = [];

  beforeEach(async () => {
    calls.length = 0;
    // Open-Meteo, answered here: rain at 2°C, and one town by name.
    vi.stubGlobal('fetch', async (url: URL) => {
      calls.push(String(url));
      const body = String(url).includes('geocoding')
        ? {
            results: [
              {
                name: 'Chicago',
                latitude: 41.85,
                longitude: -87.65,
                admin1: 'Illinois',
                country: 'United States',
              },
            ],
          }
        : { current: { weather_code: 61, temperature_2m: 2 } };
      return new Response(JSON.stringify(body), {
        headers: { 'Content-Type': 'application/json' },
      });
    });
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = configureApp(moduleRef.createNestApplication());
    await app.init();
    const res = await http()
      .post('/api/setup')
      .send({
        code: 'ABCD-2345',
        displayName: 'Erik',
        email: 'erik@example.com',
        password: 'a calm morning',
      })
      .expect(201);
    erik = res.headers['set-cookie'] as unknown as Cookie;
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    await app.close();
  });

  it('stays quiet until a place is chosen', async () => {
    const res = await http()
      .get('/api/weather')
      .set('Cookie', erik)
      .expect(200);
    expect(res.body).toEqual({
      place: null,
      weather: [],
      tempC: null,
      at: null,
    });
    expect(calls).toEqual([]);
  });

  it('finds towns, and reads the weather once a place is set', async () => {
    const found = await http()
      .get('/api/weather/places?q=Chicago')
      .set('Cookie', erik)
      .expect(200);
    expect(found.body).toEqual([CHICAGO]);

    const set = await http()
      .put('/api/weather/place')
      .set('Cookie', erik)
      .send({ place: CHICAGO })
      .expect(200);
    expect(set.body.place).toEqual(CHICAGO);
    expect(set.body.weather).toEqual(['rain', 'cold']);
    expect(set.body.tempC).toBe(2);

    // Kept for half an hour: asking again doesn't fetch again.
    const forecasts = () => calls.filter((c) => c.includes('forecast')).length;
    expect(forecasts()).toBe(1);
    const again = await http()
      .get('/api/weather')
      .set('Cookie', erik)
      .expect(200);
    expect(again.body.weather).toEqual(['rain', 'cold']);
    expect(forecasts()).toBe(1);

    const cleared = await http()
      .put('/api/weather/place')
      .set('Cookie', erik)
      .send({ place: null })
      .expect(200);
    expect(cleared.body).toEqual({
      place: null,
      weather: [],
      tempC: null,
      at: null,
    });
  });

  it('lets only Managers choose the place', async () => {
    const invite = await http()
      .post('/api/invites')
      .set('Cookie', erik)
      .send({ kind: 'member', householdRole: 'member' })
      .expect(201);
    const joined = await http()
      .post(`/api/invites/accept/${invite.body.token}`)
      .send({
        displayName: 'Sam',
        email: 'sam@example.com',
        password: 'a quiet evening',
      })
      .expect(201);
    const sam = joined.headers['set-cookie'] as unknown as Cookie;
    await http()
      .put('/api/weather/place')
      .set('Cookie', sam)
      .send({ place: CHICAGO })
      .expect(403);
    await http()
      .get('/api/weather/places?q=Chicago')
      .set('Cookie', sam)
      .expect(403);
    await http().get('/api/weather').set('Cookie', sam).expect(200);
  });
});
