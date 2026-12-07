import { Request, Response, NextFunction, RequestHandler } from 'express';

/** Wraps an async route handler so a rejected promise is forwarded to the error middleware (E-2). */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>
): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}
