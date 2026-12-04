import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { listAirports } from '../src/data/airports';
import { flightsRouter } from '../src/routes/flights';
import { flights } from '../src/data/seed';
import { Flight } from '../src/types';

function flight(origin: string, destination: string): Flight {
  return {
    id: 'x', origin, destination, departure_at: '', arrival_at: '', price: 1,
    seats_available: 1, airline: 'A', stops: 0, duration_minutes: 1, cabin_class: 'Economy',
  };
}

describe('listAirports', () => {
  it('returns unique airports from origins and destinations, sorted', () => {
    const result = listAirports([
      flight('Paris (CDG)', 'London (LHR)'),
      flight('London (LHR)', 'Paris (CDG)'),
      flight('Chicago (ORD)', 'Paris (CDG)'),
    ]);
    expect(result).toEqual(['Chicago (ORD)', 'London (LHR)', 'Paris (CDG)']);
  });

  it('returns an empty list when there are no flights', () => {
    expect(listAirports([])).toEqual([]);
  });
});

describe('GET /api/flights/airports', () => {
  const app = express().use('/api/flights', flightsRouter);

  it('returns every airport so each is usable as a search value', async () => {
    const res = await request(app).get('/api/flights/airports');
    expect(res.status).toBe(200);
    expect(res.body.airports).toContain('New York (JFK)');
    expect(res.body.airports).toContain('Los Angeles (LAX)');
    expect(res.body.airports).toEqual(listAirports(flights));
  });

  it('airport labels returned by the endpoint work in flight search', async () => {
    const res = await request(app).get(
      '/api/flights/search?origin=New%20York%20(JFK)&destination=Los%20Angeles%20(LAX)'
    );
    expect(res.status).toBe(200);
    expect(res.body.flights.length).toBeGreaterThan(0);
  });
});
