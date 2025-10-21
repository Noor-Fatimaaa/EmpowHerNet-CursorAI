import { Router } from 'express';
import {
  createGroup,
  getGroupById,
  getGroups,
  updateGroup,
  deleteGroup,
  joinGroup,
  leaveGroup,
  createPost,
  getGroupPosts,
  togglePostLike,
  createComment,
  getPostComments,
  toggleCommentLike,
} from './groups.controller';
import { authMiddleware, optionalAuth } from '@/middlewares/auth.middleware';
import { validateRequest, validateQuery, validateParams } from '@/middlewares/validation.middleware';
import Joi from 'joi';

const router = Router();

// Validation schemas
const createGroupSchema = Joi.object({
  name: Joi.string().min(3).max(100).required(),
  description: Joi.string().min(10).max(500).required(),
  category: Joi.string().min(2).max(50).required(),
  isPublic: Joi.boolean().default(true),
  rules: Joi.array().items(Joi.string().min(1)).optional(),
});

const updateGroupSchema = Joi.object({
  name: Joi.string().min(3).max(100).optional(),
  description: Joi.string().min(10).max(500).optional(),
  category: Joi.string().min(2).max(50).optional(),
  isPublic: Joi.boolean().optional(),
  rules: Joi.array().items(Joi.string().min(1)).optional(),
});

const groupFilterSchema = Joi.object({
  category: Joi.string().optional(),
  search: Joi.string().optional(),
  isPublic: Joi.boolean().optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  sort: Joi.string().valid('name', 'createdAt', 'members').optional(),
  order: Joi.string().valid('asc', 'desc').default('desc'),
});

const createPostSchema = Joi.object({
  groupId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
  content: Joi.string().min(1).max(2000).required(),
  media: Joi.array().items(Joi.string().uri()).optional(),
});

const createCommentSchema = Joi.object({
  postId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
  content: Joi.string().min(1).max(500).required(),
  parentCommentId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).optional(),
});

const mongoIdSchema = Joi.object({
  id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
});

const postIdSchema = Joi.object({
  postId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
});

const commentIdSchema = Joi.object({
  commentId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
});

// Public routes
router.get('/', optionalAuth, validateQuery(groupFilterSchema), getGroups);
router.get('/:id', optionalAuth, validateParams(mongoIdSchema), getGroupById);

// Protected routes
router.post('/', authMiddleware, validateRequest(createGroupSchema), createGroup);
router.put('/:id', authMiddleware, validateParams(mongoIdSchema), validateRequest(updateGroupSchema), updateGroup);
router.delete('/:id', authMiddleware, validateParams(mongoIdSchema), deleteGroup);
router.post('/:id/join', authMiddleware, validateParams(mongoIdSchema), joinGroup);
router.post('/:id/leave', authMiddleware, validateParams(mongoIdSchema), leaveGroup);

// Post routes
router.post('/posts', authMiddleware, validateRequest(createPostSchema), createPost);
router.get('/:id/posts', validateParams(mongoIdSchema), getGroupPosts);
router.post('/posts/:postId/like', authMiddleware, validateParams(postIdSchema), togglePostLike);

// Comment routes
router.post('/comments', authMiddleware, validateRequest(createCommentSchema), createComment);
router.get('/posts/:postId/comments', validateParams(postIdSchema), getPostComments);
router.post('/comments/:commentId/like', authMiddleware, validateParams(commentIdSchema), toggleCommentLike);

export default router;