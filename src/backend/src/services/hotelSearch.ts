import { Hotel } from '../types';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/** Hotels in matching cities, cheapest per night first. */
export function searchHotels(hotels: Hotel[], city: string): Hotel[] {
  const needle = city.toLowerCase();
  return hotels
    .filter((h) => h.city.toLowerCase().includes(needle))
    .sort((a, b) => a.price_per_night - b.price_per_night);
}

/** Whole nights between check-in and check-out; 1 when either date is missing or invalid, or the range is not positive. */
export function countNights(checkin?: string, checkout?: string): number {
  if (!checkin || !checkout) return 1;
  const diff = Math.ceil((new Date(checkout).getTime() - new Date(checkin).getTime()) / MS_PER_DAY);
  return diff > 0 ? diff : 1;
}
