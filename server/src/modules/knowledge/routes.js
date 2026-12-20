const express = require('express');
const { catalog, candidates } = require('../../../utils/domain');
function createRecommendationsRouter() {
  const router = express.Router();
  router.get('/', (req, res) => {
    const q = String(req.query.q || '').slice(0, 300);
    res.json({ success: true, data: { symptoms: q ? candidates(q) : catalog } });
  });
  return router;
}
module.exports = { createRecommendationsRouter };
