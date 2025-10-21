import { Request, Response } from 'express';
import { SchemesService, CreateSchemeData, CreateSchemeRequestData, UpdateSchemeRequestData } from './schemes.service';
import { asyncHandler } from '@/lib/error';
import { AuthRequest } from '@/types';
import { logger } from '@/lib/logger';

/**
 * Create a new scheme
 */
export const createScheme = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data: CreateSchemeData = {
    ...req.body,
    createdBy: req.user!._id,
  };

  const scheme = await SchemesService.createScheme(data);

  res.status(201).json({
    success: true,
    message: 'Scheme created successfully',
    data: { scheme },
  });
});

/**
 * Get scheme by ID
 */
export const getSchemeById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const scheme = await SchemesService.getSchemeById(id);

  res.json({
    success: true,
    data: { scheme },
  });
});

/**
 * Get schemes with filters
 */
export const getSchemes = asyncHandler(async (req: Request, res: Response) => {
  const filters = req.query;

  const result = await SchemesService.getSchemes(filters);

  res.json({
    success: true,
    data: result.schemes,
    pagination: result.pagination,
  });
});

/**
 * Update scheme
 */
export const updateScheme = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = req.body;

  const scheme = await SchemesService.updateScheme(id, data);

  res.json({
    success: true,
    message: 'Scheme updated successfully',
    data: { scheme },
  });
});

/**
 * Delete scheme
 */
export const deleteScheme = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  await SchemesService.deleteScheme(id);

  res.json({
    success: true,
    message: 'Scheme deleted successfully',
  });
});

/**
 * Create scheme request
 */
export const createSchemeRequest = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data: CreateSchemeRequestData = {
    ...req.body,
    userId: req.user!._id,
  };

  const schemeRequest = await SchemesService.createSchemeRequest(data);

  res.status(201).json({
    success: true,
    message: 'Scheme request submitted successfully',
    data: { schemeRequest },
  });
});

/**
 * Get user's scheme requests
 */
export const getUserSchemeRequests = asyncHandler(async (req: AuthRequest, res: Response) => {
  const requests = await SchemesService.getUserSchemeRequests(req.user!._id);

  res.json({
    success: true,
    data: { requests },
  });
});

/**
 * Get scheme requests (for admins/NGOs)
 */
export const getSchemeRequests = asyncHandler(async (req: Request, res: Response) => {
  const { schemeId } = req.params;

  const requests = await SchemesService.getSchemeRequests(schemeId);

  res.json({
    success: true,
    data: { requests },
  });
});

/**
 * Update scheme request status
 */
export const updateSchemeRequestStatus = asyncHandler(async (req: Request, res: Response) => {
  const { requestId } = req.params;
  const data: UpdateSchemeRequestData = req.body;

  const request = await SchemesService.updateSchemeRequestStatus(requestId, data);

  res.json({
    success: true,
    message: 'Scheme request status updated successfully',
    data: { request },
  });
});

/**
 * Get scheme statistics
 */
export const getSchemeStats = asyncHandler(async (req: Request, res: Response) => {
  const stats = await SchemesService.getSchemeStats();

  res.json({
    success: true,
    data: { stats },
  });
});