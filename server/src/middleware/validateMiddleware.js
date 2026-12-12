import { validationResult } from 'express-validator';
import { AppError } from '../utils/AppError.js';

/**
 * Collects express-validator errors and forwards a normalized 400 AppError.
 */
export const handleValidationErrors = (req, _res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const details = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path,
    message: err.msg,
  }));

  return next(new AppError('Validation failed', 400, details));
};
