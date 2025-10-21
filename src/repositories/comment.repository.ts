import mongoose, { Schema, Document, Model } from 'mongoose';
import { IComment } from '@/types';

// Comment schema
const commentSchema = new Schema<IComment>(
  {
    postId: {
      type: Schema.Types.ObjectId,
      ref: 'Post',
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
      maxlength: 500,
    },
    likes: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
    }],
    parentCommentId: {
      type: Schema.Types.ObjectId,
      ref: 'Comment',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
commentSchema.index({ postId: 1, createdAt: -1 });
commentSchema.index({ authorId: 1, createdAt: -1 });
commentSchema.index({ parentCommentId: 1, createdAt: -1 });

// Static methods
commentSchema.statics.findByPost = function (postId: string) {
  return this.find({ postId })
    .populate('authorId', 'firstName lastName profilePicture')
    .populate('parentCommentId')
    .sort({ createdAt: -1 });
};

commentSchema.statics.findByAuthor = function (authorId: string) {
  return this.find({ authorId })
    .populate('postId', 'content groupId')
    .sort({ createdAt: -1 });
};

commentSchema.statics.findReplies = function (parentCommentId: string) {
  return this.find({ parentCommentId })
    .populate('authorId', 'firstName lastName profilePicture')
    .sort({ createdAt: -1 });
};

// Instance methods
commentSchema.methods.addLike = function (userId: string) {
  if (!this.likes.includes(userId)) {
    this.likes.push(userId);
  }
  return this.save();
};

commentSchema.methods.removeLike = function (userId: string) {
  this.likes = this.likes.filter((id: any) => !id.equals(userId));
  return this.save();
};

commentSchema.methods.toggleLike = function (userId: string) {
  if (this.likes.includes(userId)) {
    return this.removeLike(userId);
  } else {
    return this.addLike(userId);
  }
};

commentSchema.methods.isLikedBy = function (userId: string) {
  return this.likes.some((id: any) => id.equals(userId));
};

commentSchema.methods.isReply = function () {
  return this.parentCommentId !== null;
};

// Create and export model
export const Comment = mongoose.model<IComment>('Comment', commentSchema);