import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import FlightCard from './FlightCard';
import HotelCard from './HotelCard';
import { Flight, Hotel } from '../types';

const flight: Flight = {
  id: 'f1', origin: 'New York (JFK)', destination: 'Los Angeles (LAX)',
  departure_at: '2027-03-01T08:00:00Z', arrival_at: '2027-03-01T11:30:00Z',
  price: 321, seats_available: 5, airline: 'TestAir', stops: 1, duration_minutes: 390, cabin_class: 'Economy',
};
const hotel: Hotel = {
  id: 'h1', name: 'Test Inn', city: 'Paris', star_rating: 4, price_per_night: 150,
  amenities: ['WiFi', 'Pool'], description: 'd', free_cancellation: true, rating: 8.5, reviews_count: 10,
};

describe('FlightCard key details (FR-4 / QWAC-4)', () => {
  it('shows airline, route, departure/arrival time, price, stops and duration', () => {
    render(<FlightCard flight={flight} passengers={1} />);
    expect(screen.getByText('TestAir')).toBeTruthy();
    expect(screen.getByText('JFK')).toBeTruthy();
    expect(screen.getByText('LAX')).toBeTruthy();
    expect(screen.getByText('08:00')).toBeTruthy();
    expect(screen.getByText('11:30')).toBeTruthy();
    expect(screen.getByText('$321')).toBeTruthy();
    expect(screen.getByText('1 stop')).toBeTruthy();
    expect(screen.getByText('6h 30m')).toBeTruthy();
  });

  it('labels a direct flight Nonstop', () => {
    render(<FlightCard flight={{ ...flight, stops: 0 }} passengers={1} />);
    expect(screen.getByText('Nonstop')).toBeTruthy();
  });
});

describe('HotelCard key details (FR-4 / QWAC-5)', () => {
  it('shows name, city, star rating, price per night and amenities', () => {
    render(<HotelCard hotel={hotel} nights={1} guests={1} />);
    expect(screen.getByText('Test Inn')).toBeTruthy();
    expect(screen.getByText('Paris')).toBeTruthy();
    expect(screen.getByLabelText('4 stars')).toBeTruthy();
    expect(screen.getByText('$150')).toBeTruthy();
    expect(screen.getByText('per night')).toBeTruthy();
    expect(screen.getByText('WiFi')).toBeTruthy();
    expect(screen.getByText('Pool')).toBeTruthy();
  });
});
