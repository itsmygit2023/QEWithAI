import { randomBytes } from 'node:crypto';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { app } from '../src/app';
import { signToken, verifyToken } from '../src/middleware/auth';
import { resolveJwtSecret } from '../src/config';
import { asyncHandler } from '../src/middleware/asyncHandler';
import { errorHandler } from '../src/middleware/errorHandler';
import { createRateLimiter } from '../src/middleware/rateLimit';
import { isIsoDate, optionalIsoDate, optionalString } from '../src/utils/validation';

const protectedApp = express();
protectedApp.get('/me', verifyToken, (req, res) => res.json({ ok: true }));
const callMe = (token: string) => request(protectedApp).get('/me').set('Authorization', `Bearer ${token}`);
const secret = () => resolveJwtSecret(process.env);
const PW = randomBytes(8).toString('hex');
const unique = () => `u-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;

afterEach(() => vi.restoreAllMocks());

describe('JWT handling (S-1 / NFR-2, T-1)', () => {
  it('round-trips a signed token through verifyToken', async () => {
    const res = await callMe(signToken({ userId: 'u1', email: 'a@b.co' }));
    expect(res.status).toBe(200);
  });

  it('signs with HS256', () => {
    const header = JSON.parse(Buffer.from(signToken({ userId: 'u', email: 'a@b.co' }).split('.')[0], 'base64url').toString());
    expect(header.alg).toBe('HS256');
  });

  it('rejects a token signed with a different secret (forged)', async () => {
    const forged = jwt.sign({ userId: 'u1', email: 'a@b.co' }, 'attacker-key', { algorithm: 'HS256' });
    expect((await callMe(forged)).status).toBe(401);
  });

  it('rejects the previously hard-coded public fallback secret', async () => {
    const forged = jwt.sign({ userId: 'u1', email: 'a@b.co' }, 'travel-booking-dev-secret-change-in-prod');
    expect((await callMe(forged)).status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const expired = jwt.sign({ userId: 'u1', email: 'a@b.co' }, secret(), { algorithm: 'HS256', expiresIn: -10 });
    expect((await callMe(expired)).status).toBe(401);
  });

  it('rejects a token using a different algorithm (HS512) even with the right secret', async () => {
    const wrongAlg = jwt.sign({ userId: 'u1', email: 'a@b.co' }, secret(), { algorithm: 'HS512' });
    expect((await callMe(wrongAlg)).status).toBe(401);
  });

  it('rejects an unsigned alg=none token', async () => {
    const none = jwt.sign({ userId: 'u1', email: 'a@b.co' }, '', { algorithm: 'none' });
    expect((await callMe(none)).status).toBe(401);
  });

  it('refuses to sign when no secret is configured outside dev/test', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('JWT_SECRET', '');
    expect(() => signToken({ userId: 'u', email: 'a@b.co' })).toThrow(/JWT_SECRET/);
    vi.unstubAllEnvs();
  });
});

describe('error middleware (E-1 / NFR-5, E-2)', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

  it('returns 400 for a malformed JSON body without a stack trace', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Malformed JSON body' });
    expect(res.text).not.toMatch(/at .*\.(ts|js)|node_modules/);
  });

  const failing = express();
  failing.get('/boom', () => {
    throw new Error('secret internal detail');
  });
  failing.get('/reject', asyncHandler(async () => {
    throw new Error('async internal detail');
  }));
  failing.use(errorHandler);

  it.each(['/boom', '/reject'])('maps %s to a generic 500 with no stack or message leak', async (path) => {
    const res = await request(failing).get(path);
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(res.text).not.toMatch(/internal detail|\.ts|\.js/);
  });

  it('logs only the message to stderr', async () => {
    await request(failing).get('/boom');
    const logged = vi.mocked(console.error).mock.calls.flat().join(' ');
    expect(logged).toContain('secret internal detail');
    expect(logged).not.toMatch(/\bat \S+ \(/);
  });

  it('does not hang when an async handler rejects (E-2)', async () => {
    expect((await request(failing).get('/reject')).status).toBe(500);
  });
});

describe('type confusion and limits (S-3 / NFR-2, T-1)', () => {
  const get = (url: string) => request(app).get(url);

  it.each([
    '/api/flights/search?origin[]=x&destination=LAX',
    '/api/flights/search?origin=JFK&destination[a]=x',
    '/api/flights/search?origin=JFK&destination=LAX&departure_date[]=2027-01-01',
    '/api/flights/search?origin=JFK&origin=SFO&destination=LAX',
    `/api/flights/search?origin=${'a'.repeat(101)}&destination=LAX`,
    '/api/hotels/search?city[]=x',
    '/api/hotels/search?city[a]=x',
    `/api/hotels/search?city=${'a'.repeat(101)}`,
    '/api/hotels/search?city=Paris&checkin[]=x',
    '/api/hotels/search?city=Paris&checkout[a]=x',
  ])('returns 400 (never 500) for %s', async (url) => {
    const res = await get(url);
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it.each(['passengers[]=2', 'sort[]=price_asc', 'stops[]=any', 'max_price[]=5'])(
    'returns 400 for array param %s on flights',
    async (q) => {
      expect((await get(`/api/flights/search?origin=JFK&destination=LAX&${q}`)).status).toBe(400);
    }
  );

  it('returns 400 for array guests on hotels', async () => {
    expect((await get('/api/hotels/search?city=Paris&guests[]=2')).status).toBe(400);
  });

  it.each(['garbage', '2027-13-01', '2027-02-30', '27-01-01'])('rejects departure_date=%s with 400', async (d) => {
    const res = await get(`/api/flights/search?origin=JFK&destination=LAX&departure_date=${d}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/YYYY-MM-DD/);
  });

  it('accepts an empty departure_date', async () => {
    expect((await get('/api/flights/search?origin=JFK&destination=LAX&departure_date=')).status).toBe(200);
  });

  it('uses the trimmed city in the empty-result message (P3)', async () => {
    const res = await get('/api/hotels/search?city=%20%20Atlantis%20%20');
    expect(res.body.message).toBe('No hotels found in "Atlantis". Try a different city name.');
  });

  const post = (path: string, body: object) => request(app).post(`/api/auth/${path}`).send(body);

  it.each([
    [{ name: 'A', email: 123, password: PW }],
    [{ name: { a: 1 }, email: 'a@b.co', password: PW }],
    [{ name: ['A'], email: 'a@b.co', password: PW }],
    [{ name: 'A', email: 'a@b.co', password: 12345678 }],
    [{ name: 'A', email: ['a@b.co'], password: PW }],
  ])('register rejects non-string fields with 400 %#', async (body) => {
    const res = await post('register', body);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/must be a string/);
  });

  it.each([
    [{ email: 123, password: PW }],
    [{ email: { $ne: 'x' }, password: PW }],
    [{ email: 'a@b.co', password: ['x'] }],
  ])('login rejects non-string fields with 400 %#', async (body) => {
    expect((await post('login', body)).status).toBe(400);
  });

  it('register rejects a whitespace-only name', async () => {
    const res = await post('register', { name: '   ', email: unique(), password: PW });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('name, email and password are required');
  });

  it.each([
    ['name', { name: 'a'.repeat(101), email: unique(), password: PW }],
    ['email', { name: 'A', email: `${'a'.repeat(250)}@b.co`, password: PW }],
    ['password', { name: 'A', email: unique(), password: 'p'.repeat(73) }],
  ])('register rejects an over-long %s', async (field, body) => {
    const res = await post('register', body);
    expect(res.status).toBe(400);
    expect(res.body.error).toContain(field);
  });

  it('login rejects an over-long password with 400', async () => {
    expect((await post('login', { email: 'a@b.co', password: 'p'.repeat(73) })).status).toBe(400);
  });
});

describe('validation helpers (S-3)', () => {
  it('optionalString', () => {
    expect(optionalString(undefined, 5)).toBeUndefined();
    expect(optionalString('abc', 5)).toBe('abc');
    expect(optionalString('abcdef', 5)).toBeNull();
    expect(optionalString(['a'], 5)).toBeNull();
    expect(optionalString({}, 5)).toBeNull();
    expect(optionalString(3, 5)).toBeNull();
  });

  it('isIsoDate', () => {
    expect(isIsoDate('2028-02-29')).toBe(true);
    expect(isIsoDate('2027-02-29')).toBe(false);
    expect(isIsoDate('2027-1-1')).toBe(false);
  });

  it('optionalIsoDate treats empty as missing', () => {
    expect(optionalIsoDate('')).toBeUndefined();
    expect(optionalIsoDate(undefined)).toBeUndefined();
    expect(optionalIsoDate('2027-01-01')).toBe('2027-01-01');
    expect(optionalIsoDate('nope')).toBeNull();
    expect(optionalIsoDate(['2027-01-01'])).toBeNull();
  });
});

describe('rate limiter (S-3 / NFR-2)', () => {
  const limited = (opts: { windowMs: number; max: number }) => {
    const a = express();
    a.use(createRateLimiter(opts));
    a.get('/', (_req, res) => res.json({ ok: true }));
    return a;
  };

  it('allows up to max requests then returns 429 with Retry-After', async () => {
    const a = limited({ windowMs: 60_000, max: 2 });
    expect((await request(a).get('/')).status).toBe(200);
    expect((await request(a).get('/')).status).toBe(200);
    const blocked = await request(a).get('/');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toEqual(expect.any(String));
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('resets after the window elapses', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const a = limited({ windowMs: 1000, max: 1 });
      await request(a).get('/');
      expect((await request(a).get('/')).status).toBe(429);
      vi.setSystemTime(Date.now() + 1500);
      expect((await request(a).get('/')).status).toBe(200);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not throttle the auth endpoints under NODE_ENV=test', async () => {
    for (let i = 0; i < 30; i++) {
      expect((await request(app).post('/api/auth/login').send({})).status).toBe(400);
    }
  });
});
