import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

// Import configurations
import { config } from '@/config';
import { connectDB } from '@/lib/db';
import { logger, morganStream } from '@/lib/logger';
import { errorHandler, notFoundHandler } from '@/lib/error';
import { initializeI18n } from '@/lib/i18n';

// Import routes
import authRoutes from '@/api/auth/auth.routes';
import schemesRoutes from '@/api/schemes/schemes.routes';
import groupsRoutes from '@/api/groups/groups.routes';

// Import services
import { NotificationService } from '@/services/notification.service';
import { addCleanupJob } from '@/jobs/queue';

// Import middleware
import { authMiddleware } from '@/middlewares/auth.middleware';

/**
 * Initialize Express application
 */
const app = express();
const server = createServer(app);

// Initialize Socket.IO
const io = new SocketIOServer(server, {
  cors: {
    origin: config.cors.origin,
    methods: ['GET', 'POST'],
  },
});

// Global middleware
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    success: false,
    error: {
      message: 'Too many requests from this IP, please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
app.use(morgan('combined', { stream: morganStream }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'EmpowHerNet Backend is running',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
    version: '1.0.0',
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/schemes', schemesRoutes);
app.use('/api/groups', groupsRoutes);

// Socket.IO connection handling
io.on('connection', (socket) => {
  logger.info('Socket.IO client connected', { socketId: socket.id });

  // Join group room
  socket.on('join-group', (groupId: string) => {
    socket.join(`group-${groupId}`);
    logger.info('Socket joined group room', { socketId: socket.id, groupId });
  });

  // Leave group room
  socket.on('leave-group', (groupId: string) => {
    socket.leave(`group-${groupId}`);
    logger.info('Socket left group room', { socketId: socket.id, groupId });
  });

  // Handle new post
  socket.on('new-post', (data: { groupId: string; post: any }) => {
    socket.to(`group-${data.groupId}`).emit('post-created', data.post);
    logger.info('New post broadcasted', { socketId: socket.id, groupId: data.groupId });
  });

  // Handle new comment
  socket.on('new-comment', (data: { postId: string; comment: any }) => {
    socket.emit('comment-created', data.comment);
    logger.info('New comment broadcasted', { socketId: socket.id, postId: data.postId });
  });

  // Handle post like
  socket.on('post-like', (data: { postId: string; likes: number }) => {
    socket.emit('post-liked', data);
    logger.info('Post like broadcasted', { socketId: socket.id, postId: data.postId });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    logger.info('Socket.IO client disconnected', { socketId: socket.id });
  });
});

// Make io available to routes
app.set('io', io);

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

/**
 * Initialize application
 */
const initializeApp = async (): Promise<void> => {
  try {
    // Connect to database
    await connectDB();

    // Initialize i18n
    await initializeI18n();

    // Initialize notification service
    const notificationService = new NotificationService();

    // Schedule cleanup jobs
    await addCleanupJob();

    logger.info('EmpowHerNet Backend initialized successfully', {
      port: config.port,
      environment: config.nodeEnv,
      mongoUri: config.mongoUri ? 'Connected' : 'Not configured',
      redisUrl: config.redis.url,
    });
  } catch (error) {
    logger.error('Application initialization failed', { error: error.message });
    process.exit(1);
  }
};

/**
 * Start server
 */
const startServer = (): void => {
  server.listen(config.port, () => {
    logger.info(`EmpowHerNet Backend server started on port ${config.port}`, {
      port: config.port,
      environment: config.nodeEnv,
      url: `http://localhost:${config.port}`,
    });
  });
};

/**
 * Graceful shutdown
 */
const gracefulShutdown = (): void => {
  logger.info('Received shutdown signal, closing server gracefully...');

  server.close(() => {
    logger.info('HTTP server closed');

    // Close database connections
    process.exit(0);
  });

  // Force close after 10 seconds
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

// Handle shutdown signals
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { error: error.message, stack: error.stack });
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', { reason, promise });
  process.exit(1);
});

// Initialize and start the application
initializeApp().then(() => {
  startServer();
});

export default app;