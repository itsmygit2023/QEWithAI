import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';

const P = 'T-24:';

describe('empty results are 200, never 404 (NFR-5, FR-4 / T-24)', () => {
  it(`${P} flights with no match and valid dates returns 200 with an empty list`, async () => {
    const res = await request(app).get('/api/flights/search?origin=Nowhere&destination=Atlantis&departure_date=2030-01-01');
    expect(res.status).toBe(200);
    expect(res.body.flights).toEqual([]);
    expect(typeof res.body.message).toBe('string');
  });

  it(`${P} flights filtered to nothing (max_price=1) returns 200, not 404`, async () => {
    const res = await request(app).get('/api/flights/search?origin=New York&destination=Los Angeles&max_price=1');
    expect(res.status).toBe(200);
    expect(res.body.flights).toEqual([]);
  });

  it(`${P} hotels with no match and valid dates returns 200 with an empty list and nights`, async () => {
    const res = await request(app).get('/api/hotels/search?city=Atlantis&checkin=2030-01-01&checkout=2030-01-03');
    expect(res.status).toBe(200);
    expect(res.body.hotels).toEqual([]);
    expect(res.body.nights).toBe(2);
    expect(typeof res.body.message).toBe('string');
  });

  it(`${P} hotels filtered to nothing (max_price=1) returns 200, not 404`, async () => {
    const res = await request(app).get('/api/hotels/search?city=New York&max_price=1');
    expect(res.status).toBe(200);
    expect(res.body.hotels).toEqual([]);
  });
});

describe('unknown routes return the Not Found sentinel (NFR-6, NFR-5 / T-24)', () => {
  it.each(['/api/nope', '/api/flights/unknown', '/api/hotels/unknown/1', '/'])(
    `${P} GET %s returns 404 {error:'Not Found'} as JSON`,
    async (path) => {
      const res = await request(app).get(path);
      expect(res.status).toBe(404);
      expect(res.headers['content-type']).toMatch(/json/);
      expect(res.body).toEqual({ error: 'Not Found' });
    }
  );

  it(`${P} the 404 body leaks no stack or path details`, async () => {
    const res = await request(app).get('/api/nope');
    expect(res.text).not.toMatch(/node_modules|\.ts|stack/i);
  });
});
