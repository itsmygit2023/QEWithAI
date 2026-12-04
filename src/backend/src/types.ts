export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: 'traveller' | 'admin';
  created_at: string;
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

export interface SearchQuery {
  id: string;
  user_id?: string;
  type: 'flight' | 'hotel';
  params_json: string;
  created_at: string;
}

export interface JwtPayload {
  userId: string;
  email: string;
}
