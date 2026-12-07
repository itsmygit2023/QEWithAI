import { Hotel } from '../types';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export const HOTEL_SORTS = ['price', 'stars'] as const;
export type HotelSort = (typeof HOTEL_SORTS)[number];

export interface HotelFilters {
  sort?: HotelSort;
  maxPrice?: number;
  freeCancellation?: boolean;
  /** Hotel must have every listed amenity (case-insensitive). */
  amenities?: string[];
}

const hasAllAmenities = (h: Hotel, wanted: string[] = []): boolean => {
  const have = h.amenities.map((a) => a.toLowerCase());
  return wanted.every((w) => have.includes(w.toLowerCase()));
};

const COMPARATORS: Record<HotelSort, (a: Hotel, b: Hotel) => number> = {
  price: (a, b) => a.price_per_night - b.price_per_night,
  stars: (a, b) => b.star_rating - a.star_rating || a.price_per_night - b.price_per_night,
};

/** Hotels in matching cities, filtered, then cheapest per night first unless sorted by stars (highest first). */
export function searchHotels(hotels: Hotel[], city: string, filters: HotelFilters = {}): Hotel[] {
  const needle = city.toLowerCase();
  return hotels
    .filter((h) => h.city.toLowerCase().includes(needle))
    .filter((h) => filters.maxPrice === undefined || h.price_per_night <= filters.maxPrice)
    .filter((h) => !filters.freeCancellation || h.free_cancellation)
    .filter((h) => hasAllAmenities(h, filters.amenities))
    .sort(COMPARATORS[filters.sort ?? 'price']);
}
/** Whole nights between check-in and check-out; 1 when either date is missing or invalid, or the range is not positive. */
export function countNights(checkin?: string, checkout?: string): number {
  if (!checkin || !checkout) return 1;
  const diff = Math.ceil((new Date(checkout).getTime() - new Date(checkin).getTime()) / MS_PER_DAY);
  return diff > 0 ? diff : 1;
}
