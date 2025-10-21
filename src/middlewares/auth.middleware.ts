import { Request, Response, NextFunction } from 'express';
import { AuthService } from '@/api/auth/auth.service';
import { User } from '@/repositories/user.repository';
import { createError } from '@/lib/error';
import { AuthRequest } from '@/types';
import { logger } from '@/lib/logger';

/**
 * Authentication middleware
 */
export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw createError.authentication('Access token is required');
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const payload = AuthService.verifyToken(token);

    // Get user from database
    const user = await User.findById(payload.userId);
    if (!user) {
      throw createError.authentication('User not found');
    }

    // Attach user to request
    req.user = user;

    next();
  } catch (error) {
    logger.error('Authentication failed', { error: error.message });
    next(error);
  }
};

/**
 * Role-based authorization middleware
 */
export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw createError.authentication('Authentication required');
    }

    if (!roles.includes(req.user.role)) {
      throw createError.authorization('Insufficient permissions');
    }

    next();
  };
};

/**
 * Optional authentication middleware (doesn't throw error if no token)
 */
export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);

    try {
      const payload = AuthService.verifyToken(token);
      const user = await User.findById(payload.userId);
      if (user) {
        req.user = user;
      }
    } catch (error) {
      // Ignore token errors for optional auth
      logger.debug('Optional auth failed', { error: error.message });
    }

    next();
  } catch (error) {
    next();
  }
};