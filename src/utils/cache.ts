import Redis from 'ioredis';
import { config } from '@/config';
import { logger } from '@/lib/logger';
import { CacheKey } from '@/types';

// Redis client
const redis = new Redis(config.redis.url, {
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

// Cache configuration
const CACHE_TTL = {
  SHORT: 300, // 5 minutes
  MEDIUM: 1800, // 30 minutes
  LONG: 3600, // 1 hour
  VERY_LONG: 86400, // 24 hours
};

/**
 * Cache utility class
 */
export class CacheService {
  /**
   * Get value from cache
   */
  static async get<T>(key: string): Promise<T | null> {
    try {
      const value = await redis.get(key);
      if (!value) return null;

      return JSON.parse(value);
    } catch (error) {
      logger.error('Cache get failed', { error: error.message, key });
      return null;
    }
  }

  /**
   * Set value in cache
   */
  static async set(key: string, value: any, ttl: number = CACHE_TTL.MEDIUM): Promise<boolean> {
    try {
      const serialized = JSON.stringify(value);
      await redis.setex(key, ttl, serialized);
      return true;
    } catch (error) {
      logger.error('Cache set failed', { error: error.message, key });
      return false;
    }
  }

  /**
   * Delete value from cache
   */
  static async del(key: string): Promise<boolean> {
    try {
      await redis.del(key);
      return true;
    } catch (error) {
      logger.error('Cache delete failed', { error: error.message, key });
      return false;
    }
  }

  /**
   * Delete multiple keys
   */
  static async delMultiple(keys: string[]): Promise<boolean> {
    try {
      if (keys.length === 0) return true;
      await redis.del(...keys);
      return true;
    } catch (error) {
      logger.error('Cache delete multiple failed', { error: error.message, keys });
      return false;
    }
  }

  /**
   * Check if key exists
   */
  static async exists(key: string): Promise<boolean> {
    try {
      const result = await redis.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Cache exists check failed', { error: error.message, key });
      return false;
    }
  }

  /**
   * Get or set cache value
   */
  static async getOrSet<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttl: number = CACHE_TTL.MEDIUM
  ): Promise<T> {
    try {
      // Try to get from cache first
      const cached = await this.get<T>(key);
      if (cached !== null) {
        return cached;
      }

      // If not in cache, fetch from source
      const value = await fetchFn();
      
      // Store in cache
      await this.set(key, value, ttl);
      
      return value;
    } catch (error) {
      logger.error('Cache get or set failed', { error: error.message, key });
      // If cache fails, still try to fetch from source
      return await fetchFn();
    }
  }

  /**
   * Invalidate cache by pattern
   */
  static async invalidatePattern(pattern: string): Promise<boolean> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length === 0) return true;

      await redis.del(...keys);
      logger.info('Cache pattern invalidated', { pattern, keysCount: keys.length });
      return true;
    } catch (error) {
      logger.error('Cache pattern invalidation failed', { error: error.message, pattern });
      return false;
    }
  }

  /**
   * Get cache statistics
   */
  static async getStats(): Promise<{
    memory: any;
    keyspace: any;
    clients: any;
  }> {
    try {
      const [memory, keyspace, clients] = await Promise.all([
        redis.memory('usage'),
        redis.info('keyspace'),
        redis.info('clients'),
      ]);

      return { memory, keyspace, clients };
    } catch (error) {
      logger.error('Cache stats failed', { error: error.message });
      return { memory: null, keyspace: null, clients: null };
    }
  }

  /**
   * Clear all cache
   */
  static async clearAll(): Promise<boolean> {
    try {
      await redis.flushdb();
      logger.info('All cache cleared');
      return true;
    } catch (error) {
      logger.error('Cache clear all failed', { error: error.message });
      return false;
    }
  }
}

/**
 * Cache key generators
 */
export const CacheKeys = {
  user: (userId: string) => `${CacheKey.USER_PROFILE}:${userId}`,
  scheme: (schemeId: string) => `scheme:${schemeId}`,
  schemes: (filters: string) => `${CacheKey.SCHEME_LIST}:${filters}`,
  group: (groupId: string) => `group:${groupId}`,
  groups: (filters: string) => `${CacheKey.GROUP_LIST}:${filters}`,
  notificationCount: (userId: string) => `${CacheKey.NOTIFICATION_COUNT}:${userId}`,
  post: (postId: string) => `post:${postId}`,
  posts: (groupId: string, page: number) => `posts:${groupId}:${page}`,
  comments: (postId: string) => `comments:${postId}`,
};

/**
 * Cache middleware for Express routes
 */
export const cacheMiddleware = (ttl: number = CACHE_TTL.MEDIUM) => {
  return async (req: any, res: any, next: any) => {
    const key = `route:${req.method}:${req.originalUrl}`;
    
    try {
      const cached = await CacheService.get(key);
      if (cached) {
        return res.json(cached);
      }

      // Store original res.json
      const originalJson = res.json;
      
      // Override res.json to cache the response
      res.json = function(data: any) {
        // Cache the response
        CacheService.set(key, data, ttl);
        
        // Call original res.json
        return originalJson.call(this, data);
      };

      next();
    } catch (error) {
      logger.error('Cache middleware failed', { error: error.message, key });
      next();
    }
  };
};

export default CacheService;