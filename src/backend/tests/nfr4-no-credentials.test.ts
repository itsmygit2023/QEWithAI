import { randomBytes } from 'node:crypto';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { app } from '../src/app';
import { signToken, verifyToken } from '../src/middleware/auth';
import { resolveJwtSecret } from '../src/config';
import { errorHandler } from '../src/middleware/errorHandler';

// NFR-4 (Jira: Not Found, OQ-4): no credential material in any API response, error body or log.

const FORBIDDEN_KEYS = ['password', 'password_hash', 'passwordhash', 'secret', 'jwt_secret', 'hash'];
const BCRYPT = /\$2[aby]\$/;
const secret = () => resolveJwtSecret(process.env);
const PW = randomBytes(8).toString('hex');
const unique = () => `u-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;

function collectKeys(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((v) => collectKeys(v, out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      out.push(k);
      collectKeys(v, out);
    }
  }
  return out;
}

function assertNoCredentials(body: unknown, forbiddenValues: string[] = []): void {
  const keys = collectKeys(body).map((k) => k.toLowerCase());
  for (const k of FORBIDDEN_KEYS) expect(keys).not.toContain(k);
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  expect(text).not.toMatch(BCRYPT);
  expect(text).not.toContain(secret());
  for (const v of forbiddenValues) expect(text).not.toContain(v);
}

const post = (path: string, body: object) => request(app).post(`/api/auth/${path}`).send(body);
const register = (email = unique()) => post('register', { name: 'Ada', email, password: PW });

afterEach(() => vi.restoreAllMocks());

describe('NFR-4 / Not Found: auth success bodies', () => {
  it('NFR-4 / Not Found: register 201 body has exactly {token,user} with allow-listed user keys', async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(Object.keys(res.body).sort()).toEqual(['token', 'user']);
    expect(Object.keys(res.body.user).sort()).toEqual(['email', 'id', 'name', 'role']);
    assertNoCredentials({ user: res.body.user }, [PW]);
  });

  it('NFR-4 / Not Found: login 200 body has exactly {token,user} with allow-listed user keys', async () => {
    const email = unique();
    await register(email);
    const res = await post('login', { email, password: PW });
    expect(res.status).toBe(200);
    expect(Object.keys(res.body).sort()).toEqual(['token', 'user']);
    expect(Object.keys(res.body.user).sort()).toEqual(['email', 'id', 'name', 'role']);
    assertNoCredentials({ user: res.body.user }, [PW]);
  });

  it('NFR-4 / Not Found: JWT payload carries only userId, email, iat, exp and not the secret', async () => {
    const res = await register();
    const payload = jwt.decode(res.body.token) as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(['email', 'exp', 'iat', 'userId']);
    expect(res.body.token).not.toContain(secret());
  });
});

describe('NFR-4 / Not Found: error bodies', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

  it('NFR-4 / Not Found: error responses are {error:string} only with no credential material', async () => {
    const dupEmail = unique();
    await register(dupEmail);
    const responses = [
      await post('register', { name: 'A', email: 'not-an-email', password: PW }),
      await post('register', { name: 'A', email: 123, password: PW }),
      await post('login', { email: unique(), password: PW }),
      await post('login', { email: dupEmail, password: `${PW}x` }),
      await register(dupEmail),
      await request(app).get('/api/nope'),
      await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": '),
    ];
    expect(responses.map((r) => r.status)).toEqual([400, 400, 401, 401, 409, 404, 400]);
    for (const res of responses) {
      expect(Object.keys(res.body)).toEqual(['error']);
      expect(res.body.error).toEqual(expect.any(String));
      assertNoCredentials(res.text, [PW, `${PW}x`]);
    }
  });

  it('NFR-4 / Not Found: verifyToken 401 bodies do not echo the token or secret', async () => {
    const protectedApp = express();
    protectedApp.get('/me', verifyToken, (_req, res) => res.json({ ok: true }));
    const forged = jwt.sign({ userId: 'u', email: 'a@b.co' }, 'attacker-key', { algorithm: 'HS256' });
    const expired = jwt.sign({ userId: 'u', email: 'a@b.co' }, secret(), { algorithm: 'HS256', expiresIn: -10 });
    const missing = await request(protectedApp).get('/me');
    const bad = await request(protectedApp).get('/me').set('Authorization', `Bearer ${forged}`);
    const old = await request(protectedApp).get('/me').set('Authorization', `Bearer ${expired}`);
    for (const [res, token] of [[missing, ''], [bad, forged], [old, expired]] as const) {
      expect(res.status).toBe(401);
      assertNoCredentials(res.text, token ? [token] : []);
    }
  });

  it('NFR-4 / Not Found: 500 handler returns a generic body even when the error message holds the secret', async () => {
    const failing = express();
    failing.get('/boom', () => {
      throw new Error(secret());
    });
    failing.use(errorHandler);
    const res = await request(failing).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(res.text).not.toContain(secret());
  });

  it('NFR-4 / Not Found: console.error output holds no submitted password or bcrypt hash', async () => {
    const failing = express();
    failing.use(express.json());
    failing.post('/boom', () => {
      throw new Error('internal failure');
    });
    failing.use(errorHandler);
    await request(failing).post('/boom').send({ password: PW });
    await post('login', { email: unique(), password: PW });
    const logged = vi.mocked(console.error).mock.calls.flat().join(' ');
    expect(logged).not.toContain(PW);
    expect(logged).not.toMatch(BCRYPT);
  });

  it('NFR-4 / Not Found: 413 oversized body returns a generic error with no credential material', async () => {
    const res = await post('register', { name: 'A', email: unique(), password: PW, pad: 'x'.repeat(200_000) });
    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: 'Request body too large' });
    assertNoCredentials(res.text, [PW]);
  });
});

describe('NFR-4 / Not Found: non-auth success bodies', () => {
  it('NFR-4 / Not Found: search and health responses have no credential keys', async () => {
    const responses = [
      await request(app).get('/api/flights/search?origin=JFK&destination=LAX'),
      await request(app).get('/api/flights/search?origin=ZZZ&destination=YYY'),
      await request(app).get('/api/hotels/search?city=Paris'),
      await request(app).get('/api/hotels/search?city=Atlantis'),
      await request(app).get('/api/health'),
    ];
    for (const res of responses) {
      expect(res.status).toBe(200);
      assertNoCredentials(res.body);
    }
  });
});
