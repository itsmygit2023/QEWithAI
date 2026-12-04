import { Flight } from '../types';

export interface FlightQuery {
  origin: string;
  destination: string;
  departureDate?: string;
  passengers: number;
}

const includesIgnoreCase = (haystack: string, needle: string): boolean =>
  haystack.toLowerCase().includes(needle.toLowerCase());

/**
 * Flights on the route with enough seats, cheapest first. If any match the
 * departure date, only those are returned; otherwise all dates are kept.
 */
export function searchFlights(flights: Flight[], query: FlightQuery): Flight[] {
  let results = flights.filter(
    (f) =>
      includesIgnoreCase(f.origin, query.origin) &&
      includesIgnoreCase(f.destination, query.destination) &&
      f.seats_available >= query.passengers
  );

  if (query.departureDate) {
    const day = query.departureDate.substring(0, 10);
    const onDay = results.filter((f) => f.departure_at.startsWith(day));
    if (onDay.length > 0) results = onDay;
  }

  return results.sort((a, b) => a.price - b.price);
}
