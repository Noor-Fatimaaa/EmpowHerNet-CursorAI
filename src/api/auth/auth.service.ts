import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { IUser, UserRole, JWTPayload } from '@/types';
import { User } from '@/repositories/user.repository';
import { createError } from '@/lib/error';
import { config } from '@/config';
import { logger } from '@/lib/logger';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: UserRole;
  preferredLanguage?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface RefreshTokenData {
  userId: string;
  token: string;
  userAgent?: string;
  ipAddress?: string;
  expiresAt: Date;
}

/**
 * Authentication service class
 */
export class AuthService {
  /**
   * Register a new user
   */
  static async register(data: RegisterData): Promise<{ user: IUser; tokens: AuthTokens }> {
    try {
      // Check if user already exists
      const existingUser = await User.findByEmail(data.email);
      if (existingUser) {
        throw createError.duplicate('User with this email already exists');
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(data.password, config.bcryptSalt);

      // Create user
      const userData = {
        ...data,
        password: hashedPassword,
        role: data.role || UserRole.USER,
        preferredLanguage: data.preferredLanguage || 'en',
        whatsappEnabled: false,
        isEmailVerified: false,
        isPhoneVerified: false,
      };

      const user = await User.create(userData);

      // Generate tokens
      const tokens = await this.generateTokens(user);

      logger.info('User registered successfully', { userId: user._id, email: user.email });

      return { user, tokens };
    } catch (error) {
      logger.error('Registration failed', { error: error.message, email: data.email });
      throw error;
    }
  }

  /**
   * Login user
   */
  static async login(credentials: LoginCredentials): Promise<{ user: IUser; tokens: AuthTokens }> {
    try {
      // Find user by email
      const user = await User.findByEmail(credentials.email);
      if (!user) {
        throw createError.authentication('Invalid email or password');
      }

      // Check password
      const isPasswordValid = await user.comparePassword(credentials.password);
      if (!isPasswordValid) {
        throw createError.authentication('Invalid email or password');
      }

      // Generate tokens
      const tokens = await this.generateTokens(user);

      logger.info('User logged in successfully', { userId: user._id, email: user.email });

      return { user, tokens };
    } catch (error) {
      logger.error('Login failed', { error: error.message, email: credentials.email });
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  static async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      // Verify refresh token
      const decoded = jwt.verify(refreshToken, config.jwt.secret) as JWTPayload;
      
      // Find user
      const user = await User.findById(decoded.userId);
      if (!user) {
        throw createError.authentication('Invalid refresh token');
      }

      // Generate new tokens
      const tokens = await this.generateTokens(user);

      logger.info('Token refreshed successfully', { userId: user._id });

      return tokens;
    } catch (error) {
      logger.error('Token refresh failed', { error: error.message });
      throw createError.authentication('Invalid refresh token');
    }
  }

  /**
   * Logout user (invalidate refresh token)
   */
  static async logout(refreshToken: string): Promise<void> {
    try {
      // In a real implementation, you would store refresh tokens in Redis
      // and invalidate them here. For now, we'll just log the action.
      logger.info('User logged out', { refreshToken: refreshToken.substring(0, 10) + '...' });
    } catch (error) {
      logger.error('Logout failed', { error: error.message });
      throw error;
    }
  }

  /**
   * Get user profile
   */
  static async getProfile(userId: string): Promise<IUser> {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw createError.notFound('User not found');
      }

      return user;
    } catch (error) {
      logger.error('Get profile failed', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Update user profile
   */
  static async updateProfile(userId: string, updateData: Partial<IUser>): Promise<IUser> {
    try {
      const user = await User.findByIdAndUpdate(userId, updateData, { new: true });
      if (!user) {
        throw createError.notFound('User not found');
      }

      logger.info('Profile updated successfully', { userId });

      return user;
    } catch (error) {
      logger.error('Profile update failed', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Change password
   */
  static async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw createError.notFound('User not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await user.comparePassword(currentPassword);
      if (!isCurrentPasswordValid) {
        throw createError.authentication('Current password is incorrect');
      }

      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, config.bcryptSalt);

      // Update password
      await User.findByIdAndUpdate(userId, { password: hashedNewPassword });

      logger.info('Password changed successfully', { userId });
    } catch (error) {
      logger.error('Password change failed', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Generate access and refresh tokens
   */
  private static async generateTokens(user: IUser): Promise<AuthTokens> {
    const payload: JWTPayload = {
      userId: user._id,
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });

    const refreshToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.refreshExpiresIn,
    });

    return { accessToken, refreshToken };
  }

  /**
   * Verify access token
   */
  static verifyToken(token: string): JWTPayload {
    try {
      return jwt.verify(token, config.jwt.secret) as JWTPayload;
    } catch (error) {
      throw createError.authentication('Invalid token');
    }
  }
}