import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import * as api from './api';

vi.mock('./api');

function renderAppAt(path: string) {
  window.history.pushState({}, '', path);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  vi.mocked(api.getAirports).mockResolvedValue(['New York (JFK)', 'Los Angeles (LAX)']);
});

describe('App routing (FR-1, FR-2, FR-3 / QWAC-1, QWAC-2, QWAC-3)', () => {
  it('renders Home at /', () => {
    renderAppAt('/');
    expect(screen.getByRole('heading', { name: 'Find your next adventure' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Search Flights' })).toBeTruthy();
  });

  it('renders flight results at /flights', () => {
    renderAppAt('/flights');
    expect(screen.getByText('Enter an origin and destination to search.')).toBeTruthy();
  });

  it('renders hotel results at /hotels', () => {
    renderAppAt('/hotels');
    expect(screen.getByText('Enter a city to search.')).toBeTruthy();
  });

  it('renders the Auth page at /auth', () => {
    renderAppAt('/auth');
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeTruthy();
  });

  it('shows the shared header on every page', () => {
    renderAppAt('/hotels');
    expect(screen.getByRole('banner')).toBeTruthy();
  });
});
