import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { flights } from '../src/data/seed';

const CLOCK_TOLERANCE_MS = 5000;

describe('operational endpoints - untraced (DRV-09)', () => {
  it('untraced (DRV-09): GET /api/health returns JSON with only status and timestamp', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(Object.keys(res.body).sort()).toEqual(['status', 'timestamp']);
    expect(res.body.status).toBe('ok');
  });

  it('untraced (DRV-09): /api/health timestamp is a valid ISO-8601 instant', async () => {
    const res = await request(app).get('/api/health');
    const ts: string = res.body.timestamp;
    expect(new Date(ts).toISOString()).toBe(ts);
    expect(Math.abs(Date.now() - new Date(ts).getTime())).toBeLessThan(CLOCK_TOLERANCE_MS);
  });

  it('untraced (DRV-09): /api/health needs no Authorization header', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });

  it('untraced (DRV-09): GET /api/flights/airports via the full app returns 200 JSON', async () => {
    const res = await request(app).get('/api/flights/airports');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(Array.isArray(res.body.airports)).toBe(true);
  });

  it('untraced (DRV-09): /api/flights/airports is public, non-empty, string-only, unique and sorted', async () => {
    const res = await request(app).get('/api/flights/airports');
    const airports: unknown[] = res.body.airports;
    expect(airports.length).toBeGreaterThan(0);
    expect(airports.every((a) => typeof a === 'string')).toBe(true);
    expect(new Set(airports).size).toBe(airports.length);
    expect(airports).toEqual([...(airports as string[])].sort((a, b) => a.localeCompare(b)));
  });

  it('untraced (DRV-09): every listed airport is an origin or destination of a seed flight', async () => {
    const res = await request(app).get('/api/flights/airports');
    const known = new Set(flights.flatMap((f) => [f.origin, f.destination]));
    for (const airport of res.body.airports as string[]) {
      expect(known.has(airport)).toBe(true);
    }
  });

  // Documents current fall-through behaviour (404, not 405); this is not a requirement.
  it('untraced (DRV-09): non-GET methods on the operational endpoints return JSON 404 Not Found', async () => {
    for (const path of ['/api/health', '/api/flights/airports']) {
      const res = await request(app).post(path);
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Not Found' });
    }
  });
});
