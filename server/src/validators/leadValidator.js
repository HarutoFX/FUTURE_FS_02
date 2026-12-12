import { body, param, query } from 'express-validator';
import { LEAD_SOURCES, LEAD_STATUSES } from '../models/Lead.js';

export const createLeadValidation = [
  body('name')
    .isString()
    .withMessage('Name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('phone')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Phone must be a string')
    .trim()
    .isLength({ max: 30 })
    .withMessage('Phone cannot exceed 30 characters'),
  body('company')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Company must be a string')
    .trim()
    .isLength({ max: 120 })
    .withMessage('Company cannot exceed 120 characters'),
  body('source')
    .optional()
    .isIn(LEAD_SOURCES)
    .withMessage(`Source must be one of: ${LEAD_SOURCES.join(', ')}`),
  body('message')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Message must be a string')
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Message cannot exceed 3000 characters'),
];

export const listLeadsValidation = [
  query('q').optional().isString().trim().isLength({ max: 100 }),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(LEAD_STATUSES)
    .withMessage(`Status must be one of: ${LEAD_STATUSES.join(', ')}`),
  query('source')
    .optional({ values: 'falsy' })
    .isIn(LEAD_SOURCES)
    .withMessage(`Source must be one of: ${LEAD_SOURCES.join(', ')}`),
  query('sort').optional().isIn(['newest', 'oldest']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

export const leadIdParamValidation = [
  param('id').isMongoId().withMessage('Invalid lead ID format'),
];

export const updateLeadValidation = [
  ...leadIdParamValidation,
  body('name')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .optional()
    .isString()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('phone')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 30 })
    .withMessage('Phone cannot exceed 30 characters'),
  body('company')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Company cannot exceed 120 characters'),
  body('source')
    .optional()
    .isIn(LEAD_SOURCES)
    .withMessage(`Source must be one of: ${LEAD_SOURCES.join(', ')}`),
  body('message')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Message cannot exceed 3000 characters'),
  body('status')
    .optional()
    .isIn(LEAD_STATUSES)
    .withMessage(`Status must be one of: ${LEAD_STATUSES.join(', ')}`),
];

export const addNoteValidation = [
  ...leadIdParamValidation,
  body('content')
    .isString()
    .withMessage('Note content must be a string')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Note content must be between 1 and 2000 characters'),
];

export const deleteNoteValidation = [
  ...leadIdParamValidation,
  param('noteId').isMongoId().withMessage('Invalid note ID format'),
];

export const addFollowUpValidation = [
  ...leadIdParamValidation,
  body('title')
    .isString()
    .withMessage('Follow-up title must be a string')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Follow-up title must be between 1 and 200 characters'),
  body('dueDate')
    .notEmpty()
    .withMessage('Due date is required')
    .isISO8601()
    .withMessage('Due date must be a valid ISO-8601 date'),
];

export const updateFollowUpValidation = [
  ...leadIdParamValidation,
  param('followUpId').isMongoId().withMessage('Invalid follow-up ID format'),
  body('title')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Follow-up title must be between 1 and 200 characters'),
  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('Due date must be a valid ISO-8601 date'),
  body('completed')
    .optional()
    .isBoolean()
    .withMessage('Completed must be a boolean')
    .toBoolean(),
];
