import { describe, it, expect, vi } from 'vitest';
import type { Response } from 'express';
import { signToken, verifyToken, AuthRequest } from '../src/middleware/auth';

function run(authorization?: string) {
  const req = { headers: { authorization } } as AuthRequest;
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() } as unknown as Response;
  const next = vi.fn();
  verifyToken(req, res, next);
  return { req, res, next };
}

describe('verifyToken (NFR-2)', () => {
  it('accepts a valid bearer token and attaches the user', () => {
    const { req, next } = run(`Bearer ${signToken({ userId: 'u1', email: 'a@b.co' })}`);
    expect(next).toHaveBeenCalled();
    expect(req.user).toMatchObject({ userId: 'u1', email: 'a@b.co' });
  });

  it('rejects a missing header with 401', () => {
    const { res, next } = run(undefined);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects a malformed token with 401', () => {
    const { res, next } = run('Bearer not-a-jwt');
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
