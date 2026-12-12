import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Handles unmatched routes with a 404 AppError.
 */
export const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

/**
 * Normalizes Mongoose, JWT, and operational errors into consistent JSON responses.
 */
export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value for ${duplicateField}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token';
  }

  if (statusCode >= 500) {
    console.error('[Server Error]', err);
    if (env.isProduction && !err.isOperational) {
      message = 'Internal server error';
      details = null;
    }
  }

  const response = {
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(!env.isProduction && statusCode >= 500 ? { stack: err.stack } : {}),
  };

  res.status(statusCode).json(response);
};
