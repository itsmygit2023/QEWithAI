import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import FlightCard from './FlightCard';
import HotelCard from './HotelCard';
import { Flight, Hotel } from '../types';
import { axeViolations } from '../test-utils/axe';

const NF = 'Not Found';
const flight: Flight = {
  id: 'f1', origin: 'New York (JFK)', destination: 'Los Angeles (LAX)',
  departure_at: '2027-03-01T08:00:00Z', arrival_at: '2027-03-01T11:30:00Z',
  price: 321, seats_available: 5, airline: 'TestAir', stops: 1, duration_minutes: 390, cabin_class: 'Economy',
};
const hotel: Hotel = {
  id: 'h1', name: 'Test Inn', city: 'Paris', star_rating: 4, price_per_night: 150,
  amenities: ['WiFi'], description: 'd', free_cancellation: true, rating: 8.5, reviews_count: 10,
};
const asFlight = (o: Record<string, unknown>) => ({ ...flight, ...o }) as unknown as Flight;
const asHotel = (o: Record<string, unknown>) => ({ ...hotel, ...o }) as unknown as Hotel;

describe('FlightCard renders Not Found values as-is (NFR-6, FR-4 / T-24)', () => {
  it('T-24: string fields (airline, cabin_class) show the literal Not Found', () => {
    render(<FlightCard flight={asFlight({ airline: NF, cabin_class: NF })} passengers={1} />);
    expect(screen.getAllByText(NF)).toHaveLength(2);
  });

  it('T-24: a Not Found price is displayed without crashing', () => {
    render(<FlightCard flight={asFlight({ price: NF })} passengers={1} />);
    expect(screen.getByText(/Not Found/)).toBeTruthy();
  });

  it('T-24: a Not Found duration is displayed without crashing', () => {
    render(<FlightCard flight={asFlight({ duration_minutes: NF })} passengers={1} />);
    expect(screen.getByText(/Not Found/)).toBeTruthy();
  });
});

describe('HotelCard renders Not Found values as-is (NFR-6, FR-4 / T-24)', () => {
  it('T-24: string fields (name, city, description) show the literal Not Found', () => {
    render(<HotelCard hotel={asHotel({ name: NF, city: NF, description: NF })} nights={1} guests={1} />);
    expect(screen.getAllByText(NF)).toHaveLength(3);
  });

  it('T-24: a Not Found rating is displayed without crashing', () => {
    render(<HotelCard hotel={asHotel({ rating: NF })} nights={1} guests={1} />);
    expect(screen.getByText(NF)).toBeTruthy();
  });

  it('T-24: a Not Found star_rating is displayed without crashing', () => {
    render(<HotelCard hotel={asHotel({ star_rating: NF })} nights={1} guests={1} />);
    expect(screen.getByText(/Not Found/)).toBeTruthy();
  });

  it('T-24: a Not Found price_per_night is displayed without crashing', () => {
    render(<HotelCard hotel={asHotel({ price_per_night: NF })} nights={2} guests={1} />);
    expect(screen.getAllByText(/Not Found/).length).toBeGreaterThan(0);
  });
});

describe('cards with Not Found string fields stay accessible (NFR-6 / T-24)', () => {
  it('T-24: no axe violations', async () => {
    const { container } = render(<HotelCard hotel={asHotel({ name: NF, city: NF })} nights={1} guests={1} />);
    expect(await axeViolations(container)).toEqual([]);
  });
});
