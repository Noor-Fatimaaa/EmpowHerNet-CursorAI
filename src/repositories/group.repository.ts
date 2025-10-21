import mongoose, { Schema, Document, Model } from 'mongoose';
import { IGroup } from '@/types';

// Group schema
const groupSchema = new Schema<IGroup>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
    }],
    moderators: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
    }],
    rules: [{
      type: String,
      trim: true,
    }],
  },
  {
    timestamps: true,
  }
);

// Indexes
groupSchema.index({ name: 'text', description: 'text' });
groupSchema.index({ category: 1, isPublic: 1 });
groupSchema.index({ createdBy: 1 });
groupSchema.index({ members: 1 });
groupSchema.index({ createdAt: -1 });

// Static methods
groupSchema.statics.findByCategory = function (category: string) {
  return this.find({ category, isPublic: true });
};

groupSchema.statics.findByMember = function (memberId: string) {
  return this.find({ members: memberId });
};

groupSchema.statics.search = function (query: string) {
  return this.find({
    $and: [
      { isPublic: true },
      {
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
        ],
      },
    ],
  });
};

groupSchema.statics.findPublic = function () {
  return this.find({ isPublic: true });
};

// Instance methods
groupSchema.methods.addMember = function (userId: string) {
  if (!this.members.includes(userId)) {
    this.members.push(userId);
  }
  return this.save();
};

groupSchema.methods.removeMember = function (userId: string) {
  this.members = this.members.filter((id: any) => !id.equals(userId));
  return this.save();
};

groupSchema.methods.addModerator = function (userId: string) {
  if (!this.moderators.includes(userId)) {
    this.moderators.push(userId);
  }
  return this.save();
};

groupSchema.methods.removeModerator = function (userId: string) {
  this.moderators = this.moderators.filter((id: any) => !id.equals(userId));
  return this.save();
};

groupSchema.methods.isMember = function (userId: string) {
  return this.members.some((id: any) => id.equals(userId));
};

groupSchema.methods.isModerator = function (userId: string) {
  return this.moderators.some((id: any) => id.equals(userId));
};

groupSchema.methods.canAccess = function (userId: string) {
  return this.isPublic || this.isMember(userId) || this.createdBy.equals(userId);
};

// Create and export model
export const Group = mongoose.model<IGroup>('Group', groupSchema);