import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactElement } from 'react';
import App from './App';
import Header from './components/Header';
import SortFilter, { Control } from './components/SortFilter';
import FlightCard from './components/FlightCard';
import HotelCard from './components/HotelCard';
import ResultsLayout from './components/ResultsLayout';
import { saveSession } from './auth/session';
import * as api from './api';
import { Flight, Hotel } from './types';
import { axeViolations } from './test-utils/axe';

vi.mock('./api');

const flight: Flight = {
  id: 'f1', origin: 'New York (JFK)', destination: 'Los Angeles (LAX)',
  departure_at: '2027-03-01T08:00:00Z', arrival_at: '2027-03-01T11:00:00Z',
  price: 321, seats_available: 5, airline: 'TestAir', stops: 0, duration_minutes: 360, cabin_class: 'Economy',
};
const hotel: Hotel = {
  id: 'h1', name: 'Test Inn', city: 'Paris', star_rating: 4, price_per_night: 150,
  amenities: ['WiFi'], description: 'd', free_cancellation: true, rating: 8.5, reviews_count: 10,
};

const FLIGHT_URL = '/flights?origin=New+York+(JFK)&destination=Los+Angeles+(LAX)&departure_date=2027-03-01&passengers=1';

/** Renders a component inside a router and a <main> landmark, as App does. */
function renderInPage(ui: ReactElement) {
  return render(
    <MemoryRouter>
      <main>{ui}</main>
    </MemoryRouter>
  );
}

function renderAppAt(path: string) {
  window.history.pushState({}, '', path);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  vi.mocked(api.getAirports).mockResolvedValue(['New York (JFK)', 'Los Angeles (LAX)']);
  vi.mocked(api.searchFlights).mockResolvedValue({ flights: [flight], total: 1 });
});

describe('Header (NFR-3 / QWAC-19)', () => {
  it('signed-out Header has no axe violations', async () => {
    const { container } = render(<MemoryRouter><Header /></MemoryRouter>);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('signed-in Header has no axe violations and offers a named Sign out button', async () => {
    saveSession('jwt', { id: 'u', name: 'Ada', email: 'a@b.co', role: 'user' });
    const { container } = render(<MemoryRouter><Header /></MemoryRouter>);
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('SortFilter (NFR-3 / QWAC-19)', () => {
  const controls: Control[] = [
    { kind: 'select', name: 'sort', label: 'Sort by', value: 'price', options: [{ value: 'price', label: 'Price' }] },
    { kind: 'number', name: 'max_price', label: 'Max price', value: '' },
    { kind: 'checkbox', name: 'free', label: 'Free cancellation', value: '' },
    { kind: 'checkboxes', name: 'airlines', label: 'Airlines', value: 'TestAir', options: ['TestAir', 'Other Air'] },
  ];

  it('mixed controls have no axe violations', async () => {
    const { container } = renderInPage(<SortFilter legend="Sort and filter" controls={controls} onChange={() => {}} />);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('checkboxes group exposes a named group and labelled boxes', () => {
    renderInPage(<SortFilter legend="Sort and filter" controls={controls} onChange={() => {}} />);
    expect(screen.getByRole('group', { name: 'Airlines' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'TestAir' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Other Air' })).toBeTruthy();
  });
});

describe('Cards (NFR-3 / QWAC-19)', () => {
  it('FlightCard nonstop and multi-stop multi-passenger have no axe violations', async () => {
    const { container } = renderInPage(
      <>
        <FlightCard flight={flight} passengers={1} />
        <FlightCard flight={{ ...flight, id: 'f2', stops: 1 }} passengers={3} />
      </>
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it('HotelCard with and without free cancellation has no axe violations', async () => {
    const { container } = renderInPage(
      <>
        <HotelCard hotel={hotel} nights={2} guests={2} />
        <HotelCard hotel={{ ...hotel, id: 'h2', free_cancellation: false, amenities: ['a', 'b', 'c', 'd', 'e', 'f'] }} nights={1} guests={1} />
      </>
    );
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('ResultsLayout states (NFR-3 / QWAC-19)', () => {
  const messages = { prompt: 'Search first', loading: 'Loading flights', empty: 'No flights found' };

  it('loading state has no violations and a labelled status', async () => {
    const { container } = renderInPage(
      <ResultsLayout title="T" subtitle="S" state="loading" messages={messages}>x</ResultsLayout>
    );
    expect(screen.getByRole('status').textContent).toContain('Loading flights');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('empty state has no violations', async () => {
    const { container } = renderInPage(
      <ResultsLayout title="T" subtitle="S" state="empty" messages={messages}>x</ResultsLayout>
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it('error state has no violations and is announced as an alert', async () => {
    const { container } = renderInPage(
      <ResultsLayout title="T" subtitle="S" state="error" messages={messages}>x</ResultsLayout>
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('Pages (NFR-3 / QWAC-19)', () => {
  it('flight results page with an empty API result has no violations', async () => {
    vi.mocked(api.searchFlights).mockResolvedValue({ flights: [], total: 0 });
    const { container } = renderAppAt(FLIGHT_URL);
    await screen.findAllByRole('heading');
    await vi.waitFor(() => expect(api.searchFlights).toHaveBeenCalled());
    expect(await axeViolations(container)).toEqual([]);
  });

  it('Auth page with a server error alert has no violations', async () => {
    vi.mocked(api.login).mockRejectedValue(new Error('bad'));
    const user = userEvent.setup();
    const { container } = renderAppAt('/auth');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('popular route buttons on Home each have an accessible name', async () => {
    renderAppAt('/');
    await screen.findAllByRole('heading', { name: 'Popular routes' });
    const section = screen.getByRole('heading', { name: 'Popular routes' }).parentElement as HTMLElement;
    const buttons = section.querySelectorAll('button');
    expect(buttons.length).toBeGreaterThan(0);
    buttons.forEach((b) => expect(b.textContent?.trim(), b.outerHTML).toBeTruthy());
  });
});
