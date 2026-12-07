import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AxiosError } from 'axios';
import Auth from './Auth';
import Header from '../components/Header';
import * as api from '../api';
import { getToken } from '../auth/session';

vi.mock('../api');

const USER = { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'user' };

function renderAuth() {
  render(
    <MemoryRouter initialEntries={['/auth']}>
      <Header />
      <Routes>
        <Route path="/" element={<p>Home page</p>} />
        <Route path="/auth" element={<Auth />} />
      </Routes>
    </MemoryRouter>
  );
}

function apiError(message: string) {
  const err = new AxiosError('Request failed');
  err.response = { data: { error: message } } as AxiosError['response'];
  return err;
}

async function fillCredentials(user: ReturnType<typeof userEvent.setup>, password: string) {
  await user.type(screen.getByLabelText('Email'), 'ada@example.com');
  await user.type(screen.getByLabelText('Password'), password);
}

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
});

describe('Auth page (FR-1 / QWAC-1)', () => {
  it('shows the login form by default, without a Name field', () => {
    renderAuth();
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeTruthy();
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.getByLabelText('Password')).toBeTruthy();
    expect(screen.queryByLabelText('Name')).toBeNull();
  });

  it('switches to the register tab and back', async () => {
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByRole('button', { name: /Register/ }));
    expect(screen.getByRole('heading', { name: 'Create account' })).toBeTruthy();
    expect(screen.getByLabelText('Name')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Already registered/ }));
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeTruthy();
  });

  it('logs in, stores the token and updates the header', async () => {
    vi.mocked(api.login).mockResolvedValue({ token: 'jwt-1', user: USER });
    const user = userEvent.setup();
    renderAuth();
    await fillCredentials(user, 'password123');
    await user.keyboard('{Enter}');
    expect(await screen.findByText('Home page')).toBeTruthy();
    expect(api.login).toHaveBeenCalledWith('ada@example.com', 'password123');
    expect(getToken()).toBe('jwt-1');
    expect(await screen.findByText('Hi, Ada')).toBeTruthy();
  });

  it('registers a new account and submits with Enter', async () => {
    vi.mocked(api.register).mockResolvedValue({ token: 'jwt-2', user: USER });
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByRole('button', { name: /Register/ }));
    await user.type(screen.getByLabelText('Name'), 'Ada');
    await fillCredentials(user, 'password123');
    await user.keyboard('{Enter}');
    expect(await screen.findByText('Home page')).toBeTruthy();
    expect(api.register).toHaveBeenCalledWith('Ada', 'ada@example.com', 'password123');
    expect(getToken()).toBe('jwt-2');
  });

  it('shows the server error message and stores nothing (NFR-5)', async () => {
    vi.mocked(api.login).mockRejectedValue(apiError('Invalid email or password'));
    const user = userEvent.setup();
    renderAuth();
    await fillCredentials(user, 'wrong-password');
    await user.keyboard('{Enter}');
    expect((await screen.findByRole('alert')).textContent).toBe('Invalid email or password');
    expect(getToken()).toBeNull();
  });

  it('shows a generic message for an unexpected failure, not the raw error (NFR-5)', async () => {
    vi.mocked(api.login).mockRejectedValue(new Error('TypeError: internal detail at /srv/app.js:1'));
    const user = userEvent.setup();
    renderAuth();
    await fillCredentials(user, 'password123');
    await user.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Something went wrong'));
    expect(document.body.textContent).not.toContain('internal detail');
  });

  it('clears a shown error when switching tabs', async () => {
    vi.mocked(api.login).mockRejectedValue(apiError('Invalid email or password'));
    const user = userEvent.setup();
    renderAuth();
    await fillCredentials(user, 'wrong-password');
    await user.keyboard('{Enter}');
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: /Register/ }));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
