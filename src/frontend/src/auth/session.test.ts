import { describe, it, expect, beforeEach, vi } from 'vitest';
import { clearSession, getToken, getUser, saveSession } from './session';

const user = { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'traveller' };

/** In-memory Storage; newer Node versions define a global localStorage that shadows jsdom's. */
function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => { data.delete(key); },
    setItem: (key, value) => { data.set(key, String(value)); },
  };
}

describe('session', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
  });

  it('returns nothing when signed out', () => {
    expect(getToken()).toBeNull();
    expect(getUser()).toBeNull();
  });

  it('stores and returns the token and user', () => {
    saveSession('tok', user);
    expect(getToken()).toBe('tok');
    expect(getUser()).toEqual(user);
  });

  it('clears the session', () => {
    saveSession('tok', user);
    clearSession();
    expect(getToken()).toBeNull();
    expect(getUser()).toBeNull();
  });

  it('treats corrupted stored user data as signed out', () => {
    localStorage.setItem('user', '{not json');
    expect(getUser()).toBeNull();
  });
});
