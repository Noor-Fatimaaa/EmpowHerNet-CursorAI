import { Request } from 'express';
import { Document } from 'mongoose';

/**
 * User roles enum
 */
export enum UserRole {
  USER = 'user',
  NGO = 'ngo',
  ADMIN = 'admin',
}

/**
 * User interface
 */
export interface IUser extends Document {
  _id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  whatsappEnabled: boolean;
  role: UserRole;
  preferredLanguage: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  profilePicture?: string;
  dateOfBirth?: Date;
  address?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

/**
 * JWT payload interface
 */
export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

/**
 * Extended Request interface with user
 */
export interface AuthRequest extends Request {
  user?: IUser;
}

/**
 * Scheme category enum
 */
export enum SchemeCategory {
  EDUCATION = 'education',
  HEALTHCARE = 'healthcare',
  EMPLOYMENT = 'employment',
  FINANCIAL = 'financial',
  SKILL_DEVELOPMENT = 'skill_development',
  ENTREPRENEURSHIP = 'entrepreneurship',
  LEGAL_AID = 'legal_aid',
  OTHER = 'other',
}

/**
 * Scheme interface
 */
export interface IScheme extends Document {
  _id: string;
  title: string;
  description: string;
  category: SchemeCategory;
  eligibility: string[];
  benefits: string[];
  requiredDocuments: string[];
  applicationProcess: string;
  contactInfo: {
    phone?: string;
    email?: string;
    website?: string;
    address?: string;
  };
  state: string;
  district?: string;
  isActive: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Scheme request interface
 */
export interface ISchemeRequest extends Document {
  _id: string;
  userId: string;
  schemeId: string;
  status: 'pending' | 'approved' | 'rejected' | 'in_progress';
  applicationData: Record<string, any>;
  documents: string[];
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Group interface
 */
export interface IGroup extends Document {
  _id: string;
  name: string;
  description: string;
  category: string;
  isPublic: boolean;
  createdBy: string;
  members: string[];
  moderators: string[];
  rules: string[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Post interface
 */
export interface IPost extends Document {
  _id: string;
  groupId: string;
  authorId: string;
  content: string;
  media?: string[];
  likes: string[];
  comments: string[];
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Comment interface
 */
export interface IComment extends Document {
  _id: string;
  postId: string;
  authorId: string;
  content: string;
  likes: string[];
  parentCommentId?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Notification interface
 */
export interface INotification extends Document {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: 'scheme' | 'group' | 'system' | 'reminder';
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: Date;
}

/**
 * Notification method enum
 */
export enum NotificationMethod {
  EMAIL = 'email',
  WHATSAPP = 'whatsapp',
  SMS = 'sms',
  PUSH = 'push',
}

/**
 * Queue job types
 */
export enum JobType {
  SEND_EMAIL = 'send_email',
  SEND_WHATSAPP = 'send_whatsapp',
  SEND_SMS = 'send_sms',
  TRANSLATE_TEXT = 'translate_text',
  AI_PROCESSING = 'ai_processing',
  CLEANUP_EXPIRED_TOKENS = 'cleanup_expired_tokens',
}

/**
 * API Response interface
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    message: string;
    code?: string;
    stack?: string;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

/**
 * Pagination query interface
 */
export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

/**
 * Filter query interface for schemes
 */
export interface SchemeFilterQuery extends PaginationQuery {
  category?: SchemeCategory;
  state?: string;
  district?: string;
  search?: string;
  isActive?: boolean;
}

/**
 * Language enum
 */
export enum Language {
  EN = 'en',
  HI = 'hi',
  TE = 'te',
  TA = 'ta',
  BN = 'bn',
  GU = 'gu',
  KN = 'kn',
  ML = 'ml',
  MR = 'mr',
  PA = 'pa',
}

/**
 * AI service response interface
 */
export interface AIResponse {
  success: boolean;
  data?: any;
  error?: string;
}

/**
 * Cache key types
 */
export enum CacheKey {
  USER_PROFILE = 'user:profile',
  SCHEME_LIST = 'scheme:list',
  GROUP_LIST = 'group:list',
  NOTIFICATION_COUNT = 'notification:count',
}