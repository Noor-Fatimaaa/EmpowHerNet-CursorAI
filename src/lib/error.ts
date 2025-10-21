import { Request, Response, NextFunction } from 'express';
import { logger } from './logger';

/**
 * Custom error class for application-specific errors
 */
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public code?: string;

  constructor(message: string, statusCode: number = 500, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.code = code;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Error types enum
 */
export enum ErrorType {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR = 'AUTHORIZATION_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  DUPLICATE_ERROR = 'DUPLICATE_ERROR',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',
}

/**
 * Predefined error creators
 */
export const createError = {
  validation: (message: string, code?: string) =>
    new AppError(message, 400, code || ErrorType.VALIDATION_ERROR),
  
  authentication: (message: string = 'Authentication required') =>
    new AppError(message, 401, ErrorType.AUTHENTICATION_ERROR),
  
  authorization: (message: string = 'Insufficient permissions') =>
    new AppError(message, 403, ErrorType.AUTHORIZATION_ERROR),
  
  notFound: (message: string = 'Resource not found') =>
    new AppError(message, 404, ErrorType.NOT_FOUND),
  
  duplicate: (message: string = 'Resource already exists') =>
    new AppError(message, 409, ErrorType.DUPLICATE_ERROR),
  
  internal: (message: string = 'Internal server error') =>
    new AppError(message, 500, ErrorType.INTERNAL_ERROR),
  
  externalService: (message: string = 'External service error') =>
    new AppError(message, 502, ErrorType.EXTERNAL_SERVICE_ERROR),
};

/**
 * Global error handler middleware
 */
export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let statusCode = 500;
  let message = 'Internal server error';
  let code = ErrorType.INTERNAL_ERROR;

  // Handle AppError instances
  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
    code = error.code || ErrorType.INTERNAL_ERROR;
  }
  // Handle Mongoose validation errors
  else if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation error';
    code = ErrorType.VALIDATION_ERROR;
  }
  // Handle Mongoose duplicate key errors
  else if (error.name === 'MongoError' && (error as any).code === 11000) {
    statusCode = 409;
    message = 'Duplicate field value';
    code = ErrorType.DUPLICATE_ERROR;
  }
  // Handle JWT errors
  else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
    code = ErrorType.AUTHENTICATION_ERROR;
  }
  else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
    code = ErrorType.AUTHENTICATION_ERROR;
  }

  // Log error
  logger.error('Error occurred:', {
    error: error.message,
    stack: error.stack,
    statusCode,
    code,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  });

  // Send error response
  res.status(statusCode).json({
    success: false,
    error: {
      message,
      code,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
    },
  });
};

/**
 * Async error wrapper
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * 404 handler
 */
export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  const error = createError.notFound(`Route ${req.originalUrl} not found`);
  next(error);
};