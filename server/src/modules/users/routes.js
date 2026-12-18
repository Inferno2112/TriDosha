const express = require('express');
const { auth } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const { updatePreferencesSchema } = require('./schema');
const controller = require('./controller');

function createUsersRouter() {
  const router = express.Router();

  router.patch(
    '/me/preferences',
    auth,
    validate({ body: updatePreferencesSchema }),
    controller.updatePreferences,
  );
  router.get('/me/export', auth, controller.exportData);
  router.delete('/me', auth, controller.deleteAccount);

  return router;
}

module.exports = { createUsersRouter };
