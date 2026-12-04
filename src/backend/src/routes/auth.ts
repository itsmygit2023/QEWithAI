import { randomUUID } from 'node:crypto';
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../types';
import { signToken } from '../middleware/auth';

export const authRouter = Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const BCRYPT_ROUNDS = 10;

const users = new Map<string, User>();

interface RegistrationBody {
  name?: string;
  email?: string;
  password?: string;
}

/** Returns an error message for an invalid registration body, or null when valid. */
function validateRegistration({ name, email, password }: RegistrationBody): string | null {
  if (!name || !email || !password) return 'name, email and password are required';
  if (!EMAIL_PATTERN.test(email)) return 'Invalid email address';
  if (password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  return null;
}

function authResponse(user: User) {
  return {
    token: signToken({ userId: user.id, email: user.email }),
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}

authRouter.post('/register', async (req: Request, res: Response): Promise<void> => {
  const body = req.body as RegistrationBody;

  const validationError = validateRegistration(body);
  if (validationError) {
    res.status(400).json({ error: validationError });
    return;
  }

  const email = body.email!.toLowerCase();
  if (users.has(email)) {
    res.status(409).json({ error: 'An account with that email already exists' });
    return;
  }

  const user: User = {
    id: randomUUID(),
    name: body.name!.trim(),
    email,
    password_hash: await bcrypt.hash(body.password!, BCRYPT_ROUNDS),
    role: 'traveller',
    created_at: new Date().toISOString(),
  };
  users.set(user.email, user);

  res.status(201).json(authResponse(user));
});

authRouter.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    res.status(400).json({ error: 'email and password are required' });
    return;
  }

  const user = users.get(email.toLowerCase());
  const valid = user !== undefined && (await bcrypt.compare(password, user.password_hash));
  if (!user || !valid) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  res.json(authResponse(user));
});
