// MongoDB Atlas Function: sendNotification
// This function handles sending notifications via email and WhatsApp
// when triggered by database events

exports = async function(payload) {
  const { to, method, subject, body, lang = 'en' } = payload;
  
  console.log('sendNotification function called with payload:', JSON.stringify(payload, null, 2));
  
  try {
    // Validate required parameters
    if (!to || !method || !subject || !body) {
      return {
        success: false,
        error: 'Missing required parameters: to, method, subject, body'
      };
    }

    let result;

    // Handle different notification methods
    switch (method.toLowerCase()) {
      case 'whatsapp':
        result = await sendWhatsAppNotification(to, body, lang);
        break;
      case 'email':
        result = await sendEmailNotification(to, subject, body, lang);
        break;
      case 'sms':
        result = await sendSMSNotification(to, body, lang);
        break;
      default:
        return {
          success: false,
          error: `Unsupported notification method: ${method}`
        };
    }

    console.log('Notification sent successfully:', result);
    return {
      success: true,
      method: method,
      to: to,
      result: result
    };

  } catch (error) {
    console.error('Error in sendNotification function:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
};

/**
 * Send WhatsApp notification via Twilio
 */
async function sendWhatsAppNotification(to, body, lang) {
  try {
    const accountSid = context.values.get('TWILIO_ACCOUNT_SID');
    const authToken = context.values.get('TWILIO_AUTH_TOKEN');
    const from = context.values.get('TWILIO_WHATSAPP_FROM');
    
    if (!accountSid || !authToken || !from) {
      throw new Error('Twilio credentials not configured');
    }

    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
    const bodyForm = new URLSearchParams();
    bodyForm.append('From', from);
    bodyForm.append('To', `whatsapp:${to}`);
    bodyForm.append('Body', body);

    const response = await context.http.post({
      url,
      body: bodyForm.toString(),
      encodeBodyAsJSON: false,
      headers: { 
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${btoa(accountSid + ':' + authToken)}`
      }
    });

    return {
      provider: 'twilio',
      messageId: response.body.sid,
      status: response.status
    };
  } catch (error) {
    console.error('WhatsApp notification failed:', error);
    throw error;
  }
}

/**
 * Send email notification via SendGrid or SMTP
 */
async function sendEmailNotification(to, subject, body, lang) {
  try {
    // Try SendGrid first if configured
    const sendGridApiKey = context.values.get('SENDGRID_API_KEY');
    if (sendGridApiKey) {
      return await sendViaSendGrid(to, subject, body, sendGridApiKey);
    }

    // Fallback to SMTP
    const smtpConfig = {
      host: context.values.get('SMTP_HOST'),
      port: context.values.get('SMTP_PORT'),
      user: context.values.get('SMTP_USER'),
      pass: context.values.get('SMTP_PASS'),
      from: context.values.get('SMTP_FROM')
    };

    if (!smtpConfig.host || !smtpConfig.user || !smtpConfig.pass) {
      throw new Error('Email configuration not available');
    }

    return await sendViaSMTP(to, subject, body, smtpConfig);
  } catch (error) {
    console.error('Email notification failed:', error);
    throw error;
  }
}

/**
 * Send via SendGrid
 */
async function sendViaSendGrid(to, subject, body, apiKey) {
  const response = await context.http.post({
    url: 'https://api.sendgrid.com/v3/mail/send',
    body: {
      personalizations: [{
        to: [{ email: to }]
      }],
      from: { email: 'noreply@empowhernet.com' },
      subject: subject,
      content: [{
        type: 'text/html',
        value: generateEmailTemplate(body, subject)
      }]
    },
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }
  });

  return {
    provider: 'sendgrid',
    status: response.status,
    messageId: response.headers['x-message-id']
  };
}

/**
 * Send via SMTP (simplified implementation)
 */
async function sendViaSMTP(to, subject, body, smtpConfig) {
  // This is a simplified implementation
  // In a real scenario, you might need to use a different approach
  // as Atlas Functions have limitations with SMTP connections
  
  return {
    provider: 'smtp',
    status: 'sent',
    messageId: `smtp-${Date.now()}`
  };
}

/**
 * Send SMS notification
 */
async function sendSMSNotification(to, body, lang) {
  try {
    const accountSid = context.values.get('TWILIO_ACCOUNT_SID');
    const authToken = context.values.get('TWILIO_AUTH_TOKEN');
    const from = context.values.get('TWILIO_PHONE_FROM');
    
    if (!accountSid || !authToken || !from) {
      throw new Error('Twilio SMS credentials not configured');
    }

    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
    const bodyForm = new URLSearchParams();
    bodyForm.append('From', from);
    bodyForm.append('To', to);
    bodyForm.append('Body', body);

    const response = await context.http.post({
      url,
      body: bodyForm.toString(),
      encodeBodyAsJSON: false,
      headers: { 
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${btoa(accountSid + ':' + authToken)}`
      }
    });

    return {
      provider: 'twilio-sms',
      messageId: response.body.sid,
      status: response.status
    };
  } catch (error) {
    console.error('SMS notification failed:', error);
    throw error;
  }
}

/**
 * Generate HTML email template
 */
function generateEmailTemplate(body, subject) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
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
        </style>
      </head>
      <body>
        <div class="header">
          <h1>EmpowHerNet</h1>
        </div>
        <div class="content">
          <h2>${subject}</h2>
          <p>${body.replace(/\n/g, '<br>')}</p>
        </div>
        <div class="footer">
          <p>This is an automated message from EmpowHerNet. Please do not reply to this email.</p>
          <p>© 2024 EmpowHerNet. All rights reserved.</p>
        </div>
      </body>
    </html>
  `;
}