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
const { validate } = require('./middleware/validate');
const { createAssessmentSchema, historyQuerySchema } = require('./modules/assessment/schema');
const assessmentController = require('./modules/assessment/controller');

function createApp(options = {}) {
  const env = getEnv();
  const app = express();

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
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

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

  app.get('/api/test', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        message: 'Backend is working',
      },
    });
  });

  app.use('/api/auth', createAuthRouter({ authRateLimiter: options.authRateLimiter }));
  app.use('/api/users', createUsersRouter());
  app.use('/api/assessments', createAssessmentRouter());

  // Legacy /api/health/* routes kept in Phase 1 until client switches in Phase 4
  app.post(
    '/api/health/symptom',
    auth,
    validate({ body: createAssessmentSchema }),
    assessmentController.create,
  );
  app.get(
    '/api/health/history',
    auth,
    validate({ query: historyQuerySchema }),
    assessmentController.list,
  );

  app.use('/api/recommendations', createRecommendationsRouter());
  app.use('/api/chat', createChatRouter({ chatRateLimiter: options.chatRateLimiter }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
