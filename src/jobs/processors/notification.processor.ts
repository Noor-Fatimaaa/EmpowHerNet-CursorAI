import { Job } from 'bull';
import { NotificationService } from '@/services/notification.service';
import { logger } from '@/lib/logger';
import { JobType, NotificationMethod } from '@/types';

const notificationService = new NotificationService();

/**
 * Process notification jobs
 */
export const processNotificationJob = async (job: Job) => {
  const { to, method, title, message, language, data } = job.data;

  logger.info('Processing notification job', {
    jobId: job.id,
    jobType: job.name,
    to,
    method,
    title,
  });

  try {
    const success = await notificationService.sendNotification({
      to,
      method: method as NotificationMethod,
      title,
      message,
      language,
      data,
    });

    if (!success) {
      throw new Error('Failed to send notification');
    }

    logger.info('Notification job completed successfully', {
      jobId: job.id,
      to,
      method,
    });

    return { success: true };
  } catch (error) {
    logger.error('Notification job failed', {
      jobId: job.id,
      error: error.message,
      to,
      method,
    });
    throw error;
  }
};

/**
 * Process bulk notification jobs
 */
export const processBulkNotificationJob = async (job: Job) => {
  const { recipients, method, title, message, language, data } = job.data;

  logger.info('Processing bulk notification job', {
    jobId: job.id,
    jobType: job.name,
    recipientCount: recipients.length,
    method,
    title,
  });

  try {
    const result = await notificationService.sendBulkNotification({
      recipients,
      method: method as NotificationMethod,
      title,
      message,
      language,
      data,
    });

    logger.info('Bulk notification job completed', {
      jobId: job.id,
      success: result.success,
      failed: result.failed,
      total: recipients.length,
    });

    return result;
  } catch (error) {
    logger.error('Bulk notification job failed', {
      jobId: job.id,
      error: error.message,
      recipientCount: recipients.length,
      method,
    });
    throw error;
  }
};

// Register processors
import { notificationQueue } from '../queue';

notificationQueue.process(JobType.SEND_EMAIL, processNotificationJob);
notificationQueue.process(JobType.SEND_WHATSAPP, processNotificationJob);
notificationQueue.process(JobType.SEND_SMS, processNotificationJob);
notificationQueue.process('bulk_notification', processBulkNotificationJob);