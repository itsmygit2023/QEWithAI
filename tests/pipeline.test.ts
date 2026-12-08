import { randomBytes } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/backend/src/app';

const unique = () => `u-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
const password = () => randomBytes(8).toString('hex');

describe('Travel Booking API - pipeline gate tests', () => {
  it('T1: health endpoint reports ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('T2: unknown routes return JSON 404 "Not Found"', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not Found' });
  });

  it('T3: registration returns a token and never leaks the password', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Ada', email: unique(), password: password() });
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('T4: login with a wrong password is rejected', async () => {
    const email = unique();
    await request(app).post('/api/auth/register').send({ name: 'Bob', email, password: password() });
    const res = await request(app).post('/api/auth/login').send({ email, password: password() });
    expect(res.status).toBe(401);
  });

  it('T5: flight search returns results for a seeded route and 400 without origin/destination', async () => {
    const ok = await request(app).get('/api/flights/search').query({ origin: 'New York', destination: 'Los Angeles' });
    expect(ok.status).toBe(200);
    expect(ok.body.flights.length).toBeGreaterThan(0);
    const bad = await request(app).get('/api/flights/search');
    expect(bad.status).toBe(400);
  });

  it('T6: hotel search finds seeded city and rejects checkout before checkin', async () => {
    const ok = await request(app).get('/api/hotels/search').query({ city: 'New York' });
    expect(ok.status).toBe(200);
    expect(ok.body.hotels.length).toBeGreaterThan(0);
    const bad = await request(app).get('/api/hotels/search').query({ city: 'New York', checkin: '2027-03-10', checkout: '2027-03-05' });
    expect(bad.status).toBe(400);
  });
});
