import { Router } from 'express';
import {
  createScheme,
  getSchemeById,
  getSchemes,
  updateScheme,
  deleteScheme,
  createSchemeRequest,
  getUserSchemeRequests,
  getSchemeRequests,
  updateSchemeRequestStatus,
  getSchemeStats,
} from './schemes.controller';
import { authMiddleware, authorize } from '@/middlewares/auth.middleware';
import { validateRequest, validateQuery, validateParams } from '@/middlewares/validation.middleware';
import Joi from 'joi';

const router = Router();

// Validation schemas
const createSchemeSchema = Joi.object({
  title: Joi.string().min(5).max(200).required(),
  description: Joi.string().min(10).required(),
  category: Joi.string().valid(
    'education', 'healthcare', 'employment', 'financial', 
    'skill_development', 'entrepreneurship', 'legal_aid', 'other'
  ).required(),
  eligibility: Joi.array().items(Joi.string().min(1)).min(1).required(),
  benefits: Joi.array().items(Joi.string().min(1)).min(1).required(),
  requiredDocuments: Joi.array().items(Joi.string().min(1)).required(),
  applicationProcess: Joi.string().min(10).required(),
  contactInfo: Joi.object({
    phone: Joi.string().pattern(/^[6-9]\d{9}$/).optional(),
    email: Joi.string().email().optional(),
    website: Joi.string().uri().optional(),
    address: Joi.string().optional(),
  }).required(),
  state: Joi.string().min(2).max(50).required(),
  district: Joi.string().min(2).max(50).optional(),
});

const updateSchemeSchema = Joi.object({
  title: Joi.string().min(5).max(200).optional(),
  description: Joi.string().min(10).optional(),
  category: Joi.string().valid(
    'education', 'healthcare', 'employment', 'financial', 
    'skill_development', 'entrepreneurship', 'legal_aid', 'other'
  ).optional(),
  eligibility: Joi.array().items(Joi.string().min(1)).optional(),
  benefits: Joi.array().items(Joi.string().min(1)).optional(),
  requiredDocuments: Joi.array().items(Joi.string().min(1)).optional(),
  applicationProcess: Joi.string().min(10).optional(),
  contactInfo: Joi.object({
    phone: Joi.string().pattern(/^[6-9]\d{9}$/).optional(),
    email: Joi.string().email().optional(),
    website: Joi.string().uri().optional(),
    address: Joi.string().optional(),
  }).optional(),
  state: Joi.string().min(2).max(50).optional(),
  district: Joi.string().min(2).max(50).optional(),
  isActive: Joi.boolean().optional(),
});

const schemeFilterSchema = Joi.object({
  category: Joi.string().valid(
    'education', 'healthcare', 'employment', 'financial', 
    'skill_development', 'entrepreneurship', 'legal_aid', 'other'
  ).optional(),
  state: Joi.string().optional(),
  district: Joi.string().optional(),
  search: Joi.string().optional(),
  isActive: Joi.boolean().optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  sort: Joi.string().valid('title', 'createdAt', 'updatedAt').optional(),
  order: Joi.string().valid('asc', 'desc').default('desc'),
});

const createSchemeRequestSchema = Joi.object({
  schemeId: Joi.string().required(),
  applicationData: Joi.object().required(),
  documents: Joi.array().items(Joi.string()).optional(),
  notes: Joi.string().optional(),
});

const updateSchemeRequestSchema = Joi.object({
  status: Joi.string().valid('pending', 'approved', 'rejected', 'in_progress').optional(),
  notes: Joi.string().optional(),
});

const mongoIdSchema = Joi.object({
  id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
});

const requestIdSchema = Joi.object({
  requestId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
});

// Public routes
router.get('/', validateQuery(schemeFilterSchema), getSchemes);
router.get('/stats', getSchemeStats);
router.get('/:id', validateParams(mongoIdSchema), getSchemeById);

// Protected routes
router.post('/request', authMiddleware, validateRequest(createSchemeRequestSchema), createSchemeRequest);
router.get('/user/requests', authMiddleware, getUserSchemeRequests);

// Admin/NGO routes
router.post('/', authMiddleware, authorize('admin', 'ngo'), validateRequest(createSchemeSchema), createScheme);
router.put('/:id', authMiddleware, authorize('admin', 'ngo'), validateParams(mongoIdSchema), validateRequest(updateSchemeSchema), updateScheme);
router.delete('/:id', authMiddleware, authorize('admin', 'ngo'), validateParams(mongoIdSchema), deleteScheme);
router.get('/:schemeId/requests', authMiddleware, authorize('admin', 'ngo'), validateParams({ schemeId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required() }), getSchemeRequests);
router.put('/requests/:requestId', authMiddleware, authorize('admin', 'ngo'), validateParams(requestIdSchema), validateRequest(updateSchemeRequestSchema), updateSchemeRequestStatus);

export default router;