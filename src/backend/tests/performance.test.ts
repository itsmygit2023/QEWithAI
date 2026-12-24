// NFR-1 / QWAC-11, QWAC-17 (T-31, DRV-03): search handler timing against seed data.
// Page load < 3 s has no automated test; it is verified manually (DRV-21).
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { flights, hotels } from '../src/data/seed';

const SAMPLES = 50;
const P95_BUDGET_MS = 2000;

function p95(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * 0.95) - 1];
}

async function timeRequests(path: string, query: Record<string, string>): Promise<number[]> {
  const durations: number[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const start = performance.now();
    const res = await request(app).get(path).query(query);
    durations.push(performance.now() - start);
    expect(res.status).toBe(200);
  }
  return durations;
}

describe('search performance (NFR-1 / QWAC-11, QWAC-17)', () => {
  it('NFR-1 / QWAC-11: flight search p95 is under 2000 ms on seed data', async () => {
    const { origin, destination } = flights[0];
    const durations = await timeRequests('/api/flights/search', { origin, destination });
    expect(p95(durations)).toBeLessThan(P95_BUDGET_MS);
  });

  it('NFR-1 / QWAC-17: hotel search p95 is under 2000 ms on seed data', async () => {
    const durations = await timeRequests('/api/hotels/search', { city: hotels[0].city });
    expect(p95(durations)).toBeLessThan(P95_BUDGET_MS);
  });

  it('NFR-1 / QWAC-11: a no-result flight search also stays under 2000 ms (p95)', async () => {
    const durations = await timeRequests('/api/flights/search', { origin: 'Nowhere', destination: 'Nowhere Else' });
    expect(p95(durations)).toBeLessThan(P95_BUDGET_MS);
  });
});
