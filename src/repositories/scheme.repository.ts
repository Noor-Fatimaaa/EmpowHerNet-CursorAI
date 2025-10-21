import mongoose, { Schema, Document, Model } from 'mongoose';
import { IScheme, SchemeCategory } from '@/types';

// Scheme schema
const schemeSchema = new Schema<IScheme>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: Object.values(SchemeCategory),
      required: true,
    },
    eligibility: [{
      type: String,
      trim: true,
    }],
    benefits: [{
      type: String,
      trim: true,
    }],
    requiredDocuments: [{
      type: String,
      trim: true,
    }],
    applicationProcess: {
      type: String,
      required: true,
      trim: true,
    },
    contactInfo: {
      phone: { type: String, trim: true },
      email: { type: String, trim: true, lowercase: true },
      website: { type: String, trim: true },
      address: { type: String, trim: true },
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    district: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient querying
schemeSchema.index({ category: 1, isActive: 1 });
schemeSchema.index({ state: 1, district: 1, isActive: 1 });
schemeSchema.index({ title: 'text', description: 'text' });
schemeSchema.index({ createdAt: -1 });
schemeSchema.index({ createdBy: 1 });

// Static methods
schemeSchema.statics.findByCategory = function (category: SchemeCategory) {
  return this.find({ category, isActive: true });
};

schemeSchema.statics.findByState = function (state: string) {
  return this.find({ state, isActive: true });
};

schemeSchema.statics.findByDistrict = function (district: string) {
  return this.find({ district, isActive: true });
};

schemeSchema.statics.search = function (query: string) {
  return this.find({
    $and: [
      { isActive: true },
      {
        $or: [
          { title: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { benefits: { $in: [new RegExp(query, 'i')] } },
        ],
      },
    ],
  });
};

schemeSchema.statics.findByFilters = function (filters: {
  category?: SchemeCategory;
  state?: string;
  district?: string;
  search?: string;
  isActive?: boolean;
}) {
  const query: any = {};

  if (filters.category) query.category = filters.category;
  if (filters.state) query.state = filters.state;
  if (filters.district) query.district = filters.district;
  if (filters.isActive !== undefined) query.isActive = filters.isActive;

  if (filters.search) {
    query.$or = [
      { title: { $regex: filters.search, $options: 'i' } },
      { description: { $regex: filters.search, $options: 'i' } },
      { benefits: { $in: [new RegExp(filters.search, 'i')] } },
    ];
  }

  return this.find(query);
};

// Create and export model
export const Scheme = mongoose.model<IScheme>('Scheme', schemeSchema);