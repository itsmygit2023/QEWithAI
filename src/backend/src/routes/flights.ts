import { Router, Request, Response } from 'express';
import { flights } from '../data/seed';
import { listAirports } from '../data/airports';
import { searchFlights, FLIGHT_SORTS, STOPS_FILTERS } from '../services/flightSearch';
import { optionalIsoDate, optionalString, MAX_PLACE_LENGTH } from '../utils/validation';
import { parseBoundedInt, parseEnum, parsePositiveNumber } from '../utils/params';

import { listEnvelope } from '../lib/respond';

const EMPTY_FLIGHTS_MESSAGE = 'No flights found for this route. Try different dates or nearby airports.';

export const flightsRouter = Router();

flightsRouter.get('/airports', (_req: Request, res: Response): void => {
  res.json({ airports: listAirports(flights) });
});

flightsRouter.get('/search', (req: Request, res: Response): void => {
  const origin = optionalString(req.query.origin, MAX_PLACE_LENGTH);
  const destination = optionalString(req.query.destination, MAX_PLACE_LENGTH);
  if (origin === null || destination === null) {
    res.status(400).json({ error: `origin and destination must be text of at most ${MAX_PLACE_LENGTH} characters` });
    return;
  }

  const departureDate = optionalIsoDate(req.query.departure_date);
  if (departureDate === null) {
    res.status(400).json({ error: 'departure_date must be a valid date in YYYY-MM-DD format' });
    return;
  }

  if (!origin || !destination) {
    res.status(400).json({ error: 'origin and destination are required' });
    return;
  }

  const passengerCount = parseBoundedInt(req.query.passengers, 1, 1, 9);
  if (passengerCount === null) {
    res.status(400).json({ error: 'passengers must be between 1 and 9' });
    return;
  }

  const sort = parseEnum(req.query.sort, FLIGHT_SORTS, 'price_asc');
  if (sort === null) {
    res.status(400).json({ error: `sort must be one of: ${FLIGHT_SORTS.join(', ')}` });
    return;
  }

  const stops = parseEnum(req.query.stops, STOPS_FILTERS, 'any');
  if (stops === null) {
    res.status(400).json({ error: `stops must be one of: ${STOPS_FILTERS.join(', ')}` });
    return;
  }

  const maxPrice = parsePositiveNumber(req.query.max_price);
  if (maxPrice === null) {
    res.status(400).json({ error: 'max_price must be a positive number' });
    return;
  }

  const minPrice = parsePositiveNumber(req.query.min_price);
  if (minPrice === null) {
    res.status(400).json({ error: 'min_price must be a positive number' });
    return;
  }
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    res.status(400).json({ error: 'min_price must not be greater than max_price' });
    return;
  }

  const results = searchFlights(flights, {
    minPrice,
    maxPrice,
    origin,
    destination,
    departureDate,
    passengers: passengerCount,
    sort,
    stops,
  });

  res.json(listEnvelope('flights', results, { emptyMessage: EMPTY_FLIGHTS_MESSAGE }));
});
