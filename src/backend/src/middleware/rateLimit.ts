import { Request, Response, NextFunction, RequestHandler } from 'express';
import { readPositiveInt } from '../config';

export interface RateLimitOptions {
  windowMs: number;
  max: number;
}

const PRUNE_THRESHOLD = 1000;

/** Simple in-memory fixed-window limiter keyed by client IP. Responds 429 once `max` hits occur within `windowMs`. */
export function createRateLimiter({ windowMs, max }: RateLimitOptions): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();

  const prune = (now: number): void => {
    for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
  };

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    if (hits.size > PRUNE_THRESHOLD) prune(now);
    const key = req.ip ?? 'unknown';
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    entry.count += 1;
    if (entry.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      res.status(429).json({ error: 'Too many requests, please try again later' });
      return;
    }
    next();
  };
}

const TEST_MAX = 1_000_000;

/** Limiter for /api/auth/login and /register. Configure via AUTH_RATE_LIMIT_MAX / AUTH_RATE_LIMIT_WINDOW_MS; effectively off under NODE_ENV=test. */
export function createAuthRateLimiter(env: NodeJS.ProcessEnv = process.env): RequestHandler {
  const defaultMax = env.NODE_ENV === 'test' ? TEST_MAX : 20;
  return createRateLimiter({
    windowMs: readPositiveInt(env, 'AUTH_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
    max: readPositiveInt(env, 'AUTH_RATE_LIMIT_MAX', defaultMax),
  });
}
