const express = require('express');
const { auth } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const { createAuthRateLimiter } = require('../../middleware/rateLimit');
const { registerSchema, loginSchema } = require('./schema');
const controller = require('./controller');

function createAuthRouter({ authRateLimiter } = {}) {
  const router = express.Router();
  const limiter = authRateLimiter || createAuthRateLimiter();

  router.post('/register', limiter, validate({ body: registerSchema }), controller.register);
  router.post('/login', limiter, validate({ body: loginSchema }), controller.login);
  router.post('/refresh', limiter, controller.refresh);
  router.post('/logout', controller.logout);
  router.get('/me', auth, controller.me);

  return router;
}

module.exports = { createAuthRouter };
