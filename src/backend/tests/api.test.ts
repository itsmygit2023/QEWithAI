import { randomBytes } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { flights, hotels } from '../src/data/seed';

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

  it('requires a city', async () => {
    const res = await search('');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('city is required');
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

  it.each([
    'checkin=2027-03-05&checkout=2027-03-01',
    'checkin=garbage&checkout=2027-03-01',
    'checkin=2027-03-01',
  ])('falls back to 1 night for invalid or partial dates (%s)', async (q) => {
    const res = await search(`city=${city}&${q}`);
    expect(res.body.nights).toBe(1);
  });

  it('returns an empty list with a message for unknown cities', async () => {
    const res = await search('city=Atlantis&checkin=2027-03-01&checkout=2027-03-03');
    expect(res.status).toBe(200);
    expect(res.body.hotels).toEqual([]);
    expect(res.body.nights).toBe(2);
    expect(res.body.message).toContain('Atlantis');
  });
});
