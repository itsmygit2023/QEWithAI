import { Router, Request, Response } from 'express';
import { hotels } from '../data/seed';
import { Hotel } from '../types';

export const hotelsRouter = Router();

hotelsRouter.get('/search', (req: Request, res: Response): void => {
  const { city, checkin, checkout, guests } = req.query as Record<string, string>;

  if (!city) {
    res.status(400).json({ error: 'city is required' });
    return;
  }

  const guestCount = parseInt(guests || '1', 10);
  if (isNaN(guestCount) || guestCount < 1 || guestCount > 10) {
    res.status(400).json({ error: 'guests must be between 1 and 10' });
    return;
  }

  const cityLower = city.toLowerCase();
  let results: Hotel[] = hotels.filter((h) =>
    h.city.toLowerCase().includes(cityLower)
  );

  let nights = 1;
  if (checkin && checkout) {
    const checkInDate = new Date(checkin);
    const checkOutDate = new Date(checkout);
    if (!isNaN(checkInDate.getTime()) && !isNaN(checkOutDate.getTime())) {
      const diff = Math.ceil(
        (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diff > 0) nights = diff;
    }
  }

  if (results.length === 0) {
    res.json({
      hotels: [],
      nights,
      message: `No hotels found in "${city}". Try a different city name.`,
    });
    return;
  }

  results.sort((a, b) => a.price_per_night - b.price_per_night);
  res.json({ hotels: results, nights, total: results.length });
});
