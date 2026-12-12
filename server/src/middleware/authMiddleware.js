import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Verifies the HttpOnly JWT cookie and attaches the authenticated admin to req.admin.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[env.cookieName];

  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  if (!env.jwtSecret) {
    throw new AppError('Server authentication secret is not configured.', 500);
  }

  const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  const admin = await Admin.findById(decoded.id).select('_id name email role');

  if (!admin) {
    throw new AppError('Authenticated admin account no longer exists.', 401);
  }

  req.admin = admin;
  next();
});

const parseOrigin = (rawUrl) => {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
};

/**
 * Ensures the authenticated user has the admin role and enforces CSRF origin
 * checks on state-changing cookie-authenticated requests.
 */
export const requireAdmin = (req, _res, next) => {
  if (!req.admin || req.admin.role !== 'admin') {
    return next(new AppError('Forbidden: administrator access required.', 403));
  }

  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  if (isMutation) {
    const fetchSite = req.headers['sec-fetch-site'];
    if (fetchSite === 'cross-site') {
      return next(new AppError('Forbidden: cross-site request blocked.', 403));
    }

    const allowedOrigin = parseOrigin(env.clientOrigin);
    const originHeader = req.headers.origin;
    const refererHeader = req.headers.referer;

    if (originHeader !== undefined) {
      const parsedOrigin = parseOrigin(originHeader);
      if (!parsedOrigin || !allowedOrigin || parsedOrigin !== allowedOrigin) {
        return next(new AppError('Forbidden: invalid request origin.', 403));
      }
    } else if (refererHeader !== undefined) {
      const parsedReferer = parseOrigin(refererHeader);
      if (!parsedReferer || !allowedOrigin || parsedReferer !== allowedOrigin) {
        return next(new AppError('Forbidden: invalid request referer.', 403));
      }
    }
  }

  return next();
};
