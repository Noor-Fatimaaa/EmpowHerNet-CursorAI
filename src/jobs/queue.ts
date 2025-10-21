import Queue from 'bull';
import Redis from 'ioredis';
import { config } from '@/config';
import { logger } from '@/lib/logger';
import { JobType } from '@/types';

// Redis connection
const redis = new Redis(config.redis.url, {
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
});

// Queue configurations
const queueOptions = {
  redis: {
    host: config.redis.url.replace('redis://', '').split(':')[0],
    port: parseInt(config.redis.url.split(':')[2]) || 6379,
  },
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
};

// Create queues
export const notificationQueue = new Queue('notification', queueOptions);
export const translationQueue = new Queue('translation', queueOptions);
export const aiProcessingQueue = new Queue('ai-processing', queueOptions);
export const cleanupQueue = new Queue('cleanup', queueOptions);

// Queue event handlers
const setupQueueHandlers = (queue: Queue.Queue, queueName: string) => {
  queue.on('completed', (job) => {
    logger.info(`Job completed in ${queueName} queue`, {
      jobId: job.id,
      jobType: job.name,
      duration: Date.now() - job.timestamp,
    });
  });

  queue.on('failed', (job, err) => {
    logger.error(`Job failed in ${queueName} queue`, {
      jobId: job.id,
      jobType: job.name,
      error: err.message,
      attempts: job.attemptsMade,
    });
  });

  queue.on('stalled', (job) => {
    logger.warn(`Job stalled in ${queueName} queue`, {
      jobId: job.id,
      jobType: job.name,
    });
  });
};

// Setup handlers for all queues
setupQueueHandlers(notificationQueue, 'notification');
setupQueueHandlers(translationQueue, 'translation');
setupQueueHandlers(aiProcessingQueue, 'ai-processing');
setupQueueHandlers(cleanupQueue, 'cleanup');

// Queue processors
import './processors/notification.processor';
import './processors/translation.processor';
import './processors/ai-processing.processor';
import './processors/cleanup.processor';

/**
 * Add job to notification queue
 */
export const addNotificationJob = async (data: {
  to: string;
  method: string;
  title: string;
  message: string;
  language?: string;
  data?: any;
}): Promise<void> => {
  await notificationQueue.add(JobType.SEND_EMAIL, data, {
    priority: 1,
    delay: 0,
  });
};

/**
 * Add job to translation queue
 */
export const addTranslationJob = async (data: {
  text: string;
  targetLanguage: string;
  sourceLanguage?: string;
}): Promise<void> => {
  await translationQueue.add(JobType.TRANSLATE_TEXT, data, {
    priority: 2,
    delay: 0,
  });
};

/**
 * Add job to AI processing queue
 */
export const addAIProcessingJob = async (data: {
  type: 'summarize' | 'translate' | 'generate';
  input: string;
  options?: any;
}): Promise<void> => {
  await aiProcessingQueue.add(JobType.AI_PROCESSING, data, {
    priority: 3,
    delay: 0,
  });
};

/**
 * Add cleanup job
 */
export const addCleanupJob = async (): Promise<void> => {
  await cleanupQueue.add(JobType.CLEANUP_EXPIRED_TOKENS, {}, {
    priority: 5,
    delay: 24 * 60 * 60 * 1000, // 24 hours delay
  });
};

/**
 * Get queue statistics
 */
export const getQueueStats = async () => {
  const queues = [notificationQueue, translationQueue, aiProcessingQueue, cleanupQueue];
  const stats = await Promise.all(
    queues.map(async (queue) => ({
      name: queue.name,
      waiting: await queue.getWaiting(),
      active: await queue.getActive(),
      completed: await queue.getCompleted(),
      failed: await queue.getFailed(),
    }))
  );

  return stats;
};

/**
 * Clean all queues
 */
export const cleanAllQueues = async (): Promise<void> => {
  const queues = [notificationQueue, translationQueue, aiProcessingQueue, cleanupQueue];
  
  await Promise.all(
    queues.map(async (queue) => {
      await queue.clean(24 * 60 * 60 * 1000, 'completed'); // Clean completed jobs older than 24 hours
      await queue.clean(7 * 24 * 60 * 60 * 1000, 'failed'); // Clean failed jobs older than 7 days
    })
  );

  logger.info('All queues cleaned');
};

/**
 * Graceful shutdown
 */
export const closeQueues = async (): Promise<void> => {
  const queues = [notificationQueue, translationQueue, aiProcessingQueue, cleanupQueue];
  
  await Promise.all(queues.map(queue => queue.close()));
  await redis.disconnect();
  
  logger.info('All queues and Redis connection closed');
};

export default {
  notificationQueue,
  translationQueue,
  aiProcessingQueue,
  cleanupQueue,
  addNotificationJob,
  addTranslationJob,
  addAIProcessingJob,
  addCleanupJob,
  getQueueStats,
  cleanAllQueues,
  closeQueues,
};