import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../types';
import { signToken } from '../middleware/auth';

export const authRouter = Router();

const users = new Map<string, User>();

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

authRouter.post('/register', async (req: Request, res: Response): Promise<void> => {
  const { name, email, password } = req.body as { name?: string; email?: string; password?: string };

  if (!name || !email || !password) {
    res.status(400).json({ error: 'name, email and password are required' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Invalid email address' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters' });
    return;
  }
  if (users.has(email.toLowerCase())) {
    res.status(409).json({ error: 'An account with that email already exists' });
    return;
  }

  const password_hash = await bcrypt.hash(password, 10);
  const user: User = {
    id: generateId(),
    name: name.trim(),
    email: email.toLowerCase(),
    password_hash,
    role: 'traveller',
    created_at: new Date().toISOString(),
  };
  users.set(user.email, user);

  const token = signToken({ userId: user.id, email: user.email });
  res.status(201).json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

authRouter.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    res.status(400).json({ error: 'email and password are required' });
    return;
  }

  const user = users.get(email.toLowerCase());
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const token = signToken({ userId: user.id, email: user.email });
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

export { users };
