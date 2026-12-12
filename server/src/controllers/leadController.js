import { Lead } from '../models/Lead.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const UPDATABLE_FIELDS = [
  'name',
  'email',
  'phone',
  'company',
  'source',
  'message',
  'status',
];

/**
 * POST /api/leads
 * Public endpoint for website contact form submissions.
 */
export const createLead = asyncHandler(async (req, res) => {
  const { name, email, phone, company, source, message } = req.body;

  const lead = await Lead.create({
    name,
    email,
    phone: phone || '',
    company: company || '',
    source: source || 'Website Form',
    message: message || '',
    status: 'New',
  });

  res.status(201).json({
    success: true,
    message: 'Lead submitted successfully',
    lead,
  });
});

/**
 * GET /api/leads
 * Admin endpoint to search, filter, sort, and paginate leads.
 */
export const listLeads = asyncHandler(async (req, res) => {
  const {
    q = '',
    status,
    source,
    sort = 'newest',
    page = 1,
    limit = 20,
  } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (source) filter.source = source;

  const trimmedQuery = String(q).trim();
  if (trimmedQuery) {
    const safePattern = new RegExp(escapeRegex(trimmedQuery), 'i');
    filter.$or = [
      { name: safePattern },
      { email: safePattern },
      { company: safePattern },
    ];
  }

  const pageNum = Number(page) || 1;
  const limitNum = Number(limit) || 20;
  const skip = (pageNum - 1) * limitNum;
  const sortOrder = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

  const [leads, total] = await Promise.all([
    Lead.find(filter).sort(sortOrder).skip(skip).limit(limitNum),
    Lead.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    leads,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

/**
 * GET /api/leads/:id
 * Admin endpoint to retrieve a single lead with notes and follow-ups.
 */
export const getLeadById = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) {
    throw new AppError('Lead not found', 404);
  }

  res.status(200).json({
    success: true,
    lead,
  });
});

/**
 * PATCH /api/leads/:id
 * Admin endpoint to update lead fields and manage status/timestamps.
 */
export const updateLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) {
    throw new AppError('Lead not found', 404);
  }

  const previousStatus = lead.status;

  for (const field of UPDATABLE_FIELDS) {
    if (req.body[field] !== undefined) {
      lead[field] = req.body[field];
    }
  }

  if (req.body.status && req.body.status !== previousStatus) {
    const now = new Date();
    if (req.body.status === 'Contacted') {
      lead.lastContactedAt = now;
      lead.convertedAt = null;
    } else if (req.body.status === 'Converted') {
      lead.convertedAt = lead.convertedAt || now;
      lead.lastContactedAt = lead.lastContactedAt || now;
    } else if (req.body.status === 'New') {
      lead.convertedAt = null;
    }
  }

  await lead.save();

  res.status(200).json({
    success: true,
    lead,
  });
});

/**
 * DELETE /api/leads/:id
 * Admin endpoint to delete a lead.
 */
export const deleteLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findByIdAndDelete(req.params.id);
  if (!lead) {
    throw new AppError('Lead not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Lead deleted successfully',
  });
});

/**
 * POST /api/leads/:id/notes
 * Admin endpoint to append a timestamped note to a lead.
 */
export const addNote = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) {
    throw new AppError('Lead not found', 404);
  }

  lead.notes.push({
    content: req.body.content,
    createdBy: req.admin._id,
    createdAt: new Date(),
  });

  await lead.save();

  res.status(201).json({
    success: true,
    lead,
  });
});

/**
 * DELETE /api/leads/:id/notes/:noteId
 * Admin endpoint to delete a note from a lead.
 */
export const deleteNote = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) {
    throw new AppError('Lead not found', 404);
  }

  const note = lead.notes.id(req.params.noteId);
  if (!note) {
    throw new AppError('Note not found', 404);
  }

  note.deleteOne();
  await lead.save();

  res.status(200).json({
    success: true,
    lead,
  });
});

/**
 * POST /api/leads/:id/follow-ups
 * Admin endpoint to schedule a follow-up on a lead.
 */
export const addFollowUp = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) {
    throw new AppError('Lead not found', 404);
  }

  lead.followUps.push({
    title: req.body.title,
    dueDate: new Date(req.body.dueDate),
    completed: false,
    completedAt: null,
    createdBy: req.admin._id,
    createdAt: new Date(),
  });

  await lead.save();

  res.status(201).json({
    success: true,
    lead,
  });
});

/**
 * PATCH /api/leads/:id/follow-ups/:followUpId
 * Admin endpoint to update or toggle completion of a follow-up.
 */
export const updateFollowUp = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) {
    throw new AppError('Lead not found', 404);
  }

  const followUp = lead.followUps.id(req.params.followUpId);
  if (!followUp) {
    throw new AppError('Follow-up not found', 404);
  }

  if (req.body.title !== undefined) {
    followUp.title = req.body.title;
  }
  if (req.body.dueDate !== undefined) {
    followUp.dueDate = new Date(req.body.dueDate);
  }
  if (req.body.completed !== undefined) {
    followUp.completed = req.body.completed;
    followUp.completedAt = req.body.completed ? new Date() : null;
  }

  await lead.save();

  res.status(200).json({
    success: true,
    lead,
  });
});
