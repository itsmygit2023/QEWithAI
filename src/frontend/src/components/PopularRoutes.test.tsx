import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import PopularRoutes from './PopularRoutes';

function Probe() {
  const { pathname, search } = useLocation();
  return <div data-testid="loc">{pathname + search}</div>;
}

function renderRoutes() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<PopularRoutes />} />
        <Route path="/flights" element={<Probe />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PopularRoutes (FR-2 / QWAC-11 / DRV-22 / T-33)', () => {
  it('links to /flights with origin and destination but no departure_date', () => {
    renderRoutes();
    fireEvent.click(screen.getByRole('button', { name: /London.*Paris/ }));
    const url = new URL(screen.getByTestId('loc').textContent!, 'http://x');
    expect(url.pathname).toBe('/flights');
    expect(url.searchParams.get('origin')).toBe('London (LHR)');
    expect(url.searchParams.get('destination')).toBe('Paris (CDG)');
    expect(url.searchParams.has('departure_date')).toBe(false);
  });
});
