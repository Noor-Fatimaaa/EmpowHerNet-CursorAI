import { Request, Response } from 'express';
import { GroupsService, CreateGroupData, CreatePostData, CreateCommentData } from './groups.service';
import { asyncHandler } from '@/lib/error';
import { AuthRequest } from '@/types';
import { logger } from '@/lib/logger';

/**
 * Create a new group
 */
export const createGroup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data: CreateGroupData = {
    ...req.body,
    createdBy: req.user!._id,
  };

  const group = await GroupsService.createGroup(data);

  res.status(201).json({
    success: true,
    message: 'Group created successfully',
    data: { group },
  });
});

/**
 * Get group by ID
 */
export const getGroupById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?._id;

  const group = await GroupsService.getGroupById(id, userId);

  res.json({
    success: true,
    data: { group },
  });
});

/**
 * Get groups with filters
 */
export const getGroups = asyncHandler(async (req: AuthRequest, res: Response) => {
  const filters = req.query;
  const userId = req.user?._id;

  const result = await GroupsService.getGroups(filters, userId);

  res.json({
    success: true,
    data: result.groups,
    pagination: result.pagination,
  });
});

/**
 * Update group
 */
export const updateGroup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = req.body;
  const userId = req.user!._id;

  const group = await GroupsService.updateGroup(id, data, userId);

  res.json({
    success: true,
    message: 'Group updated successfully',
    data: { group },
  });
});

/**
 * Delete group
 */
export const deleteGroup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!._id;

  await GroupsService.deleteGroup(id, userId);

  res.json({
    success: true,
    message: 'Group deleted successfully',
  });
});

/**
 * Join group
 */
export const joinGroup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!._id;

  const group = await GroupsService.joinGroup(id, userId);

  res.json({
    success: true,
    message: 'Successfully joined the group',
    data: { group },
  });
});

/**
 * Leave group
 */
export const leaveGroup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!._id;

  await GroupsService.leaveGroup(id, userId);

  res.json({
    success: true,
    message: 'Successfully left the group',
  });
});

/**
 * Create post in group
 */
export const createPost = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data: CreatePostData = {
    ...req.body,
    authorId: req.user!._id,
  };

  const post = await GroupsService.createPost(data);

  res.status(201).json({
    success: true,
    message: 'Post created successfully',
    data: { post },
  });
});

/**
 * Get posts in group
 */
export const getGroupPosts = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;

  const result = await GroupsService.getGroupPosts(id, page, limit);

  res.json({
    success: true,
    data: result.posts,
    pagination: result.pagination,
  });
});

/**
 * Like/unlike post
 */
export const togglePostLike = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  const userId = req.user!._id;

  const post = await GroupsService.togglePostLike(postId, userId);

  res.json({
    success: true,
    message: 'Post like toggled successfully',
    data: { post },
  });
});

/**
 * Create comment on post
 */
export const createComment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data: CreateCommentData = {
    ...req.body,
    authorId: req.user!._id,
  };

  const comment = await GroupsService.createComment(data);

  res.status(201).json({
    success: true,
    message: 'Comment created successfully',
    data: { comment },
  });
});

/**
 * Get comments for post
 */
export const getPostComments = asyncHandler(async (req: Request, res: Response) => {
  const { postId } = req.params;

  const comments = await GroupsService.getPostComments(postId);

  res.json({
    success: true,
    data: { comments },
  });
});

/**
 * Like/unlike comment
 */
export const toggleCommentLike = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { commentId } = req.params;
  const userId = req.user!._id;

  const comment = await GroupsService.toggleCommentLike(commentId, userId);

  res.json({
    success: true,
    message: 'Comment like toggled successfully',
    data: { comment },
  });
});