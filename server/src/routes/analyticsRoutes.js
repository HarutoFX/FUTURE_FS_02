import { Router } from 'express';
import { getAnalyticsSummary } from '../controllers/analyticsController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, requireAdmin);
router.get('/summary', getAnalyticsSummary);

export default router;
