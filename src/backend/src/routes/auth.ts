import { randomUUID } from 'node:crypto';
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../types';
import { signToken } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { createAuthRateLimiter } from '../middleware/rateLimit';
import { MAX_EMAIL_LENGTH, MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH } from '../utils/validation';

export const authRouter = Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const BCRYPT_ROUNDS = 10;

const users = new Map<string, User>();

authRouter.use(['/register', '/login'], createAuthRateLimiter());

type Fields = Record<string, unknown>;

const isMissing = (value: unknown): boolean => value === undefined || value === null || value === '';

/** Returns an error message when a field is not a string or exceeds its limit, otherwise null. */
function checkText(label: string, value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return `${label} must be a string`;
  return value.length > maxLength ? `${label} must be at most ${maxLength} characters` : null;
}

/** Returns an error message for an invalid registration body, or null when valid. */
function validateRegistration({ name, email, password }: Fields): string | null {
  if (isMissing(name) || isMissing(email) || isMissing(password)) return 'name, email and password are required';
  const typeError =
    checkText('name', name, MAX_NAME_LENGTH) ??
    checkText('email', email, MAX_EMAIL_LENGTH) ??
    checkText('password', password, MAX_PASSWORD_LENGTH);
  if (typeError) return typeError;
  if (!(name as string).trim()) return 'name, email and password are required';
  if (!EMAIL_PATTERN.test(email as string)) return 'Invalid email address';
  if ((password as string).length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  return null;
}

/** Returns an error message for an invalid login body, or null when valid. */
function validateLogin({ email, password }: Fields): string | null {
  if (isMissing(email) || isMissing(password)) return 'email and password are required';
  return checkText('email', email, MAX_EMAIL_LENGTH) ?? checkText('password', password, MAX_PASSWORD_LENGTH);
}

function authResponse(user: User) {
  return {
    token: signToken({ userId: user.id, email: user.email }),
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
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
  const valid = user !== undefined && (await bcrypt.compare(body.password as string, user.password_hash));
  if (!user || !valid) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  res.json(authResponse(user));
}));
