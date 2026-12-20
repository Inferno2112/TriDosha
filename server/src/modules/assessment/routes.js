const express = require('express');
const { auth } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const { createAssessmentSchema, historyQuerySchema, idParamSchema } = require('./schema');
const controller = require('./controller');

function createAssessmentRouter() {
  const router = express.Router();

  router.post('/screen', auth, validate({ body: createAssessmentSchema }), (req, res) => {
    const { symptom, duration_days, self_severity } = req.body;
    res.json({
      success: true,
      data: require('../../../utils/domain').triage(
        symptom,
        duration_days,
        self_severity,
        req.body.urgent,
      ),
    });
  });
  router.post('/', auth, validate({ body: createAssessmentSchema }), controller.create);
  router.get('/', auth, validate({ query: historyQuerySchema }), controller.list);
  router.get('/:id', auth, validate({ params: idParamSchema }), controller.getById);

  return router;
}

module.exports = { createAssessmentRouter };
