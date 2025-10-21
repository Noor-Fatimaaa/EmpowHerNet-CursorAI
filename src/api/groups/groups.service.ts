import { IGroup, IPost, IComment } from '@/types';
import { Group } from '@/repositories/group.repository';
import { Post } from '@/repositories/post.repository';
import { Comment } from '@/repositories/comment.repository';
import { createError } from '@/lib/error';
import { logger } from '@/lib/logger';

export interface CreateGroupData {
  name: string;
  description: string;
  category: string;
  isPublic: boolean;
  rules: string[];
  createdBy: string;
}

export interface UpdateGroupData extends Partial<CreateGroupData> {}

export interface CreatePostData {
  groupId: string;
  authorId: string;
  content: string;
  media?: string[];
}

export interface UpdatePostData {
  content?: string;
  media?: string[];
}

export interface CreateCommentData {
  postId: string;
  authorId: string;
  content: string;
  parentCommentId?: string;
}

export interface UpdateCommentData {
  content: string;
}

export interface GroupFilterQuery {
  category?: string;
  search?: string;
  isPublic?: boolean;
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

/**
 * Groups service class
 */
export class GroupsService {
  /**
   * Create a new group
   */
  static async createGroup(data: CreateGroupData): Promise<IGroup> {
    try {
      const group = await Group.create(data);
      
      // Add creator as member and moderator
      await group.addMember(data.createdBy);
      await group.addModerator(data.createdBy);

      logger.info('Group created successfully', { 
        groupId: group._id, 
        name: group.name,
        createdBy: data.createdBy 
      });

      return group;
    } catch (error) {
      logger.error('Group creation failed', { error: error.message, data });
      throw error;
    }
  }

  /**
   * Get group by ID
   */
  static async getGroupById(groupId: string, userId?: string): Promise<IGroup> {
    try {
      const group = await Group.findById(groupId)
        .populate('createdBy', 'firstName lastName email')
        .populate('members', 'firstName lastName profilePicture')
        .populate('moderators', 'firstName lastName profilePicture');

      if (!group) {
        throw createError.notFound('Group not found');
      }

      // Check access permissions
      if (userId && !group.canAccess(userId)) {
        throw createError.authorization('You do not have access to this group');
      }

      return group;
    } catch (error) {
      logger.error('Get group failed', { error: error.message, groupId });
      throw error;
    }
  }

  /**
   * Get groups with filters
   */
  static async getGroups(filters: GroupFilterQuery, userId?: string): Promise<{
    groups: IGroup[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }> {
    try {
      const page = filters.page || 1;
      const limit = filters.limit || 10;
      const skip = (page - 1) * limit;

      // Build query
      const query: any = {};
      
      if (filters.category) query.category = filters.category;
      if (filters.isPublic !== undefined) query.isPublic = filters.isPublic;

      if (filters.search) {
        query.$or = [
          { name: { $regex: filters.search, $options: 'i' } },
          { description: { $regex: filters.search, $options: 'i' } },
        ];
      }

      // If user is provided, include their groups
      if (userId) {
        query.$or = [
          { isPublic: true },
          { members: userId },
          { createdBy: userId },
        ];
      } else {
        query.isPublic = true;
      }

      // Build sort
      const sort: any = {};
      if (filters.sort) {
        sort[filters.sort] = filters.order === 'desc' ? -1 : 1;
      } else {
        sort.createdAt = -1;
      }

      // Execute queries
      const [groups, total] = await Promise.all([
        Group.find(query)
          .populate('createdBy', 'firstName lastName')
          .sort(sort)
          .skip(skip)
          .limit(limit),
        Group.countDocuments(query),
      ]);

      const pages = Math.ceil(total / limit);

      return {
        groups,
        pagination: {
          page,
          limit,
          total,
          pages,
        },
      };
    } catch (error) {
      logger.error('Get groups failed', { error: error.message, filters });
      throw error;
    }
  }

  /**
   * Update group
   */
  static async updateGroup(groupId: string, data: UpdateGroupData, userId: string): Promise<IGroup> {
    try {
      const group = await Group.findById(groupId);
      if (!group) {
        throw createError.notFound('Group not found');
      }

      // Check if user is creator or moderator
      if (!group.createdBy.equals(userId) && !group.isModerator(userId)) {
        throw createError.authorization('Only group creators and moderators can update the group');
      }

      const updatedGroup = await Group.findByIdAndUpdate(groupId, data, { new: true })
        .populate('createdBy', 'firstName lastName email')
        .populate('members', 'firstName lastName profilePicture')
        .populate('moderators', 'firstName lastName profilePicture');

      logger.info('Group updated successfully', { groupId, updatedBy: userId });

      return updatedGroup!;
    } catch (error) {
      logger.error('Group update failed', { error: error.message, groupId, data });
      throw error;
    }
  }

  /**
   * Delete group
   */
  static async deleteGroup(groupId: string, userId: string): Promise<void> {
    try {
      const group = await Group.findById(groupId);
      if (!group) {
        throw createError.notFound('Group not found');
      }

      // Only creator can delete group
      if (!group.createdBy.equals(userId)) {
        throw createError.authorization('Only group creator can delete the group');
      }

      // Delete all posts and comments in the group
      const posts = await Post.find({ groupId });
      const postIds = posts.map(post => post._id);
      
      await Promise.all([
        Post.deleteMany({ groupId }),
        Comment.deleteMany({ postId: { $in: postIds } }),
        Group.findByIdAndDelete(groupId),
      ]);

      logger.info('Group deleted successfully', { groupId, deletedBy: userId });
    } catch (error) {
      logger.error('Group deletion failed', { error: error.message, groupId });
      throw error;
    }
  }

  /**
   * Join group
   */
  static async joinGroup(groupId: string, userId: string): Promise<IGroup> {
    try {
      const group = await Group.findById(groupId);
      if (!group) {
        throw createError.notFound('Group not found');
      }

      if (!group.isPublic) {
        throw createError.authorization('This group is private and requires invitation');
      }

      if (group.isMember(userId)) {
        throw createError.duplicate('You are already a member of this group');
      }

      await group.addMember(userId);

      logger.info('User joined group', { groupId, userId });

      return group;
    } catch (error) {
      logger.error('Join group failed', { error: error.message, groupId, userId });
      throw error;
    }
  }

  /**
   * Leave group
   */
  static async leaveGroup(groupId: string, userId: string): Promise<void> {
    try {
      const group = await Group.findById(groupId);
      if (!group) {
        throw createError.notFound('Group not found');
      }

      if (!group.isMember(userId)) {
        throw createError.notFound('You are not a member of this group');
      }

      // Creator cannot leave their own group
      if (group.createdBy.equals(userId)) {
        throw createError.authorization('Group creator cannot leave the group');
      }

      await group.removeMember(userId);
      await group.removeModerator(userId);

      logger.info('User left group', { groupId, userId });
    } catch (error) {
      logger.error('Leave group failed', { error: error.message, groupId, userId });
      throw error;
    }
  }

  /**
   * Create post in group
   */
  static async createPost(data: CreatePostData): Promise<IPost> {
    try {
      const group = await Group.findById(data.groupId);
      if (!group) {
        throw createError.notFound('Group not found');
      }

      if (!group.isMember(data.authorId)) {
        throw createError.authorization('You must be a member of the group to create posts');
      }

      const post = await Post.create(data);

      logger.info('Post created successfully', { 
        postId: post._id,
        groupId: data.groupId,
        authorId: data.authorId 
      });

      return post;
    } catch (error) {
      logger.error('Post creation failed', { error: error.message, data });
      throw error;
    }
  }

  /**
   * Get posts in group
   */
  static async getGroupPosts(groupId: string, page: number = 1, limit: number = 10): Promise<{
    posts: IPost[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }> {
    try {
      const skip = (page - 1) * limit;

      const [posts, total] = await Promise.all([
        Post.findByGroup(groupId).skip(skip).limit(limit),
        Post.countDocuments({ groupId }),
      ]);

      const pages = Math.ceil(total / limit);

      return {
        posts,
        pagination: {
          page,
          limit,
          total,
          pages,
        },
      };
    } catch (error) {
      logger.error('Get group posts failed', { error: error.message, groupId });
      throw error;
    }
  }

  /**
   * Like/unlike post
   */
  static async togglePostLike(postId: string, userId: string): Promise<IPost> {
    try {
      const post = await Post.findById(postId);
      if (!post) {
        throw createError.notFound('Post not found');
      }

      await post.toggleLike(userId);

      logger.info('Post like toggled', { postId, userId });

      return post;
    } catch (error) {
      logger.error('Toggle post like failed', { error: error.message, postId, userId });
      throw error;
    }
  }

  /**
   * Create comment on post
   */
  static async createComment(data: CreateCommentData): Promise<IComment> {
    try {
      const post = await Post.findById(data.postId);
      if (!post) {
        throw createError.notFound('Post not found');
      }

      const comment = await Comment.create(data);
      await post.addComment(comment._id);

      logger.info('Comment created successfully', { 
        commentId: comment._id,
        postId: data.postId,
        authorId: data.authorId 
      });

      return comment;
    } catch (error) {
      logger.error('Comment creation failed', { error: error.message, data });
      throw error;
    }
  }

  /**
   * Get comments for post
   */
  static async getPostComments(postId: string): Promise<IComment[]> {
    try {
      const comments = await Comment.findByPost(postId);
      return comments;
    } catch (error) {
      logger.error('Get post comments failed', { error: error.message, postId });
      throw error;
    }
  }

  /**
   * Like/unlike comment
   */
  static async toggleCommentLike(commentId: string, userId: string): Promise<IComment> {
    try {
      const comment = await Comment.findById(commentId);
      if (!comment) {
        throw createError.notFound('Comment not found');
      }

      await comment.toggleLike(userId);

      logger.info('Comment like toggled', { commentId, userId });

      return comment;
    } catch (error) {
      logger.error('Toggle comment like failed', { error: error.message, commentId, userId });
      throw error;
    }
  }
}