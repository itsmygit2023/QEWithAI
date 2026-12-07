import { randomBytes } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { flights, hotels } from '../src/data/seed';
import { Flight, Hotel } from '../src/types';

describe('app', () => {
  it('GET /api/health reports ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not Found' });
  });
});

describe('POST /api/auth', () => {
  // Credentials are generated per run so no password literal lives in the repo.
  const GOOD_PW = randomBytes(8).toString('hex');
  const OTHER_PW = randomBytes(8).toString('hex');
  const unique = () => `user-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const register = (body: object) => request(app).post('/api/auth/register').send(body);

  it('registers a user and never returns the password hash', async () => {
    const email = unique();
    const res = await register({ name: ' Ada ', email: email.toUpperCase(), password: GOOD_PW });
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: 'Ada', email, role: 'traveller' });
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  it.each([
    [{ email: 'a@b.co', password: GOOD_PW }, 'name, email and password are required'],
    [{ name: 'A', email: 'not-an-email', password: GOOD_PW }, 'Invalid email address'],
    [{ name: 'A', email: 'a@b.co', password: 'short' }, 'Password must be at least 8 characters'],
  ])('rejects invalid registration %#', async (body, error) => {
    const res = await register(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(error);
  });

  it('rejects a duplicate email with 409', async () => {
    const email = unique();
    await register({ name: 'A', email, password: GOOD_PW });
    const res = await register({ name: 'B', email, password: GOOD_PW });
    expect(res.status).toBe(409);
  });

  it('logs in with correct credentials (case-insensitive email)', async () => {
    const email = unique();
    await register({ name: 'A', email, password: GOOD_PW });
    const res = await request(app).post('/api/auth/login').send({ email: email.toUpperCase(), password: GOOD_PW });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('uses one generic 401 for unknown user and wrong password', async () => {
    const email = unique();
    await register({ name: 'A', email, password: GOOD_PW });
    const wrong = await request(app).post('/api/auth/login').send({ email, password: OTHER_PW });
    const unknown = await request(app).post('/api/auth/login').send({ email: unique(), password: GOOD_PW });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('requires email and password to log in', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });
});

describe('GET /api/flights/search', () => {
  const search = (q: string) => request(app).get(`/api/flights/search?${q}`);

  it('requires origin and destination', async () => {
    const res = await search('origin=JFK');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('origin and destination are required');
  });

  it.each(['0', '10', 'abc'])('rejects passengers=%s', async (p) => {
    const res = await search(`origin=JFK&destination=LAX&passengers=${p}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('passengers must be between 1 and 9');
  });

  it('matches origin/destination case-insensitively and sorts by price', async () => {
    const res = await search('origin=jfk&destination=lax');
    const expected = flights.filter((f) => f.origin.includes('JFK') && f.destination.includes('LAX'));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(expected.length);
    const prices: number[] = res.body.flights.map((f: { price: number }) => f.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('narrows to the requested date when flights exist that day', async () => {
    const day = flights.find((f) => f.origin.includes('JFK') && f.destination.includes('LAX'))!.departure_at.slice(0, 10);
    const res = await search(`origin=JFK&destination=LAX&departure_date=${day}`);
    expect(res.body.flights.length).toBeGreaterThan(0);
    for (const f of res.body.flights) expect(f.departure_at.startsWith(day)).toBe(true);
  });

  it('falls back to all dates when none match the requested date', async () => {
    const all = await search('origin=JFK&destination=LAX');
    const res = await search('origin=JFK&destination=LAX&departure_date=2000-01-01');
    expect(res.body.total).toBe(all.body.total);
  });

  it('excludes flights without enough seats', async () => {
    const res = await search('origin=JFK&destination=LAX&passengers=9');
    for (const f of res.body.flights) expect(f.seats_available).toBeGreaterThanOrEqual(9);
  });

  it('returns an empty list with a message when nothing matches', async () => {
    const res = await search('origin=Atlantis&destination=LAX');
    expect(res.status).toBe(200);
    expect(res.body.flights).toEqual([]);
    expect(res.body.message).toMatch(/No flights found/);
    expect(res.body.total).toBeUndefined();
  });
});

describe('GET /api/hotels/search', () => {
  const search = (q: string) => request(app).get(`/api/hotels/search?${q}`);
  const city = hotels[0].city;

  it.each(['', 'city=', 'city=%20%20'])('returns 200, empty list and guidance for an empty city "%s" (FR-3)', async (q) => {
    const res = await search(q);
    expect(res.status).toBe(200);
    expect(res.body.hotels).toEqual([]);
    expect(res.body.message).toContain('Enter a city');
  });

  it.each(['0', '11', 'abc'])('rejects guests=%s', async (g) => {
    const res = await search(`city=${city}&guests=${g}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('guests must be between 1 and 10');
  });

  it('returns matching hotels sorted by nightly price, defaulting to 1 night', async () => {
    const res = await search(`city=${city.toLowerCase()}`);
    const expected = hotels.filter((h) => h.city === city);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(expected.length);
    expect(res.body.nights).toBe(1);
    const prices: number[] = res.body.hotels.map((h: { price_per_night: number }) => h.price_per_night);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('computes nights from check-in/check-out', async () => {
    const res = await search(`city=${city}&checkin=2027-03-01&checkout=2027-03-05`);
    expect(res.body.nights).toBe(4);
  });

  it('falls back to 1 night when only one date is given (FR-3)', async () => {
    const res = await search(`city=${city}&checkin=2027-03-01`);
    expect(res.status).toBe(200);
    expect(res.body.nights).toBe(1);
  });

  // N-3 supersedes the old "falls back to 1 night for invalid dates" behaviour: bad dates are now 400.
  it.each([
    'checkin=garbage&checkout=2027-03-01',
    'checkin=2027-03-01&checkout=2027-02-30',
    'checkin=03/01/2027&checkout=2027-03-05',
  ])('N-3 / FR-3: returns 400 for a non-YYYY-MM-DD or impossible date (%s)', async (q) => {
    const res = await search(`city=${city}&${q}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/YYYY-MM-DD/);
  });

  it.each([
    'checkin=2027-03-05&checkout=2027-03-01',
    'checkin=2027-03-05&checkout=2027-03-05',
  ])('N-3 / FR-3: returns 400 when checkout is not after checkin (%s)', async (q) => {
    const res = await search(`city=${city}&${q}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/checkout must be after checkin/);
  });

  it('N-3 / FR-3: empty date values are treated as missing', async () => {
    const res = await search(`city=${city}&checkin=&checkout=`);
    expect(res.status).toBe(200);
    expect(res.body.nights).toBe(1);
  });

  it('N-3 / FR-3: empty city with valid dates still returns 200 with guidance', async () => {
    const res = await search('city=&checkin=2027-03-01&checkout=2027-03-03');
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/city/i);
  });

  it('returns an empty list with a message for unknown cities', async () => {
    const res = await search('city=Atlantis&checkin=2027-03-01&checkout=2027-03-03');
    expect(res.status).toBe(200);
    expect(res.body.hotels).toEqual([]);
    expect(res.body.nights).toBe(2);
    expect(res.body.message).toContain('Atlantis');
  });
});

describe('flight sort and filter (FR-5 / QWAC-6)', () => {
  const route = 'origin=JFK&destination=LAX';
  const get = (q: string) => request(app).get(`/api/flights/search?${route}&${q}`);
  const col = (body: { flights: Flight[] }, k: keyof Flight) => body.flights.map((f) => f[k] as number);

  it('sorts by price descending', async () => {
    const p = col((await get('sort=price_desc')).body, 'price');
    expect(p.length).toBeGreaterThan(1);
    expect(p).toEqual([...p].sort((a, b) => b - a));
  });

  it('sorts by duration ascending', async () => {
    const d = col((await get('sort=duration')).body, 'duration_minutes');
    expect(d).toEqual([...d].sort((a, b) => a - b));
  });

  it('defaults to price ascending', async () => {
    const p = col((await get('')).body, 'price');
    expect(p).toEqual([...p].sort((a, b) => a - b));
  });

  it.each([['direct', 0], ['1', 1]])('filters stops=%s', async (stops, n) => {
    const res = await get(`stops=${stops}`);
    expect(res.status).toBe(200);
    for (const f of res.body.flights) expect(f.stops).toBe(n);
  });

  it('stops=any keeps all flights', async () => {
    expect((await get('stops=any')).body.total).toBe((await get('')).body.total);
  });

  it('returns an empty list with a message when filters match nothing', async () => {
    const hasOneStop = (f: Flight) =>
      flights.some((g) => g.origin === f.origin && g.destination === f.destination && g.stops === 1);
    const direct = flights.find((f) => !hasOneStop(f))!;
    expect(direct).toBeDefined();
    const q = `origin=${encodeURIComponent(direct.origin)}&destination=${encodeURIComponent(direct.destination)}&stops=1`;
    const res = await request(app).get(`/api/flights/search?${q}`);
    expect(res.status).toBe(200);
    expect(res.body.flights).toEqual([]);
    expect(res.body.message).toBeTruthy();
  });

  it.each(['sort=bogus', 'stops=2', 'stops=bogus'])('rejects invalid %s with 400', async (q) => {
    const res = await get(q);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/must be one of/);
  });

  it('filters by max_price (inclusive)', async () => {
    const all = col((await get('')).body, 'price');
    const limit = [...all].sort((a, b) => a - b)[0];
    const res = await get(`max_price=${limit}`);
    expect(res.status).toBe(200);
    expect(res.body.flights.length).toBeGreaterThan(0);
    for (const f of res.body.flights) expect(f.price).toBeLessThanOrEqual(limit);
  });

  it('returns an empty list with a message when max_price excludes everything', async () => {
    const res = await get('max_price=1');
    expect(res.status).toBe(200);
    expect(res.body.flights).toEqual([]);
    expect(res.body.message).toBeTruthy();
  });

  it.each(['max_price=abc', 'max_price=0', 'max_price=-5'])('rejects invalid %s with 400', async (q) => {
    const res = await get(q);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/max_price/);
  });

  const sortedPrices = async () => col((await get('')).body, 'price').sort((a: number, b: number) => a - b);

  it('filters by min_price (inclusive) - FR-5 / QWAC-6', async () => {
    const prices = await sortedPrices();
    const limit = prices[prices.length - 1];
    const res = await get(`min_price=${limit}`);
    expect(res.status).toBe(200);
    expect(res.body.flights.length).toBeGreaterThan(0);
    for (const f of res.body.flights) expect(f.price).toBeGreaterThanOrEqual(limit);
  });

  it('filters by min_price and max_price range - FR-5 / QWAC-6', async () => {
    const prices = await sortedPrices();
    const [lo, hi] = [prices[0], prices[prices.length - 1]];
    const res = await get(`min_price=${lo}&max_price=${hi}`);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(prices.length);
    for (const f of res.body.flights) {
      expect(f.price).toBeGreaterThanOrEqual(lo);
      expect(f.price).toBeLessThanOrEqual(hi);
    }
  });

  it('returns an empty list with a message when min_price excludes everything - FR-5 / QWAC-6', async () => {
    const res = await get('min_price=99999999');
    expect(res.status).toBe(200);
    expect(res.body.flights).toEqual([]);
    expect(res.body.message).toBeTruthy();
  });

  it('rejects min_price greater than max_price with 400 - FR-5 / QWAC-6', async () => {
    const res = await get('min_price=500&max_price=100');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/min_price.*max_price/);
  });

  it.each(['min_price=abc', 'min_price=0', 'min_price=-5'])('rejects invalid %s with 400 - FR-5 / QWAC-6', async (q) => {
    const res = await get(q);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/min_price/);
  });
});

describe('hotel sort and filter (FR-5 / QWAC-7)', () => {
  const get = (q: string) => request(app).get(`/api/hotels/search?${q}`);
  const city = hotels[0].city;

  it('sorts by star rating, highest first', async () => {
    const s = (await get(`city=${city}&sort=stars`)).body.hotels.map((h: Hotel) => h.star_rating);
    expect(s).toEqual([...s].sort((a, b) => b - a));
  });

  it('filters by max_price (inclusive)', async () => {
    const limit = hotels.filter((h) => h.city === city)[0].price_per_night;
    const res = await get(`city=${city}&max_price=${limit}`);
    expect(res.body.hotels.length).toBeGreaterThan(0);
    for (const h of res.body.hotels) expect(h.price_per_night).toBeLessThanOrEqual(limit);
  });

  it('filters by free cancellation', async () => {
    const res = await get('city=a&free_cancellation=true');
    expect(res.body.hotels.length).toBeGreaterThan(0);
    for (const h of res.body.hotels) expect(h.free_cancellation).toBe(true);
  });

  it('returns an empty list with a message when max_price excludes everything', async () => {
    const res = await get(`city=${city}&max_price=1`);
    expect(res.status).toBe(200);
    expect(res.body.hotels).toEqual([]);
    expect(res.body.message).toBeTruthy();
  });

  it.each(['sort=bogus', 'max_price=abc', 'max_price=0', 'max_price=-5', 'free_cancellation=yes'])(
    'rejects invalid %s with 400',
    async (q) => {
      const res = await get(`city=${city}&${q}`);
      expect(res.status).toBe(400);
      expect(res.body.error).toBeTruthy();
    }
  );

  it('validates filters even when the city is empty', async () => {
    expect((await get('sort=bogus')).status).toBe(400);
  });

  it('amenities filter requires ALL amenities, case-insensitively', async () => {
    const res = await get('city=a&amenities=wifi,%20POOL');
    expect(res.status).toBe(200);
    expect(res.body.hotels.length).toBeGreaterThan(0);
    for (const h of res.body.hotels) {
      const have = h.amenities.map((a: string) => a.toLowerCase());
      expect(have).toContain('wifi');
      expect(have).toContain('pool');
    }
    const expected = hotels.filter(
      (h) => h.city.toLowerCase().includes('a') &&
        ['wifi', 'pool'].every((w) => h.amenities.some((a) => a.toLowerCase() === w))
    ).length;
    expect(res.body.total).toBe(expected);
  });

  it('unknown amenity yields an empty result with a message, not a 400', async () => {
    const res = await get('city=a&amenities=Helipad');
    expect(res.status).toBe(200);
    expect(res.body.hotels).toEqual([]);
    expect(res.body.message).toBeTruthy();
  });

  it('ignores an empty amenities param', async () => {
    expect((await get('city=a&amenities=')).body.total).toBe((await get('city=a')).body.total);
  });
});
