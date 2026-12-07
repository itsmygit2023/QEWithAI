import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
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

describe('FlightResults sort and filter (FR-5 / QWAC-6)', () => {
  it('reads sort and stops from the URL and sends them to the API', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [flight], total: 1 });
    renderAt(<FlightResults />, `${FLIGHT_URL}&sort=duration&stops=direct`);
    await screen.findByText('TestAir');
    expect(api.searchFlights).toHaveBeenCalledWith(expect.objectContaining({ sort: 'duration', stops: 'direct' }));
    expect((screen.getByLabelText('Sort by') as HTMLSelectElement).value).toBe('duration');
    expect((screen.getByLabelText('Stops') as HTMLSelectElement).value).toBe('direct');
  });

  it('re-queries when a filter changes', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [flight], total: 1 });
    renderAt(<FlightResults />, FLIGHT_URL);
    await screen.findByText('TestAir');
    fireEvent.change(screen.getByLabelText('Stops'), { target: { value: '1' } });
    await vi.waitFor(() =>
      expect(api.searchFlights).toHaveBeenLastCalledWith(expect.objectContaining({ stops: '1' }))
    );
  });

  it('keeps the controls visible when filters leave no results', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [], message: 'No flights found.' });
    renderAt(<FlightResults />, `${FLIGHT_URL}&stops=1`);
    expect(await screen.findByText('No flights found.')).toBeTruthy();
    expect(screen.getByLabelText('Stops')).toBeTruthy();
  });
});

describe('HotelResults sort and filter (FR-5 / QWAC-7)', () => {
  it('reads filters from the URL and sends them to the API', async () => {
    vi.mocked(api.searchHotels).mockResolvedValue({ hotels: [hotel], nights: 2, total: 1 });
    renderAt(<HotelResults />, `${HOTEL_URL}&sort=stars&max_price=200&free_cancellation=true`);
    await screen.findByText('Test Inn');
    expect(api.searchHotels).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'stars', max_price: '200', free_cancellation: 'true' })
    );
    expect((screen.getByLabelText('Free cancellation') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Max price per night') as HTMLInputElement).value).toBe('200');
  });

  it('re-queries when the user toggles free cancellation', async () => {
    vi.mocked(api.searchHotels).mockResolvedValue({ hotels: [hotel], nights: 2, total: 1 });
    renderAt(<HotelResults />, HOTEL_URL);
    await screen.findByText('Test Inn');
    fireEvent.click(screen.getByLabelText('Free cancellation'));
    await vi.waitFor(() =>
      expect(api.searchHotels).toHaveBeenLastCalledWith(expect.objectContaining({ free_cancellation: 'true' }))
    );
  });

  it('shows the guidance message and no filters when the city is empty (FR-3)', () => {
    renderAt(<HotelResults />, '/hotels');
    expect(screen.getByText('Enter a city to search.')).toBeTruthy();
    expect(screen.queryByLabelText('Sort by')).toBeNull();
  });
});

describe('FlightResults price filter (FR-5 / QWAC-6)', () => {
  it('reads max_price from the URL and sends it to the API', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [flight], total: 1 });
    renderAt(<FlightResults />, `${FLIGHT_URL}&max_price=400`);
    await screen.findByText('TestAir');
    expect(api.searchFlights).toHaveBeenCalledWith(expect.objectContaining({ max_price: '400' }));
    expect((screen.getByLabelText('Max price') as HTMLInputElement).value).toBe('400');
  });

  it('re-queries when the user enters a max price', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [flight], total: 1 });
    renderAt(<FlightResults />, FLIGHT_URL);
    await screen.findByText('TestAir');
    fireEvent.change(screen.getByLabelText('Max price'), { target: { value: '250' } });
    await vi.waitFor(() =>
      expect(api.searchFlights).toHaveBeenLastCalledWith(expect.objectContaining({ max_price: '250' }))
    );
  });

  it('keeps the price control visible when it leaves no results', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [], message: 'No flights found.' });
    renderAt(<FlightResults />, `${FLIGHT_URL}&max_price=1`);
    expect(await screen.findByText('No flights found.')).toBeTruthy();
    expect(screen.getByLabelText('Max price')).toBeTruthy();
  });

  it('reads min_price from the URL and sends it to the API', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [flight], total: 1 });
    renderAt(<FlightResults />, `${FLIGHT_URL}&min_price=100&max_price=400`);
    await screen.findByText('TestAir');
    expect(api.searchFlights).toHaveBeenCalledWith(expect.objectContaining({ min_price: '100', max_price: '400' }));
    expect((screen.getByLabelText('Min price') as HTMLInputElement).value).toBe('100');
  });

  it('re-queries when the user enters a min price', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [flight], total: 1 });
    renderAt(<FlightResults />, FLIGHT_URL);
    await screen.findByText('TestAir');
    fireEvent.change(screen.getByLabelText('Min price'), { target: { value: '150' } });
    await vi.waitFor(() =>
      expect(api.searchFlights).toHaveBeenLastCalledWith(expect.objectContaining({ min_price: '150' }))
    );
  });

  it('keeps the min price control visible when it leaves no results', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [], message: 'No flights found.' });
    renderAt(<FlightResults />, `${FLIGHT_URL}&min_price=99999`);
    expect(await screen.findByText('No flights found.')).toBeTruthy();
    expect(screen.getByLabelText('Min price')).toBeTruthy();
  });
});

describe('HotelResults amenities filter (FR-5 / QWAC-7)', () => {
  it('reads amenities from the URL, checks the boxes and sends them to the API', async () => {
    vi.mocked(api.searchHotels).mockResolvedValue({ hotels: [hotel], nights: 2, total: 1 });
    renderAt(<HotelResults />, `${HOTEL_URL}&amenities=WiFi,Pool`);
    await screen.findByText('Test Inn');
    expect(api.searchHotels).toHaveBeenCalledWith(expect.objectContaining({ amenities: 'WiFi,Pool' }));
    expect(screen.getByRole('group', { name: 'Amenities' })).toBeTruthy();
    expect((screen.getByLabelText('WiFi') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Pool') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Spa') as HTMLInputElement).checked).toBe(false);
  });

  it('re-queries when an amenity is toggled', async () => {
    vi.mocked(api.searchHotels).mockResolvedValue({ hotels: [hotel], nights: 2, total: 1 });
    renderAt(<HotelResults />, HOTEL_URL);
    await screen.findByText('Test Inn');
    fireEvent.click(screen.getByLabelText('Spa'));
    await vi.waitFor(() =>
      expect(api.searchHotels).toHaveBeenLastCalledWith(expect.objectContaining({ amenities: 'Spa' }))
    );
  });

  it('keeps the amenity controls visible when filters leave no results', async () => {
    vi.mocked(api.searchHotels).mockResolvedValue({ hotels: [], nights: 2, message: 'No hotels found.' });
    renderAt(<HotelResults />, `${HOTEL_URL}&amenities=Spa`);
    expect(await screen.findByText('No hotels found.')).toBeTruthy();
    expect(screen.getByLabelText('Spa')).toBeTruthy();
  });
});

