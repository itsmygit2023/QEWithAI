import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import FlightResults from './FlightResults';
import HotelResults from './HotelResults';
import * as api from '../api';
import { Flight, Hotel } from '../types';

vi.mock('../api');

const flight: Flight = {
  id: 'f1', origin: 'New York (JFK)', destination: 'Los Angeles (LAX)',
  departure_at: '2027-03-01T08:00:00Z', arrival_at: '2027-03-01T11:00:00Z',
  price: 321, seats_available: 5, airline: 'TestAir', stops: 0, duration_minutes: 360, cabin_class: 'Economy',
};
const hotel: Hotel = {
  id: 'h1', name: 'Test Inn', city: 'Paris', star_rating: 4, price_per_night: 150,
  amenities: ['WiFi'], description: 'd', free_cancellation: true, rating: 8.5, reviews_count: 10,
};

function renderAt(ui: JSX.Element, url: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

const FLIGHT_URL = '/flights?origin=JFK&destination=LAX&departure_date=2027-03-01&passengers=1';
const HOTEL_URL = '/hotels?city=Paris&checkin=2027-03-01&checkout=2027-03-03&guests=2';

beforeEach(() => {
  vi.resetAllMocks();
});

describe('FlightResults (FR-2, FR-4)', () => {
  it('shows a spinner while loading', () => {
    vi.mocked(api.searchFlights).mockReturnValue(new Promise(() => {}));
    renderAt(<FlightResults />, FLIGHT_URL);
    expect(screen.getByRole('status').textContent).toContain('Searching flights');
  });

  it('shows flight details when results exist', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [flight], total: 1 });
    renderAt(<FlightResults />, FLIGHT_URL);
    expect(await screen.findByText('TestAir')).toBeTruthy();
    expect(screen.getByText(/321/)).toBeTruthy();
  });

  it('shows the API no-results message', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [], message: 'No flights found. Try different dates.' });
    renderAt(<FlightResults />, FLIGHT_URL);
    expect(await screen.findByText('No flights found. Try different dates.')).toBeTruthy();
  });

  it('shows an error message when the API fails', async () => {
    vi.mocked(api.searchFlights).mockRejectedValue(new Error('boom'));
    renderAt(<FlightResults />, FLIGHT_URL);
    expect(await screen.findByText(/Something went wrong/)).toBeTruthy();
  });

  it('prompts for input and does not call the API without origin/destination', () => {
    renderAt(<FlightResults />, '/flights');
    expect(screen.getByText('Enter an origin and destination to search.')).toBeTruthy();
    expect(api.searchFlights).not.toHaveBeenCalled();
  });
});

describe('HotelResults (FR-3, FR-4)', () => {
  it('shows hotel details when results exist', async () => {
    vi.mocked(api.searchHotels).mockResolvedValue({ hotels: [hotel], nights: 2, total: 1 });
    renderAt(<HotelResults />, HOTEL_URL);
    expect(await screen.findByText('Test Inn')).toBeTruthy();
    expect(screen.getByLabelText('4 stars')).toBeTruthy();
  });

  it('shows the API no-results message', async () => {
    vi.mocked(api.searchHotels).mockResolvedValue({ hotels: [], nights: 2, message: 'No hotels found in "Paris".' });
    renderAt(<HotelResults />, HOTEL_URL);
    expect(await screen.findByText('No hotels found in "Paris".')).toBeTruthy();
  });

  it('shows an error message when the API fails', async () => {
    vi.mocked(api.searchHotels).mockRejectedValue(new Error('boom'));
    renderAt(<HotelResults />, HOTEL_URL);
    expect(await screen.findByText(/Something went wrong/)).toBeTruthy();
  });

  it('prompts for a city and does not call the API without one', () => {
    renderAt(<HotelResults />, '/hotels');
    expect(screen.getByText('Enter a city to search.')).toBeTruthy();
    expect(api.searchHotels).not.toHaveBeenCalled();
  });
});
