import mongoose, { Schema, Document, Model } from 'mongoose';
import { ISchemeRequest } from '@/types';

// Scheme request schema
const schemeRequestSchema = new Schema<ISchemeRequest>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    schemeId: {
      type: Schema.Types.ObjectId,
      ref: 'Scheme',
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'in_progress'],
      default: 'pending',
    },
    applicationData: {
      type: Schema.Types.Mixed,
      default: {},
    },
    documents: [{
      type: String,
      trim: true,
    }],
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
schemeRequestSchema.index({ userId: 1, status: 1 });
schemeRequestSchema.index({ schemeId: 1, status: 1 });
schemeRequestSchema.index({ createdAt: -1 });
schemeRequestSchema.index({ userId: 1, schemeId: 1 }, { unique: true });

// Static methods
schemeRequestSchema.statics.findByUser = function (userId: string) {
  return this.find({ userId }).populate('schemeId');
};

schemeRequestSchema.statics.findByScheme = function (schemeId: string) {
  return this.find({ schemeId }).populate('userId');
};

schemeRequestSchema.statics.findByStatus = function (status: string) {
  return this.find({ status }).populate('userId').populate('schemeId');
};

schemeRequestSchema.statics.findByUserAndScheme = function (userId: string, schemeId: string) {
  return this.findOne({ userId, schemeId }).populate('schemeId');
};

// Create and export model
export const SchemeRequest = mongoose.model<ISchemeRequest>('SchemeRequest', schemeRequestSchema);