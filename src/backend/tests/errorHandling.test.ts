import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type { Request, Response, NextFunction } from 'express';

vi.mock('../src/services/flightSearch', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/services/flightSearch')>();
  return { ...actual, searchFlights: vi.fn(actual.searchFlights) };
});

import { app } from '../src/app';
import * as flightSearch from '../src/services/flightSearch';
import { errorHandler } from '../src/middleware/errorHandler';
import { asyncHandler } from '../src/middleware/asyncHandler';

const STACK_RE = /at .*\.(ts|js)|node_modules/;
const P = 'NFR-5 (Jira Not Found) / T-23:';

beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

function fakeRes() {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  return res;
}
const callHandler = (err: unknown) => {
  const res = fakeRes();
  errorHandler(err as never, {} as Request, res as unknown as Response, vi.fn());
  return res;
};

describe('error handling gaps (NFR-5, T-23)', () => {
  it(`${P} 413 for an oversize JSON body on the real app`, async () => {
    const body = JSON.stringify({ x: 'a'.repeat(150 * 1024) });
    const res = await request(app).post('/api/health').set('Content-Type', 'application/json').send(body);
    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: 'Request body too large' });
    expect(res.text).not.toMatch(STACK_RE);
  });

  it(`${P} a body just under the limit is not rejected as 400/413`, async () => {
    const body = JSON.stringify({ x: 'a'.repeat(50 * 1024) });
    const res = await request(app).post('/api/health').set('Content-Type', 'application/json').send(body);
    expect(res.status).not.toBe(413);
    expect(res.status).not.toBe(400);
  });

  it(`${P} unexpected error in a real route gives a generic 500 through the real app`, async () => {
    vi.mocked(flightSearch.searchFlights).mockImplementationOnce(() => {
      throw new Error('db password=hunter2 at /srv/x.ts');
    });
    const res = await request(app).get('/api/flights/search?origin=JFK&destination=LAX');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(res.text).not.toMatch(/hunter2|\.ts|stack/);
    expect(console.error).toHaveBeenCalledTimes(1);
    const logged = vi.mocked(console.error).mock.calls.flat().join(' ');
    expect(logged).toContain('hunter2');
    expect(logged).not.toMatch(/\bat \S+ \(/);
  });

  it(`${P} errorHandler maps entity.too.large to 413, entity.parse.failed to 400, untyped to 500`, () => {
    const big = callHandler({ type: 'entity.too.large', message: 'x' });
    expect(big.status).toHaveBeenCalledWith(413);
    expect(big.json).toHaveBeenCalledWith({ error: 'Request body too large' });
    const bad = callHandler({ type: 'entity.parse.failed', message: 'x' });
    expect(bad.status).toHaveBeenCalledWith(400);
    expect(bad.json).toHaveBeenCalledWith({ error: 'Malformed JSON body' });
    const other = callHandler(new Error('x'));
    expect(other.status).toHaveBeenCalledWith(500);
    expect(other.json).toHaveBeenCalledWith({ error: 'Internal server error' });
  });

  it(`${P} errorHandler tolerates non-Error throwables (undefined, string)`, () => {
    const u = callHandler(undefined);
    expect(u.status).toHaveBeenCalledWith(500);
    expect(u.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    expect(vi.mocked(console.error).mock.calls.flat().join(' ')).toContain('unknown');
    const s = callHandler('boom');
    expect(s.status).toHaveBeenCalledWith(500);
    expect(s.json).toHaveBeenCalledWith({ error: 'Internal server error' });
  });

  it(`${P} asyncHandler forwards the exact rejected error to next and not on success`, async () => {
    const err = new Error('rejected');
    const next = vi.fn() as unknown as NextFunction;
    asyncHandler(async () => {
      throw err;
    })({} as Request, {} as Response, next);
    await new Promise((r) => setImmediate(r));
    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(err);

    const okNext = vi.fn() as unknown as NextFunction;
    asyncHandler(async () => {})({} as Request, {} as Response, okNext);
    await new Promise((r) => setImmediate(r));
    expect(okNext).not.toHaveBeenCalled();
  });
});
