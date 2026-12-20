const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { getEnv } = require('./config/env');
const { requestId } = require('./middleware/requestId');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { AppError } = require('./utils/AppError');
const { createAuthRouter } = require('./modules/auth/routes');
const { createUsersRouter } = require('./modules/users/routes');
const { createAssessmentRouter } = require('./modules/assessment/routes');
const { createRecommendationsRouter } = require('./modules/knowledge/routes');
const { createChatRouter } = require('./modules/ai/chatRoutes');
const { auth } = require('./middleware/auth');
function createApp(options = {}) {
  const env = getEnv();
  const app = express();

  if (options.behindProxy) app.set('trust proxy', 1);
  app.use(requestId);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          return callback(null, true);
        }
        if (env.allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(
          new AppError('CORS blocked for this origin', {
            statusCode: 403,
            code: 'CORS_BLOCKED',
          }),
        );
      },
      credentials: true,
      exposedHeaders: ['X-Conversation-Id'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Report-Name'],
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // Render must be able to start the service before its outbound IPs are allowed in Atlas.
  app.get('/live', (_req, res) => res.status(200).json({ status: 'live' }));
  app.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use((req, res, next) => {
    if (
      !options.databaseReady ||
      options.databaseReady() ||
      ['/api/auth/providers', '/api/knowledge/symptoms'].includes(req.path)
    )
      return next();
    res
      .set('Retry-After', '15')
      .status(503)
      .json({
        success: false,
        error: {
          code: 'DATABASE_UNAVAILABLE',
          message: 'The database is temporarily unavailable. Please try again shortly.',
        },
      });
  });

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        message: 'TriDosha AI backend is running.',
      },
    });
  });

  app.get('/api/health-check', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        message: 'TriDosha AI backend is running.',
      },
    });
  });

  app.use('/api/auth', createAuthRouter({ authRateLimiter: options.authRateLimiter }));
  app.use('/api/meals', require('./modules/users/meals').router);
  app.use('/api/reports', require('./modules/users/reports').router);
  app.use('/api/users', createUsersRouter());
  app.get('/api/analytics/summary', auth, require('./modules/assessment/analytics').summary);
  app.use('/api/prakriti', auth, require('./modules/assessment/quiz').router);
  app.use('/api/assessments', createAssessmentRouter());

  app.use('/api/knowledge/symptoms', createRecommendationsRouter());

  app.use('/api/conversations', auth, require('./modules/ai/conversations').router);
  app.use('/api/chat', createChatRouter({ chatRateLimiter: options.chatRateLimiter }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
