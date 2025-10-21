import nodemailer from 'nodemailer';
import { config } from '@/config';
import { logger } from '@/lib/logger';
import { NotificationData } from '../notification.service';

/**
 * Email provider class
 */
export class EmailProvider {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransporter({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465, // true for 465, false for other ports
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }

  /**
   * Send email notification
   */
  async send(data: NotificationData): Promise<boolean> {
    try {
      if (!config.smtp.host || !config.smtp.user || !config.smtp.pass) {
        logger.warn('SMTP configuration missing, skipping email send');
        return false;
      }

      const mailOptions = {
        from: config.smtp.from || config.smtp.user,
        to: data.to,
        subject: data.title,
        html: this.generateEmailTemplate(data),
      };

      const result = await this.transporter.sendMail(mailOptions);
      
      logger.info('Email sent successfully', {
        messageId: result.messageId,
        to: data.to,
        subject: data.title,
      });

      return true;
    } catch (error) {
      logger.error('Email send failed', {
        error: error.message,
        to: data.to,
        subject: data.title,
      });
      return false;
    }
  }

  /**
   * Generate HTML email template
   */
  private generateEmailTemplate(data: NotificationData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${data.title}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              background-color: #4f46e5;
              color: white;
              padding: 20px;
              text-align: center;
              border-radius: 8px 8px 0 0;
            }
            .content {
              background-color: #f9fafb;
              padding: 30px;
              border-radius: 0 0 8px 8px;
            }
            .footer {
              text-align: center;
              margin-top: 20px;
              color: #6b7280;
              font-size: 14px;
            }
            .button {
              display: inline-block;
              background-color: #4f46e5;
              color: white;
              padding: 12px 24px;
              text-decoration: none;
              border-radius: 6px;
              margin: 20px 0;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>EmpowHerNet</h1>
          </div>
          <div class="content">
            <h2>${data.title}</h2>
            <p>${data.message.replace(/\n/g, '<br>')}</p>
            ${data.data?.actionUrl ? `
              <a href="${data.data.actionUrl}" class="button">Take Action</a>
            ` : ''}
          </div>
          <div class="footer">
            <p>This is an automated message from EmpowHerNet. Please do not reply to this email.</p>
            <p>© 2024 EmpowHerNet. All rights reserved.</p>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Verify email configuration
   */
  async verifyConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      logger.info('Email provider connection verified');
      return true;
    } catch (error) {
      logger.error('Email provider connection failed', { error: error.message });
      return false;
    }
  }
}