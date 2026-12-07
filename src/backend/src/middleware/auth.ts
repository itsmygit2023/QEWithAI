import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../types';
import { resolveJwtSecret } from '../config';

const JWT_ALGORITHM = 'HS256';

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export function verifyToken(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header' });
    return;
  }
  const token = authHeader.slice(7);
  try {
    req.user = jwt.verify(token, resolveJwtSecret(process.env), { algorithms: [JWT_ALGORITHM] }) as JwtPayload;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, resolveJwtSecret(process.env), { algorithm: JWT_ALGORITHM, expiresIn: '7d' });
}
