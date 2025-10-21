import mongoose, { Schema, Document, Model } from 'mongoose';
import { IPost } from '@/types';

// Post schema
const postSchema = new Schema<IPost>(
  {
    groupId: {
      type: Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    authorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    media: [{
      type: String,
      trim: true,
    }],
    likes: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
    }],
    comments: [{
      type: Schema.Types.ObjectId,
      ref: 'Comment',
    }],
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
postSchema.index({ groupId: 1, createdAt: -1 });
postSchema.index({ authorId: 1, createdAt: -1 });
postSchema.index({ content: 'text' });
postSchema.index({ isPinned: 1, createdAt: -1 });

// Static methods
postSchema.statics.findByGroup = function (groupId: string) {
  return this.find({ groupId })
    .populate('authorId', 'firstName lastName profilePicture')
    .populate('comments')
    .sort({ isPinned: -1, createdAt: -1 });
};

postSchema.statics.findByAuthor = function (authorId: string) {
  return this.find({ authorId })
    .populate('groupId', 'name')
    .sort({ createdAt: -1 });
};

postSchema.statics.search = function (query: string) {
  return this.find({
    content: { $regex: query, $options: 'i' },
  })
    .populate('authorId', 'firstName lastName profilePicture')
    .populate('groupId', 'name')
    .sort({ createdAt: -1 });
};

// Instance methods
postSchema.methods.addLike = function (userId: string) {
  if (!this.likes.includes(userId)) {
    this.likes.push(userId);
  }
  return this.save();
};

postSchema.methods.removeLike = function (userId: string) {
  this.likes = this.likes.filter((id: any) => !id.equals(userId));
  return this.save();
};

postSchema.methods.toggleLike = function (userId: string) {
  if (this.likes.includes(userId)) {
    return this.removeLike(userId);
  } else {
    return this.addLike(userId);
  }
};

postSchema.methods.addComment = function (commentId: string) {
  if (!this.comments.includes(commentId)) {
    this.comments.push(commentId);
  }
  return this.save();
};

postSchema.methods.removeComment = function (commentId: string) {
  this.comments = this.comments.filter((id: any) => !id.equals(commentId));
  return this.save();
};

postSchema.methods.isLikedBy = function (userId: string) {
  return this.likes.some((id: any) => id.equals(userId));
};

// Create and export model
export const Post = mongoose.model<IPost>('Post', postSchema);