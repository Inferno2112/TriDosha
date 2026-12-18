const path = require('node:path');
const express = require('express');
const { z } = require('zod');
const { validate } = require('../../middleware/validate');
const { getRecommendationsBySymptom } = require('../../../utils/recommendationEngine');
const ayurvedaData = require(path.join(__dirname, '..', '..', '..', 'data', 'ayurvedaData.json'));

const symptomParamSchema = z
  .object({
    symptom: z.string().trim().min(1).max(160),
  })
  .strict();

function createRecommendationsRouter() {
  const router = express.Router();

  router.get('/', (_req, res) => {
    const symptoms = ayurvedaData.map((entry) => ({
      symptom: entry.symptom,
      dosha: entry.dosha,
      aliases: Array.isArray(entry.symptoms_alias) ? entry.symptoms_alias : [],
    }));
    res.status(200).json({
      success: true,
      data: { symptoms },
    });
  });

  router.get('/:symptom', validate({ params: symptomParamSchema }), (req, res) => {
    const recommendations = getRecommendationsBySymptom(req.params.symptom);
    res.status(200).json({
      success: true,
      data: { recommendations },
    });
  });

  return router;
}

module.exports = { createRecommendationsRouter };
