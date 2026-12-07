import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Header from './Header';
import { saveSession, getToken, getUser } from '../auth/session';

const USER = { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'user' };

function renderHeader() {
  render(<MemoryRouter><Header /></MemoryRouter>);
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Header (FR-1 / QWAC-1)', () => {
  it('offers Sign in when signed out', () => {
    renderHeader();
    expect(screen.getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe('/auth');
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();
  });

  it('greets the user and offers Sign out when signed in', () => {
    saveSession('tok', USER);
    renderHeader();
    expect(screen.getByText('Hi, Ada')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull();
  });

  it('clears the stored session and reloads on logout', () => {
    saveSession('tok', USER);
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    renderHeader();
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(getToken()).toBeNull();
    expect(getUser()).toBeNull();
    expect(reload).toHaveBeenCalled();
  });

  it('exposes banner and navigation landmarks (NFR-3 / QWAC-8)', () => {
    renderHeader();
    expect(screen.getByRole('navigation')).toBeTruthy();
    expect(screen.getByRole('banner')).toBeTruthy();
  });
});
