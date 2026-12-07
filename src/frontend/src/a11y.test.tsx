import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axe from 'axe-core';
import App from './App';
import * as api from './api';
import { Flight, Hotel } from './types';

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
const HOTEL_URL = '/hotels?city=Paris&checkin=2027-03-01&checkout=2027-03-03&guests=2';

function renderAppAt(path: string) {
  window.history.pushState({}, '', path);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  );
}

/**
 * Runs axe-core on the rendered page. The colour-contrast rule is excluded because jsdom has no
 * layout or canvas, so axe cannot compute it (it would only report "incomplete").
 */
async function axeViolations(container: HTMLElement): Promise<string[]> {
  const { violations } = await axe.run(container, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { 'color-contrast': { enabled: false } },
  });
  return violations.map((v) => `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  vi.mocked(api.getAirports).mockResolvedValue(['New York (JFK)', 'Los Angeles (LAX)']);
  vi.mocked(api.searchFlights).mockResolvedValue({ flights: [flight], total: 1 });
  vi.mocked(api.searchHotels).mockResolvedValue({ hotels: [hotel], nights: 2, total: 1 });
});

describe('Automated axe-core audit (NFR-3 / QWAC-8)', () => {
  it('Home has no axe violations', async () => {
    const { container } = renderAppAt('/');
    await screen.findAllByRole('option', { name: 'Los Angeles (LAX)' });
    expect(await axeViolations(container)).toEqual([]);
  });

  it('Home hotels tab has no axe violations', async () => {
    const user = userEvent.setup();
    const { container } = renderAppAt('/');
    await user.click(screen.getByRole('button', { name: /Hotels/ }));
    expect(await axeViolations(container)).toEqual([]);
  });

  it('Flight results have no axe violations', async () => {
    const { container } = renderAppAt(FLIGHT_URL);
    await screen.findByText('TestAir');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('Hotel results have no axe violations', async () => {
    const { container } = renderAppAt(HOTEL_URL);
    await screen.findByText('Test Inn');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('Auth page (login and register) has no axe violations', async () => {
    const user = userEvent.setup();
    const { container } = renderAppAt('/auth');
    expect(await axeViolations(container)).toEqual([]);
    await user.click(screen.getByRole('button', { name: /Register/ }));
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('Every form control has an accessible name (NFR-3 / QWAC-8)', () => {
  const pages: [string, string][] = [
    ['Home flights form', '/'],
    ['Flight results filters', FLIGHT_URL],
    ['Hotel results filters', HOTEL_URL],
    ['Auth page', '/auth'],
  ];

  it.each(pages)('%s', async (_name, path) => {
    const { container } = renderAppAt(path);
    await screen.findAllByRole('heading');
    const controls = container.querySelectorAll('input:not([type=hidden]), select, textarea');
    expect(controls.length).toBeGreaterThan(0);
    controls.forEach((control) => {
      const id = control.getAttribute('id');
      const label = id ? container.querySelector(`label[for="${id}"]`) : null;
      const named = Boolean(label?.textContent?.trim()) || Boolean(control.getAttribute('aria-label'));
      expect(named, `unnamed control: ${control.outerHTML}`).toBe(true);
    });
  });

  it('Hotel search form controls are named', async () => {
    const user = userEvent.setup();
    renderAppAt('/');
    await user.click(screen.getByRole('button', { name: /Hotels/ }));
    for (const name of ['City', 'Check-in', 'Check-out', 'Guests']) {
      expect(screen.getByLabelText(name)).toBeTruthy();
    }
  });
});

describe('Keyboard operability (NFR-3 / QWAC-8)', () => {
  it('tabs through the flight search form in visual order', async () => {
    const user = userEvent.setup();
    renderAppAt('/');
    await screen.findAllByRole('option', { name: 'Los Angeles (LAX)' });
    screen.getByLabelText('From').focus();
    const order: string[] = [];
    for (let i = 0; i < 4; i++) {
      await user.tab();
      order.push(document.activeElement?.id ?? '');
    }
    expect(order).toEqual(['airport-destination', 'departure_date', 'passengers', '']);
    expect((document.activeElement as HTMLElement).textContent).toBe('Search Flights');
  });

  it('submits the flight search with Enter', async () => {
    const user = userEvent.setup();
    renderAppAt('/');
    await screen.findAllByRole('option', { name: 'Los Angeles (LAX)' });
    await user.selectOptions(screen.getByLabelText('To'), 'Los Angeles (LAX)');
    screen.getByLabelText('Departure date').focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByText('TestAir')).toBeTruthy();
    expect(api.searchFlights).toHaveBeenCalledWith(
      expect.objectContaining({ origin: 'New York (JFK)', destination: 'Los Angeles (LAX)' })
    );
  });

  it('operates the hotel tab and submits the hotel search with Enter', async () => {
    const user = userEvent.setup();
    renderAppAt('/');
    const hotelsTab = screen.getByRole('button', { name: /Hotels/ });
    hotelsTab.focus();
    await user.keyboard('{Enter}');
    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText('City'));
    await user.keyboard('Paris{Enter}');
    expect(await screen.findByText('Test Inn')).toBeTruthy();
    expect(api.searchHotels).toHaveBeenCalledWith(expect.objectContaining({ city: 'Paris' }));
  });

  it('reaches every Auth control by Tab and submits with Enter', async () => {
    vi.mocked(api.login).mockResolvedValue({ token: 'jwt', user: { id: 'u', name: 'Ada', email: 'a@b.co', role: 'user' } });
    const user = userEvent.setup();
    renderAppAt('/auth');
    screen.getByLabelText('Email').focus();
    await user.keyboard('ada@example.com');
    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText('Password'));
    await user.keyboard('password123');
    await user.tab();
    expect((document.activeElement as HTMLElement).textContent).toBe('Sign in');
    await user.tab();
    expect((document.activeElement as HTMLElement).textContent).toMatch(/Register/);
    screen.getByLabelText('Password').focus();
    await user.keyboard('{Enter}');
    await screen.findByText('Hi, Ada');
    expect(api.login).toHaveBeenCalledWith('ada@example.com', 'password123');
  });
});

describe('API failure shows a clear message, never the raw error (NFR-5)', () => {
  it('flight results', async () => {
    vi.mocked(api.searchFlights).mockRejectedValue(new Error('ECONNREFUSED 10.0.0.1:3001 stack at x.js:9'));
    renderAppAt(FLIGHT_URL);
    expect((await screen.findByRole('alert')).textContent).toBe('Something went wrong while searching. Please try again.');
    expect(document.body.textContent).not.toMatch(/ECONNREFUSED|stack|x\.js/);
  });

  it('hotel results', async () => {
    vi.mocked(api.searchHotels).mockRejectedValue(new Error('ECONNREFUSED 10.0.0.1:3001 stack at x.js:9'));
    renderAppAt(HOTEL_URL);
    expect((await screen.findByRole('alert')).textContent).toBe('Something went wrong while searching. Please try again.');
    expect(document.body.textContent).not.toMatch(/ECONNREFUSED|stack|x\.js/);
  });
});
