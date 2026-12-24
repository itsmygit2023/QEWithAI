import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../src/app';
import { readTrustProxy } from '../src/config';

afterEach(() => vi.restoreAllMocks());

const credentials = { name: 'Hardening User', email: 'hardening@example.com', password: 'correct-horse-1' };

describe('security headers (helmet)', () => {
  it('sets nosniff and removes X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});

describe('login timing equalisation', () => {
  it('runs a bcrypt comparison even when the email is unknown', async () => {
    const compare = vi.spyOn(bcrypt, 'compare');
    const res = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'whatever-123' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
    expect(compare).toHaveBeenCalledTimes(1);
  });

  it('still rejects a wrong password and accepts the right one', async () => {
    await request(app).post('/api/auth/register').send(credentials);
    const bad = await request(app).post('/api/auth/login').send({ email: credentials.email, password: 'wrong-password-1' });
    expect(bad.status).toBe(401);
    const ok = await request(app).post('/api/auth/login').send({ email: credentials.email, password: credentials.password });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();
  });
});

describe('readTrustProxy', () => {
  it.each([[undefined], [''], ['0'], ['true'], ['-1'], ['1.5'], ['abc']])('trusts no proxy for TRUST_PROXY=%j', (value) => {
    expect(readTrustProxy({ TRUST_PROXY: value })).toBe(false);
  });

  it.each([['1', 1], ['2', 2]])('uses %s as the hop count', (value, hops) => {
    expect(readTrustProxy({ TRUST_PROXY: value })).toBe(hops);
  });

  it('the app does not trust X-Forwarded-For by default', () => {
    expect(app.get('trust proxy')).toBe(false);
  });
});
