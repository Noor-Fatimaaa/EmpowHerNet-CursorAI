import dotenv from 'dotenv';
import { z } from 'joi';

// Load environment variables
dotenv.config();

// Environment validation schema
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default(4000),
  MONGO_URI: z.string().min(1, 'MongoDB URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT secret must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),
  BCRYPT_SALT: z.string().transform(Number).default(10),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().transform(Number).optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().email().optional(),
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_WHATSAPP_FROM: z.string().optional(),
  META_WHATSAPP_API_URL: z.string().optional(),
  META_WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  META_WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  AI_API_KEY: z.string().optional(),
  AI_PROVIDER: z.enum(['openai', 'azure', 'vertex']).default('openai'),
  ATLAS_APP_ID: z.string().optional(),
  ATLAS_FUNCTIONS_KEY: z.string().optional(),
  MAX_FILE_SIZE: z.string().transform(Number).default(10485760),
  UPLOAD_PATH: z.string().default('uploads'),
  RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.string().transform(Number).default(100),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  LOG_FILE: z.string().default('logs/app.log'),
});

// Validate environment variables
const env = envSchema.parse(process.env);

export const config = {
  // Server
  port: env.PORT,
  nodeEnv: env.NODE_ENV,
  isDevelopment: env.NODE_ENV === 'development',
  isProduction: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',

  // Database
  mongoUri: env.MONGO_URI,

  // JWT
  jwt: {
    secret: env.JWT_SECRET,
    expiresIn: env.JWT_EXPIRES_IN,
    refreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
  },

  // Password hashing
  bcryptSalt: env.BCRYPT_SALT,

  // Redis
  redis: {
    url: env.REDIS_URL,
  },

  // Email
  smtp: {
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.SMTP_FROM,
  },

  // Twilio
  twilio: {
    accountSid: env.TWILIO_ACCOUNT_SID,
    authToken: env.TWILIO_AUTH_TOKEN,
    whatsappFrom: env.TWILIO_WHATSAPP_FROM,
  },

  // Meta WhatsApp
  metaWhatsapp: {
    apiUrl: env.META_WHATSAPP_API_URL,
    accessToken: env.META_WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: env.META_WHATSAPP_PHONE_NUMBER_ID,
  },

  // AI
  ai: {
    apiKey: env.AI_API_KEY,
    provider: env.AI_PROVIDER,
  },

  // MongoDB Atlas
  atlas: {
    appId: env.ATLAS_APP_ID,
    functionsKey: env.ATLAS_FUNCTIONS_KEY,
  },

  // File upload
  upload: {
    maxFileSize: env.MAX_FILE_SIZE,
    path: env.UPLOAD_PATH,
  },

  // Rate limiting
  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
  },

  // CORS
  cors: {
    origin: env.CORS_ORIGIN,
  },

  // Logging
  logging: {
    level: env.LOG_LEVEL,
    file: env.LOG_FILE,
  },
};

export default config;