import { Request, Response, NextFunction } from 'express';

interface HttpError extends Error {
  type?: string;
}

/**
 * Last-resort error middleware (E-1 / NFR-5). Malformed JSON gives 400, oversized bodies 413; anything
 * else gives a generic 500. Only the message is logged and no stack trace is ever sent to the client.
 */
export function errorHandler(err: HttpError, _req: Request, res: Response, _next: NextFunction): void {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Malformed JSON body' });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request body too large' });
    return;
  }
  console.error(`Unhandled error: ${err?.message ?? 'unknown'}`);
  res.status(500).json({ error: 'Internal server error' });
}
