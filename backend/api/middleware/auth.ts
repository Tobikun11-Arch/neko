import {Request, Response, NextFunction} from 'express';
import jwt from 'jsonwebtoken';
import {env} from '../config/env';
import {ApiError} from '../utils/error';
import {ACCESS_TOKEN_COOKIE} from '../constants/cookies';
import {ErrorCodes} from '../constants/errorCodes';
import {AccountType, Role} from '../constants/roles';

export type JwtPayload = {
  userId: string;
  type?: AccountType;
  role?: Role;
};

declare global {
  namespace Express {
    interface Request {
      auth?: JwtPayload;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  let token: string | undefined;

  if (header) {
    const [scheme, value] = header.split(' ');
    if (scheme === 'Bearer' && value) {
      token = value;
    }
  }

  if (!token) {
    token = req.cookies?.[ACCESS_TOKEN_COOKIE] as string | undefined;
  }

  if (!token) {
    return next(new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Missing access token'));
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.auth = payload;
    return next();
  } catch {
    return next(new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Invalid token'));
  }
}

/**
 * Reads the session if there is a valid one, but lets anonymous requests through
 * (e.g. donations: anyone can give, signed-in guardians get it in their history).
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[ACCESS_TOKEN_COOKIE] as string | undefined;
  if (token) {
    try {
      req.auth = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    } catch {
      // expired or invalid: treat as anonymous
    }
  }
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) {
    return next(new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated'));
  }

  if (req.auth.type !== 'admin') {
    return next(new ApiError(403, ErrorCodes.FORBIDDEN, 'Admin access required'));
  }

  return next();
}

/** Use after requireAuth. Allows only the listed roles, e.g. requireRole('super_admin'). */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated'));
    }

    if (!req.auth.role || !roles.includes(req.auth.role)) {
      return next(new ApiError(403, ErrorCodes.FORBIDDEN, 'You do not have access to this'));
    }

    return next();
  };
}