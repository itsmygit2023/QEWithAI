import { randomBytes } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { authResponse } from '../src/routes/auth';
import { User } from '../src/types';

// NFR-6 / FR-1 / QWAC-9, QWAC-10, QWAC-18; NFR-4 regression (DRV-07)
const makeUser = (over: Partial<User> = {}): User => ({
  id: 'u1',
  name: 'Ada',
  email: 'ada@example.com',
  password_hash: randomBytes(12).toString('hex'),
  role: 'traveller',
  created_at: '2026-01-01T00:00:00.000Z',
  ...over,
});

describe('authResponse (NFR-6 / QWAC-9, QWAC-10, QWAC-18)', () => {
  it('returns the user projection unchanged when all fields are present', () => {
    const res = authResponse(makeUser());
    expect(res.token).toEqual(expect.any(String));
    expect(res.user).toEqual({ id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'traveller' });
  });

  it('emits Not Found for missing or blank user fields', () => {
    const res = authResponse(makeUser({ name: '   ', role: undefined as unknown as User['role'] }));
    expect(res.user.name).toBe('Not Found');
    expect(res.user.role).toBe('Not Found');
    expect(res.user.id).toBe('u1');
  });

  it('never exposes credentials (NFR-4)', () => {
    const user = makeUser();
    const json = JSON.stringify(authResponse(user));
    expect(json).not.toContain('password');
    expect(json).not.toContain(user.password_hash);
    expect(json).not.toContain('created_at');
  });

  it('never exposes credentials even when user fields are missing (NFR-4)', () => {
    const json = JSON.stringify(authResponse(makeUser({ name: '' })));
    expect(json).not.toContain('password_hash');
  });
});
