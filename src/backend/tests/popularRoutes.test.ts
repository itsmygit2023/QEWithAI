import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { flights } from '../src/data/seed';

// Same origin/destination values the Home popular-route links send.
const POPULAR_ROUTES = [
  ['New York (JFK)', 'Los Angeles (LAX)'],
  ['New York (JFK)', 'Chicago (ORD)'],
  ['London (LHR)', 'Paris (CDG)'],
  ['Dubai (DXB)', 'Singapore (SIN)'],
];

describe('popular-route search without a date (FR-2 / QWAC-11 / DRV-22 / T-33)', () => {
  it.each(POPULAR_ROUTES)('returns the seeded flights for %s -> %s', async (origin, destination) => {
    const expected = flights.filter(
      (f) => f.origin === origin && f.destination === destination && f.seats_available >= 1,
    );
    expect(expected.length).toBeGreaterThan(0);

    const qs = new URLSearchParams({ origin, destination, passengers: '1' });
    const res = await request(app).get(`/api/flights/search?${qs}`);

    expect(res.status).toBe(200);
    expect(res.body.flights.map((f: { id: string }) => f.id).sort()).toEqual(expected.map((f) => f.id).sort());
  });
});
