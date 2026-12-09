import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { User } from '../models/user.model';
import { ApiError } from '../utils/apiError';
import { verifyAuthToken } from '../utils/jwt';

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cookieToken = req.cookies?.[env.COOKIE_NAME] as string | undefined;
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : undefined;

    const token = cookieToken || bearerToken;

    if (!token) {
      next(ApiError.unauthorized('Authentication required. Please log in.'));
      return;
    }

    // If authenticating via cookie on state-changing routes, validate Origin when provided
    const isMutating = !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase());
    if (cookieToken && isMutating && req.headers.origin) {
      if (!env.CORS_ORIGINS.includes(req.headers.origin)) {
        next(ApiError.forbidden('Request origin is not permitted.'));
        return;
      }
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch {
      next(ApiError.unauthorized('Invalid or expired session. Please log in again.'));
      return;
    }

    const user = await User.findById(payload.sub).select('_id email name');
    if (!user) {
      next(ApiError.unauthorized('User account no longer exists.'));
      return;
    }

    req.user = {
      id: String(user._id),
      email: user.email,
      name: user.name,
    };

    next();
  } catch (error) {
    next(error);
  }
}
