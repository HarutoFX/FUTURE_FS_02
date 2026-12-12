import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from '../utils/cookieOptions.js';

const signToken = (adminId) => {
  if (!env.jwtSecret) {
    throw new AppError('Server authentication secret is not configured.', 500);
  }
  return jwt.sign({ id: adminId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

/**
 * POST /api/auth/login
 * Authenticates an admin and sets an HttpOnly JWT cookie.
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const admin = await Admin.findOne({ email: email.toLowerCase() }).select(
    '+passwordHash'
  );

  if (!admin || !(await admin.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken(admin._id.toString());
  res.cookie(env.cookieName, token, getAuthCookieOptions());

  res.status(200).json({
    success: true,
    admin: {
      id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
  });
});

/**
 * POST /api/auth/logout
 * Clears the HttpOnly authentication cookie.
 */
export const logout = (_req, res) => {
  res.clearCookie(env.cookieName, getClearAuthCookieOptions());
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated admin profile.
 */
export const getMe = (req, res) => {
  res.status(200).json({
    success: true,
    admin: {
      id: req.admin._id,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role,
    },
  });
};
