import { Router } from 'express';
import {
  addFollowUp,
  addNote,
  createLead,
  deleteLead,
  deleteNote,
  getLeadById,
  listLeads,
  updateFollowUp,
  updateLead,
} from '../controllers/leadController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import { leadSubmitRateLimiter } from '../middleware/rateLimiter.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';
import {
  addFollowUpValidation,
  addNoteValidation,
  createLeadValidation,
  deleteNoteValidation,
  leadIdParamValidation,
  listLeadsValidation,
  updateFollowUpValidation,
  updateLeadValidation,
} from '../validators/leadValidator.js';

const router = Router();

// Public contact form submission
router.post(
  '/',
  leadSubmitRateLimiter,
  createLeadValidation,
  handleValidationErrors,
  createLead
);

// Protected admin lead management routes
router.use(protect, requireAdmin);

router.get('/', listLeadsValidation, handleValidationErrors, listLeads);
router.get('/:id', leadIdParamValidation, handleValidationErrors, getLeadById);
router.patch('/:id', updateLeadValidation, handleValidationErrors, updateLead);
router.delete('/:id', leadIdParamValidation, handleValidationErrors, deleteLead);

router.post('/:id/notes', addNoteValidation, handleValidationErrors, addNote);
router.delete(
  '/:id/notes/:noteId',
  deleteNoteValidation,
  handleValidationErrors,
  deleteNote
);

router.post(
  '/:id/follow-ups',
  addFollowUpValidation,
  handleValidationErrors,
  addFollowUp
);
router.patch(
  '/:id/follow-ups/:followUpId',
  updateFollowUpValidation,
  handleValidationErrors,
  updateFollowUp
);

export default router;
