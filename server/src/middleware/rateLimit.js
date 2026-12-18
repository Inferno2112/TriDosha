const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { getEnv } = require('../config/env');

function createAuthRateLimiter(maxRequests) {
  const limit = maxRequests ?? getEnv().RATE_LIMIT_AUTH_MAX;
  return rateLimit({
    windowMs: 60 * 1000,
    max: limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Please try again in a minute.',
        },
      });
    },
  });
}

function createChatRateLimiter(maxRequests) {
  const limit = maxRequests ?? getEnv().RATE_LIMIT_CHAT_MAX;
  return rateLimit({
    windowMs: 60 * 60 * 1000,
    max: limit,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) =>
      req.user && req.user.id ? `user:${req.user.id}` : ipKeyGenerator(req.ip),
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Hourly chat rate limit reached. Please wait before sending more messages.',
        },
      });
    },
  });
}

module.exports = { createAuthRateLimiter, createChatRateLimiter };
