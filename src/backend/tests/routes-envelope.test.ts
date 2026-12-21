import { describe, it, expect, afterEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { flights, hotels } from '../src/data/seed';
import * as flightSearch from '../src/services/flightSearch';
import * as hotelSearch from '../src/services/hotelSearch';

afterEach(() => vi.restoreAllMocks());

describe('flights route envelope (DRV-07, FR-2, NFR-6 / QWAC-11)', () => {
  it('FR-2 / QWAC-11: seed route returns flights and total unchanged', async () => {
    const res = await request(app).get('/api/flights/search?origin=New York&destination=Los Angeles');
    expect(res.status).toBe(200);
    expect(res.body.flights.length).toBeGreaterThan(0);
    expect(res.body.total).toBe(res.body.flights.length);
    expect(res.body.message).toBeUndefined();
    const seed = flights.find((f) => f.id === res.body.flights[0].id);
    expect(res.body.flights[0]).toEqual(seed);
  });

  it('FR-2 / QWAC-11: no match returns 200, empty list and a message suggesting different dates', async () => {
    const res = await request(app).get('/api/flights/search?origin=Nowhere&destination=Atlantis');
    expect(res.status).toBe(200);
    expect(res.body.flights).toEqual([]);
    expect(res.body.message).toMatch(/different dates/i);
    expect(res.body.total).toBeUndefined();
  });

  it('NFR-6 / QWAC-11: missing flight fields are emitted as Not Found', async () => {
    vi.spyOn(flightSearch, 'searchFlights').mockReturnValue([
      { ...flights[0], airline: undefined, price: null } as never,
    ]);
    const res = await request(app).get('/api/flights/search?origin=a&destination=b');
    expect(res.status).toBe(200);
    expect(res.body.flights[0].airline).toBe('Not Found');
    expect(res.body.flights[0].price).toBe('Not Found');
    expect(res.body.total).toBe(1);
  });

  it('NFR-5 / QWAC-11: invalid input still returns 400', async () => {
    const res = await request(app).get('/api/flights/search?origin=a');
    expect(res.status).toBe(400);
  });
});

describe('hotels route envelope (DRV-07, FR-3, NFR-6 / QWAC-12)', () => {
  it('FR-3 / QWAC-12: seed city returns hotels, nights and total unchanged', async () => {
    const res = await request(app).get('/api/hotels/search?city=New York&checkin=2030-01-01&checkout=2030-01-04');
    expect(res.status).toBe(200);
    expect(res.body.nights).toBe(3);
    expect(res.body.total).toBe(res.body.hotels.length);
    expect(res.body.hotels.length).toBeGreaterThan(0);
    const seed = hotels.find((h) => h.id === res.body.hotels[0].id);
    expect(res.body.hotels[0]).toEqual(seed);
  });

  it('FR-3 / QWAC-12: unknown city returns 200, empty list, message and nights', async () => {
    const res = await request(app).get('/api/hotels/search?city=Atlantis');
    expect(res.status).toBe(200);
    expect(res.body.hotels).toEqual([]);
    expect(res.body.message).toContain('Atlantis');
    expect(res.body).toHaveProperty('nights');
  });

  it('FR-3 / QWAC-12: missing city returns the enter-a-city message', async () => {
    const res = await request(app).get('/api/hotels/search');
    expect(res.status).toBe(200);
    expect(res.body.hotels).toEqual([]);
    expect(res.body.message).toBe('Enter a city to search for hotels.');
  });

  it('NFR-6 / QWAC-12: missing hotel fields are emitted as Not Found', async () => {
    vi.spyOn(hotelSearch, 'searchHotels').mockReturnValue([
      { ...hotels[0], name: '', rating: undefined } as never,
    ]);
    const res = await request(app).get('/api/hotels/search?city=x');
    expect(res.body.hotels[0].name).toBe('Not Found');
    expect(res.body.hotels[0].rating).toBe('Not Found');
    expect(res.body.total).toBe(1);
  });

  it('NFR-5 / QWAC-12: invalid guests still returns 400', async () => {
    const res = await request(app).get('/api/hotels/search?city=x&guests=99');
    expect(res.status).toBe(400);
  });
});
