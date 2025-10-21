import { IScheme, ISchemeRequest, SchemeCategory, SchemeFilterQuery } from '@/types';
import { Scheme } from '@/repositories/scheme.repository';
import { SchemeRequest } from '@/repositories/schemeRequest.repository';
import { createError } from '@/lib/error';
import { logger } from '@/lib/logger';

export interface CreateSchemeData {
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
  createdBy: string;
}

export interface UpdateSchemeData extends Partial<CreateSchemeData> {
  isActive?: boolean;
}

export interface CreateSchemeRequestData {
  userId: string;
  schemeId: string;
  applicationData: Record<string, any>;
  documents?: string[];
  notes?: string;
}

export interface UpdateSchemeRequestData {
  status?: 'pending' | 'approved' | 'rejected' | 'in_progress';
  notes?: string;
}

/**
 * Schemes service class
 */
export class SchemesService {
  /**
   * Create a new scheme
   */
  static async createScheme(data: CreateSchemeData): Promise<IScheme> {
    try {
      const scheme = await Scheme.create(data);
      
      logger.info('Scheme created successfully', { 
        schemeId: scheme._id, 
        title: scheme.title,
        createdBy: data.createdBy 
      });

      return scheme;
    } catch (error) {
      logger.error('Scheme creation failed', { error: error.message, data });
      throw error;
    }
  }

  /**
   * Get scheme by ID
   */
  static async getSchemeById(schemeId: string): Promise<IScheme> {
    try {
      const scheme = await Scheme.findById(schemeId);
      if (!scheme) {
        throw createError.notFound('Scheme not found');
      }

      return scheme;
    } catch (error) {
      logger.error('Get scheme failed', { error: error.message, schemeId });
      throw error;
    }
  }

  /**
   * Get schemes with filters and pagination
   */
  static async getSchemes(filters: SchemeFilterQuery): Promise<{
    schemes: IScheme[];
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

      // Build sort
      const sort: any = {};
      if (filters.sort) {
        sort[filters.sort] = filters.order === 'desc' ? -1 : 1;
      } else {
        sort.createdAt = -1; // Default sort by creation date
      }

      // Execute queries
      const [schemes, total] = await Promise.all([
        Scheme.find(query)
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .populate('createdBy', 'firstName lastName email'),
        Scheme.countDocuments(query),
      ]);

      const pages = Math.ceil(total / limit);

      return {
        schemes,
        pagination: {
          page,
          limit,
          total,
          pages,
        },
      };
    } catch (error) {
      logger.error('Get schemes failed', { error: error.message, filters });
      throw error;
    }
  }

  /**
   * Update scheme
   */
  static async updateScheme(schemeId: string, data: UpdateSchemeData): Promise<IScheme> {
    try {
      const scheme = await Scheme.findByIdAndUpdate(schemeId, data, { new: true });
      if (!scheme) {
        throw createError.notFound('Scheme not found');
      }

      logger.info('Scheme updated successfully', { schemeId, updatedBy: data.createdBy });

      return scheme;
    } catch (error) {
      logger.error('Scheme update failed', { error: error.message, schemeId, data });
      throw error;
    }
  }

  /**
   * Delete scheme
   */
  static async deleteScheme(schemeId: string): Promise<void> {
    try {
      const scheme = await Scheme.findByIdAndDelete(schemeId);
      if (!scheme) {
        throw createError.notFound('Scheme not found');
      }

      logger.info('Scheme deleted successfully', { schemeId });
    } catch (error) {
      logger.error('Scheme deletion failed', { error: error.message, schemeId });
      throw error;
    }
  }

  /**
   * Create scheme request
   */
  static async createSchemeRequest(data: CreateSchemeRequestData): Promise<ISchemeRequest> {
    try {
      // Check if scheme exists
      const scheme = await Scheme.findById(data.schemeId);
      if (!scheme) {
        throw createError.notFound('Scheme not found');
      }

      // Check if user already has a request for this scheme
      const existingRequest = await SchemeRequest.findByUserAndScheme(data.userId, data.schemeId);
      if (existingRequest) {
        throw createError.duplicate('You have already applied for this scheme');
      }

      const schemeRequest = await SchemeRequest.create(data);

      logger.info('Scheme request created successfully', { 
        requestId: schemeRequest._id,
        userId: data.userId,
        schemeId: data.schemeId 
      });

      return schemeRequest;
    } catch (error) {
      logger.error('Scheme request creation failed', { error: error.message, data });
      throw error;
    }
  }

  /**
   * Get scheme requests by user
   */
  static async getUserSchemeRequests(userId: string): Promise<ISchemeRequest[]> {
    try {
      const requests = await SchemeRequest.findByUser(userId);
      return requests;
    } catch (error) {
      logger.error('Get user scheme requests failed', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Get scheme requests by scheme
   */
  static async getSchemeRequests(schemeId: string): Promise<ISchemeRequest[]> {
    try {
      const requests = await SchemeRequest.findByScheme(schemeId);
      return requests;
    } catch (error) {
      logger.error('Get scheme requests failed', { error: error.message, schemeId });
      throw error;
    }
  }

  /**
   * Update scheme request status
   */
  static async updateSchemeRequestStatus(
    requestId: string,
    data: UpdateSchemeRequestData
  ): Promise<ISchemeRequest> {
    try {
      const request = await SchemeRequest.findByIdAndUpdate(requestId, data, { new: true });
      if (!request) {
        throw createError.notFound('Scheme request not found');
      }

      logger.info('Scheme request status updated', { 
        requestId, 
        status: data.status,
        notes: data.notes 
      });

      return request;
    } catch (error) {
      logger.error('Scheme request update failed', { error: error.message, requestId, data });
      throw error;
    }
  }

  /**
   * Get scheme statistics
   */
  static async getSchemeStats(): Promise<{
    totalSchemes: number;
    activeSchemes: number;
    totalRequests: number;
    pendingRequests: number;
    approvedRequests: number;
    rejectedRequests: number;
  }> {
    try {
      const [
        totalSchemes,
        activeSchemes,
        totalRequests,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
      ] = await Promise.all([
        Scheme.countDocuments(),
        Scheme.countDocuments({ isActive: true }),
        SchemeRequest.countDocuments(),
        SchemeRequest.countDocuments({ status: 'pending' }),
        SchemeRequest.countDocuments({ status: 'approved' }),
        SchemeRequest.countDocuments({ status: 'rejected' }),
      ]);

      return {
        totalSchemes,
        activeSchemes,
        totalRequests,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
      };
    } catch (error) {
      logger.error('Get scheme stats failed', { error: error.message });
      throw error;
    }
  }
}