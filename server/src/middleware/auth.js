const jwt = require('jsonwebtoken');
const { getEnv } = require('../config/env');
const { AppError } = require('../utils/AppError');

function auth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(
      new AppError('Unauthorized: Missing bearer token', {
        statusCode: 401,
        code: 'UNAUTHORIZED',
      }),
    );
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return next(
      new AppError('Unauthorized: Missing bearer token', {
        statusCode: 401,
        code: 'UNAUTHORIZED',
      }),
    );
  }

  try {
    const decoded = jwt.verify(token, getEnv().JWT_SECRET);
    if (!decoded || typeof decoded.id !== 'string') {
      return next(
        new AppError('Unauthorized: Invalid token payload', {
          statusCode: 401,
          code: 'UNAUTHORIZED',
        }),
      );
    }
    req.user = { id: decoded.id };
    return next();
  } catch (error) {
    const isExpired = error && error.name === 'TokenExpiredError';
    return next(
      new AppError(isExpired ? 'Unauthorized: Token expired' : 'Unauthorized: Invalid token', {
        statusCode: 401,
        code: isExpired ? 'TOKEN_EXPIRED' : 'UNAUTHORIZED',
      }),
    );
  }
}

module.exports = { auth };
