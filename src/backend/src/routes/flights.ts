import { Router, Request, Response } from 'express';
import { flights } from '../data/seed';
import { listAirports } from '../data/airports';
import { searchFlights } from '../services/flightSearch';
import { parseBoundedInt } from '../utils/params';

export const flightsRouter = Router();

flightsRouter.get('/airports', (_req: Request, res: Response): void => {
  res.json({ airports: listAirports(flights) });
});

flightsRouter.get('/search', (req: Request, res: Response): void => {
  const { origin, destination, departure_date, passengers } = req.query as Record<string, string>;

  if (!origin || !destination) {
    res.status(400).json({ error: 'origin and destination are required' });
    return;
  }

  const passengerCount = parseBoundedInt(passengers, 1, 1, 9);
  if (passengerCount === null) {
    res.status(400).json({ error: 'passengers must be between 1 and 9' });
    return;
  }

  const results = searchFlights(flights, {
    origin,
    destination,
    departureDate: departure_date,
    passengers: passengerCount,
  });

  if (results.length === 0) {
    res.json({
      flights: [],
      message: 'No flights found for this route. Try different dates or nearby airports.',
    });
    return;
  }

  res.json({ flights: results, total: results.length });
});
