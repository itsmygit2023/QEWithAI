import { Router, Request, Response } from 'express';
import { hotels } from '../data/seed';
import { countNights, searchHotels } from '../services/hotelSearch';
import { parseBoundedInt } from '../utils/params';

export const hotelsRouter = Router();

hotelsRouter.get('/search', (req: Request, res: Response): void => {
  const { city, checkin, checkout, guests } = req.query as Record<string, string>;

  if (!city) {
    res.status(400).json({ error: 'city is required' });
    return;
  }

  if (parseBoundedInt(guests, 1, 1, 10) === null) {
    res.status(400).json({ error: 'guests must be between 1 and 10' });
    return;
  }

  const nights = countNights(checkin, checkout);
  const results = searchHotels(hotels, city);

  if (results.length === 0) {
    res.json({
      hotels: [],
      nights,
      message: `No hotels found in "${city}". Try a different city name.`,
    });
    return;
  }

  res.json({ hotels: results, nights, total: results.length });
});
