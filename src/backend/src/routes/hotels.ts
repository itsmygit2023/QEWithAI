import { Router, Request, Response } from 'express';
import { hotels } from '../data/seed';
import { countNights, searchHotels, HOTEL_SORTS } from '../services/hotelSearch';
import { optionalString, optionalIsoDate, MAX_PLACE_LENGTH } from '../utils/validation';
import { parseBoundedInt, parseEnum, parseList, parsePositiveNumber } from '../utils/params';

export const hotelsRouter = Router();

hotelsRouter.get('/search', (req: Request, res: Response): void => {
  const city = optionalString(req.query.city, MAX_PLACE_LENGTH);
  if (city === null) {
    res.status(400).json({ error: `city must be text of at most ${MAX_PLACE_LENGTH} characters` });
    return;
  }

  const checkin = optionalIsoDate(req.query.checkin);
  const checkout = optionalIsoDate(req.query.checkout);
  if (checkin === null || checkout === null) {
    res.status(400).json({ error: 'checkin and checkout must be real dates in YYYY-MM-DD format' });
    return;
  }
  // ISO dates compare correctly as strings.
  if (checkin && checkout && checkout <= checkin) {
    res.status(400).json({ error: 'checkout must be after checkin' });
    return;
  }

  if (parseBoundedInt(req.query.guests, 1, 1, 10) === null) {
    res.status(400).json({ error: 'guests must be between 1 and 10' });
    return;
  }

  const sort = parseEnum(req.query.sort, HOTEL_SORTS, 'price');
  if (sort === null) {
    res.status(400).json({ error: `sort must be one of: ${HOTEL_SORTS.join(', ')}` });
    return;
  }

  const maxPrice = parsePositiveNumber(req.query.max_price);
  if (maxPrice === null) {
    res.status(400).json({ error: 'max_price must be a positive number' });
    return;
  }

  const freeCancellation = parseEnum(req.query.free_cancellation, ['true', 'false'] as const, 'false');
  if (freeCancellation === null) {
    res.status(400).json({ error: 'free_cancellation must be true or false' });
    return;
  }

  const nights = countNights(checkin, checkout);

  const trimmedCity = city?.trim();
  if (!trimmedCity) {
    res.json({ hotels: [], nights, message: 'Enter a city to search for hotels.' });
    return;
  }

  const results = searchHotels(hotels, trimmedCity, {
    sort,
    maxPrice,
    freeCancellation: freeCancellation === 'true',
    amenities: parseList(req.query.amenities),
  });

  if (results.length === 0) {
    res.json({
      hotels: [],
      nights,
      message: `No hotels found in "${trimmedCity}". Try a different city name.`,
    });
    return;
  }

  res.json({ hotels: results, nights, total: results.length });
});
