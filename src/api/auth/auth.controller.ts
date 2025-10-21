import { Request, Response } from 'express';
import { AuthService, LoginCredentials, RegisterData } from './auth.service';
import { asyncHandler } from '@/lib/error';
import { AuthRequest } from '@/types';
import { logger } from '@/lib/logger';

/**
 * Register a new user
 */
export const register = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, firstName, lastName, phone, role, preferredLanguage } = req.body;

  const registerData: RegisterData = {
    email,
    password,
    firstName,
    lastName,
    phone,
    role,
    preferredLanguage,
  };

  const { user, tokens } = await AuthService.register(registerData);

  // Remove password from response
  const userResponse = {
    _id: user._id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role,
    preferredLanguage: user.preferredLanguage,
    whatsappEnabled: user.whatsappEnabled,
    isEmailVerified: user.isEmailVerified,
    isPhoneVerified: user.isPhoneVerified,
    createdAt: user.createdAt,
  };

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: userResponse,
      tokens,
    },
  });
});

/**
 * Login user
 */
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const credentials: LoginCredentials = { email, password };

  const { user, tokens } = await AuthService.login(credentials);

  // Remove password from response
  const userResponse = {
    _id: user._id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role,
    preferredLanguage: user.preferredLanguage,
    whatsappEnabled: user.whatsappEnabled,
    isEmailVerified: user.isEmailVerified,
    isPhoneVerified: user.isPhoneVerified,
    createdAt: user.createdAt,
  };

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: userResponse,
      tokens,
    },
  });
});

/**
 * Refresh access token
 */
export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Refresh token is required',
        code: 'REFRESH_TOKEN_REQUIRED',
      },
    });
  }

  const tokens = await AuthService.refreshToken(refreshToken);

  res.json({
    success: true,
    message: 'Token refreshed successfully',
    data: { tokens },
  });
});

/**
 * Logout user
 */
export const logout = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Refresh token is required',
        code: 'REFRESH_TOKEN_REQUIRED',
      },
    });
  }

  await AuthService.logout(refreshToken);

  res.json({
    success: true,
    message: 'Logout successful',
  });
});

/**
 * Get current user profile
 */
export const getProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await AuthService.getProfile(req.user!._id);

  // Remove password from response
  const userResponse = {
    _id: user._id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role,
    preferredLanguage: user.preferredLanguage,
    whatsappEnabled: user.whatsappEnabled,
    isEmailVerified: user.isEmailVerified,
    isPhoneVerified: user.isPhoneVerified,
    profilePicture: user.profilePicture,
    dateOfBirth: user.dateOfBirth,
    address: user.address,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  res.json({
    success: true,
    data: { user: userResponse },
  });
});

/**
 * Update user profile
 */
export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const updateData = req.body;
  const userId = req.user!._id;

  // Remove sensitive fields that shouldn't be updated through this endpoint
  delete updateData.password;
  delete updateData.role;
  delete updateData.isEmailVerified;
  delete updateData.isPhoneVerified;

  const user = await AuthService.updateProfile(userId, updateData);

  // Remove password from response
  const userResponse = {
    _id: user._id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role,
    preferredLanguage: user.preferredLanguage,
    whatsappEnabled: user.whatsappEnabled,
    isEmailVerified: user.isEmailVerified,
    isPhoneVerified: user.isPhoneVerified,
    profilePicture: user.profilePicture,
    dateOfBirth: user.dateOfBirth,
    address: user.address,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: { user: userResponse },
  });
});

/**
 * Change password
 */
export const changePassword = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user!._id;

  await AuthService.changePassword(userId, currentPassword, newPassword);

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
});