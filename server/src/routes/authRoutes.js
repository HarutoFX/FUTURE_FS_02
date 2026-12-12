import { Router } from 'express';
import { getMe, login, logout } from '../controllers/authController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';
import { loginValidation } from '../validators/authValidator.js';

const router = Router();

router.post(
  '/login',
  authRateLimiter,
  loginValidation,
  handleValidationErrors,
  login
);

router.post('/logout', protect, requireAdmin, logout);
router.get('/me', protect, requireAdmin, getMe);

export default router;
