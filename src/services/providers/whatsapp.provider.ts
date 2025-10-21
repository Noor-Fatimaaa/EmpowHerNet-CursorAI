import { config } from '@/config';
import { logger } from '@/lib/logger';
import { NotificationData } from '../notification.service';
import axios from 'axios';

/**
 * WhatsApp provider class
 */
export class WhatsAppProvider {
  private twilioClient: any;
  private metaApiUrl: string;
  private metaAccessToken: string;
  private metaPhoneNumberId: string;

  constructor() {
    // Initialize Twilio client if credentials are available
    if (config.twilio.accountSid && config.twilio.authToken) {
      try {
        const twilio = require('twilio');
        this.twilioClient = twilio(config.twilio.accountSid, config.twilio.authToken);
      } catch (error) {
        logger.warn('Twilio client initialization failed', { error: error.message });
      }
    }

    // Meta WhatsApp API configuration
    this.metaApiUrl = config.metaWhatsapp.apiUrl || '';
    this.metaAccessToken = config.metaWhatsapp.accessToken || '';
    this.metaPhoneNumberId = config.metaWhatsapp.phoneNumberId || '';
  }

  /**
   * Send WhatsApp notification
   */
  async send(data: NotificationData): Promise<boolean> {
    try {
      // Try Twilio first if available
      if (this.twilioClient && config.twilio.whatsappFrom) {
        return await this.sendViaTwilio(data);
      }

      // Fallback to Meta WhatsApp API
      if (this.metaApiUrl && this.metaAccessToken && this.metaPhoneNumberId) {
        return await this.sendViaMeta(data);
      }

      logger.warn('No WhatsApp provider configured');
      return false;
    } catch (error) {
      logger.error('WhatsApp send failed', {
        error: error.message,
        to: data.to,
        title: data.title,
      });
      return false;
    }
  }

  /**
   * Send via Twilio WhatsApp
   */
  private async sendViaTwilio(data: NotificationData): Promise<boolean> {
    try {
      const message = `*${data.title}*\n\n${data.message}`;
      
      const messageResponse = await this.twilioClient.messages.create({
        from: config.twilio.whatsappFrom,
        to: `whatsapp:${data.to}`,
        body: message,
      });

      logger.info('WhatsApp message sent via Twilio', {
        messageSid: messageResponse.sid,
        to: data.to,
        status: messageResponse.status,
      });

      return true;
    } catch (error) {
      logger.error('Twilio WhatsApp send failed', {
        error: error.message,
        to: data.to,
      });
      return false;
    }
  }

  /**
   * Send via Meta WhatsApp API
   */
  private async sendViaMeta(data: NotificationData): Promise<boolean> {
    try {
      const message = `*${data.title}*\n\n${data.message}`;
      
      const response = await axios.post(
        `${this.metaApiUrl}/${this.metaPhoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          to: data.to,
          type: 'text',
          text: {
            body: message,
          },
        },
        {
          headers: {
            'Authorization': `Bearer ${this.metaAccessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      logger.info('WhatsApp message sent via Meta', {
        messageId: response.data.messages[0].id,
        to: data.to,
        status: response.status,
      });

      return true;
    } catch (error) {
      logger.error('Meta WhatsApp send failed', {
        error: error.message,
        to: data.to,
        response: error.response?.data,
      });
      return false;
    }
  }

  /**
   * Send template message via Meta WhatsApp
   */
  async sendTemplate(
    to: string,
    templateName: string,
    languageCode: string = 'en',
    components?: any[]
  ): Promise<boolean> {
    try {
      if (!this.metaApiUrl || !this.metaAccessToken || !this.metaPhoneNumberId) {
        logger.warn('Meta WhatsApp API not configured for template messages');
        return false;
      }

      const response = await axios.post(
        `${this.metaApiUrl}/${this.metaPhoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          to: to,
          type: 'template',
          template: {
            name: templateName,
            language: {
              code: languageCode,
            },
            components: components || [],
          },
        },
        {
          headers: {
            'Authorization': `Bearer ${this.metaAccessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      logger.info('WhatsApp template sent via Meta', {
        messageId: response.data.messages[0].id,
        to: to,
        templateName: templateName,
        languageCode: languageCode,
      });

      return true;
    } catch (error) {
      logger.error('Meta WhatsApp template send failed', {
        error: error.message,
        to: to,
        templateName: templateName,
        response: error.response?.data,
      });
      return false;
    }
  }

  /**
   * Verify WhatsApp configuration
   */
  async verifyConnection(): Promise<boolean> {
    try {
      if (this.twilioClient) {
        // Verify Twilio connection
        const account = await this.twilioClient.api.accounts(config.twilio.accountSid).fetch();
        logger.info('Twilio WhatsApp connection verified', { accountSid: account.sid });
        return true;
      }

      if (this.metaApiUrl && this.metaAccessToken && this.metaPhoneNumberId) {
        // Verify Meta API connection
        const response = await axios.get(
          `${this.metaApiUrl}/${this.metaPhoneNumberId}`,
          {
            headers: {
              'Authorization': `Bearer ${this.metaAccessToken}`,
            },
          }
        );
        logger.info('Meta WhatsApp API connection verified', { phoneNumberId: response.data.id });
        return true;
      }

      logger.warn('No WhatsApp provider configured for verification');
      return false;
    } catch (error) {
      logger.error('WhatsApp provider verification failed', { error: error.message });
      return false;
    }
  }
}