import { Flight } from '../types';

/** Unique, alphabetically sorted airport labels (e.g. "New York (JFK)") used by any flight. */
export function listAirports(flights: Flight[]): string[] {
  const labels = new Set<string>();
  for (const f of flights) {
    labels.add(f.origin);
    labels.add(f.destination);
  }
  return [...labels].sort((a, b) => a.localeCompare(b));
}
