import { Router, Request, Response } from 'express';
import { flights } from '../data/seed';
import { listAirports } from '../data/airports';
import { Flight } from '../types';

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

  const passengerCount = parseInt(passengers || '1', 10);
  if (isNaN(passengerCount) || passengerCount < 1 || passengerCount > 9) {
    res.status(400).json({ error: 'passengers must be between 1 and 9' });
    return;
  }

  const originLower = origin.toLowerCase();
  const destLower = destination.toLowerCase();

  let results: Flight[] = flights.filter(
    (f) =>
      f.origin.toLowerCase().includes(originLower) &&
      f.destination.toLowerCase().includes(destLower) &&
      f.seats_available >= passengerCount
  );

  if (departure_date) {
    const targetDate = departure_date.substring(0, 10);
    const dated = results.filter((f) => f.departure_at.startsWith(targetDate));
    if (dated.length > 0) results = dated;
  }

  if (results.length === 0) {
    res.json({
      flights: [],
      message: 'No flights found for this route. Try different dates or nearby airports.',
    });
    return;
  }

  results.sort((a, b) => a.price - b.price);
  res.json({ flights: results, total: results.length });
});
