const express = require('express');
const { auth } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const { createAuthRateLimiter } = require('../../middleware/rateLimit');
const { registerSchema, loginSchema } = require('./schema');
const controller = require('./controller');

function createAuthRouter({ authRateLimiter } = {}) {
  const router = express.Router();
  const limiter = authRateLimiter || createAuthRateLimiter();

  const { z } = require('zod');
  router.get('/providers', (_req, res) =>
    res.json({
      success: true,
      data: { googleClientId: require('../../config/env').getEnv().GOOGLE_CLIENT_ID },
    }),
  );
  router.post(
    '/google',
    limiter,
    validate({ body: z.object({ credential: z.string().min(10).max(8192) }).strict() }),
    require('./google').login,
  );
  router.post('/register', limiter, validate({ body: registerSchema }), controller.register);
  router.post('/login', limiter, validate({ body: loginSchema }), controller.login);
  // Reloading a page must not consume the sign-in attempt allowance.
  router.post('/refresh', createAuthRateLimiter(60), controller.refresh);
  router.post('/logout', controller.logout);
  router.get('/me', auth, controller.me);

  return router;
}

module.exports = { createAuthRouter };
