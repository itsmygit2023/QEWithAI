import { randomUUID } from 'node:crypto';
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../types';
import { signToken } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { createAuthRateLimiter } from '../middleware/rateLimit';
import { mapNotFound } from '../lib/respond';
import { Fields, validateLogin, validateRegistration } from '../utils/validation';

export const authRouter = Router();

const BCRYPT_ROUNDS = 10;

const users = new Map<string, User>();

// Compared against when the email is unknown, so unknown and wrong-password logins take the same time.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('timing-equalisation-only', BCRYPT_ROUNDS);

authRouter.use(['/register', '/login'], createAuthRateLimiter());

export function authResponse(user: User) {
  return {
    token: signToken({ userId: user.id, email: user.email }),
    user: mapNotFound({ id: user.id, name: user.name, email: user.email, role: user.role }),
  };
}

authRouter.post('/register', asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const body = (req.body ?? {}) as Fields;

  const validationError = validateRegistration(body);
  if (validationError) {
    res.status(400).json({ error: validationError });
    return;
  }

  const email = (body.email as string).toLowerCase();
  if (users.has(email)) {
    res.status(409).json({ error: 'An account with that email already exists' });
    return;
  }

  const user: User = {
    id: randomUUID(),
    name: (body.name as string).trim(),
    email,
    password_hash: await bcrypt.hash(body.password as string, BCRYPT_ROUNDS),
    role: 'traveller',
    created_at: new Date().toISOString(),
  };
  users.set(user.email, user);

  res.status(201).json(authResponse(user));
}));

authRouter.post('/login', asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const body = (req.body ?? {}) as Fields;

  const validationError = validateLogin(body);
  if (validationError) {
    res.status(400).json({ error: validationError });
    return;
  }

  const user = users.get((body.email as string).toLowerCase());
  const valid = await bcrypt.compare(body.password as string, user?.password_hash ?? DUMMY_PASSWORD_HASH);
  if (!user || !valid) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  res.json(authResponse(user));
}));
