export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthState {
  token: string | null;
  user: User | null;
}

/** The API emits this literal for a field it cannot determine (NFR-6). */
export type NotFound = 'Not Found';

export interface Flight {
  id: string;
  origin: string;
  destination: string;
  departure_at: string;
  arrival_at: string;
  price: number;
  seats_available: number;
  airline: string;
  stops: number;
  duration_minutes: number | NotFound;
  cabin_class: string;
}

export interface Hotel {
  id: string;
  name: string;
  city: string;
  star_rating: number | NotFound;
  price_per_night: number;
  amenities: string[];
  description: string;
  free_cancellation: boolean;
  rating: number | NotFound;
  reviews_count: number;
}

export interface FlightSearchParams {
  origin: string;
  destination: string;
  departure_date: string;
  passengers: number;
  sort?: string;
  stops?: string;
  min_price?: string;
  max_price?: string;
}

export interface HotelSearchParams {
  city: string;
  checkin: string;
  checkout: string;
  guests: number;
  sort?: string;
  max_price?: string;
  free_cancellation?: string;
  /** Comma-separated amenity names; hotel must have all. */
  amenities?: string;
}
