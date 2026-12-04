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
  duration_minutes: number;
  cabin_class: string;
}

export interface Hotel {
  id: string;
  name: string;
  city: string;
  star_rating: number;
  price_per_night: number;
  amenities: string[];
  description: string;
  free_cancellation: boolean;
  rating: number;
  reviews_count: number;
}

export interface FlightSearchParams {
  origin: string;
  destination: string;
  departure_date: string;
  passengers: number;
}

export interface HotelSearchParams {
  city: string;
  checkin: string;
  checkout: string;
  guests: number;
}
