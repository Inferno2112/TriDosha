const { getEnv } = require('../config/env');
const { logger } = require('../config/logger');
const { AppError } = require('../utils/AppError');

function notFoundHandler(_req, _res, next) {
  next(
    new AppError('Route not found', {
      statusCode: 404,
      code: 'NOT_FOUND',
    }),
  );
}

function errorHandler(err, req, res, _next) {
  let isProduction = false;
  try {
    isProduction = getEnv().NODE_ENV === 'production';
  } catch {
    isProduction = process.env.NODE_ENV === 'production';
  }

  const reqLog = req.log || logger;

  if (err?.type === 'entity.too.large')
    return res.status(413).json({
      success: false,
      error: { code: 'SIZE_LIMIT', message: 'Upload exceeds the size limit.' },
    });
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      reqLog.error({ errName: err.name, code: err.code }, 'application error');
    }
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.statusCode >= 500 && isProduction ? 'Internal server error' : err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
  }

  // Express JSON syntax error or payload too large
  if (err && (err.type === 'entity.parse.failed' || err.type === 'entity.too.large')) {
    return res.status(err.status || 400).json({
      success: false,
      error: {
        code: err.type === 'entity.too.large' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
        message:
          err.type === 'entity.too.large'
            ? 'Request payload exceeds size limit'
            : 'Malformed JSON request body',
      },
    });
  }

  // Mongoose duplicate key error
  if (err && err.code === 11000) {
    return res.status(409).json({
      success: false,
      error: {
        code: 'CONFLICT',
        message: 'A record with these unique fields already exists',
      },
    });
  }

  // Mongoose validation or cast error
  if (err && (err.name === 'ValidationError' || err.name === 'CastError')) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid data provided',
      },
    });
  }

  reqLog.error({ errName: err && err.name, statusCode: err && err.statusCode }, 'unhandled error');
  const statusCode = err && typeof err.statusCode === 'number' ? err.statusCode : 500;
  return res.status(statusCode).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: isProduction
        ? 'Internal server error'
        : (err && err.message) || 'Internal server error',
    },
  });
}

module.exports = { notFoundHandler, errorHandler };
