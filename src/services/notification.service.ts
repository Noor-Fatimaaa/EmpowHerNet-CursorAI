import { NotificationMethod, Language } from '@/types';
import { EmailProvider } from './providers/email.provider';
import { WhatsAppProvider } from './providers/whatsapp.provider';
import { logger } from '@/lib/logger';
import i18next from 'i18next';

export interface NotificationData {
  to: string;
  method: NotificationMethod;
  title: string;
  message: string;
  language?: Language;
  data?: Record<string, any>;
}

export interface BulkNotificationData {
  recipients: string[];
  method: NotificationMethod;
  title: string;
  message: string;
  language?: Language;
  data?: Record<string, any>;
}

/**
 * Notification service class
 */
export class NotificationService {
  private emailProvider: EmailProvider;
  private whatsappProvider: WhatsAppProvider;

  constructor() {
    this.emailProvider = new EmailProvider();
    this.whatsappProvider = new WhatsAppProvider();
  }

  /**
   * Send a single notification
   */
  async sendNotification(data: NotificationData): Promise<boolean> {
    try {
      // Translate message if language is specified
      let translatedMessage = data.message;
      if (data.language && data.language !== 'en') {
        translatedMessage = await this.translateMessage(data.message, data.language);
      }

      const notificationData = {
        ...data,
        message: translatedMessage,
      };

      let success = false;

      switch (data.method) {
        case NotificationMethod.EMAIL:
          success = await this.emailProvider.send(notificationData);
          break;
        case NotificationMethod.WHATSAPP:
          success = await this.whatsappProvider.send(notificationData);
          break;
        default:
          logger.warn('Unsupported notification method', { method: data.method });
          return false;
      }

      if (success) {
        logger.info('Notification sent successfully', {
          to: data.to,
          method: data.method,
          language: data.language,
        });
      } else {
        logger.error('Failed to send notification', {
          to: data.to,
          method: data.method,
          language: data.language,
        });
      }

      return success;
    } catch (error) {
      logger.error('Notification service error', {
        error: error.message,
        to: data.to,
        method: data.method,
      });
      return false;
    }
  }

  /**
   * Send bulk notifications
   */
  async sendBulkNotification(data: BulkNotificationData): Promise<{
    success: number;
    failed: number;
    results: Array<{ recipient: string; success: boolean; error?: string }>;
  }> {
    const results: Array<{ recipient: string; success: boolean; error?: string }> = [];
    let successCount = 0;
    let failedCount = 0;

    // Process notifications in batches to avoid overwhelming the providers
    const batchSize = 10;
    const batches = this.chunkArray(data.recipients, batchSize);

    for (const batch of batches) {
      const batchPromises = batch.map(async (recipient) => {
        try {
          const success = await this.sendNotification({
            to: recipient,
            method: data.method,
            title: data.title,
            message: data.message,
            language: data.language,
            data: data.data,
          });

          results.push({ recipient, success });
          if (success) successCount++;
          else failedCount++;

          return { recipient, success };
        } catch (error) {
          const errorMessage = error.message || 'Unknown error';
          results.push({ recipient, success: false, error: errorMessage });
          failedCount++;
          return { recipient, success: false, error: errorMessage };
        }
      });

      await Promise.all(batchPromises);

      // Add delay between batches to avoid rate limiting
      if (batches.indexOf(batch) < batches.length - 1) {
        await this.delay(1000); // 1 second delay
      }
    }

    logger.info('Bulk notification completed', {
      total: data.recipients.length,
      success: successCount,
      failed: failedCount,
    });

    return {
      success: successCount,
      failed: failedCount,
      results,
    };
  }

  /**
   * Send notification to users by role
   */
  async sendNotificationByRole(
    role: string,
    data: Omit<NotificationData, 'to'>
  ): Promise<{ success: number; failed: number }> {
    try {
      // This would typically fetch users by role from the database
      // For now, we'll return a placeholder
      logger.info('Send notification by role', { role, data });
      return { success: 0, failed: 0 };
    } catch (error) {
      logger.error('Send notification by role failed', { error: error.message, role });
      return { success: 0, failed: 1 };
    }
  }

  /**
   * Translate message to target language
   */
  private async translateMessage(message: string, language: Language): Promise<string> {
    try {
      // Use i18next for translation
      const translation = i18next.t(message, { lng: language });
      return translation !== message ? translation : message;
    } catch (error) {
      logger.warn('Translation failed, using original message', {
        error: error.message,
        language,
        message,
      });
      return message;
    }
  }

  /**
   * Split array into chunks
   */
  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  /**
   * Delay execution
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}