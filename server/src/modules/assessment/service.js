const mongoose = require('mongoose');
const Assessment = require('../../models/Assessment');
const { AppError } = require('../../utils/AppError');
const {
  getRecommendationsBySymptom,
  normalizeProfile,
} = require('../../../utils/recommendationEngine');
const { generateRoutine } = require('../../../utils/routineGenerator');

async function detectPatternFromDb(userId, matchedProfileId) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Query only matching symptom logs for this user in the last 30 days using the compound index.
  const recentMatching = await Assessment.find({
    userId,
    matchedProfileId,
    createdAt: { $gte: thirtyDaysAgo },
  })
    .sort({ createdAt: 1 })
    .select('parsed.selfSeverity createdAt')
    .lean();

  const historyCount = recentMatching.length;
  let patternAlert = '';
  if (historyCount >= 3) {
    patternAlert = `You logged ${matchedProfileId} ${historyCount} times in the last 30 days. Consider discussing this pattern with a doctor.`;
  }

  return {
    historyCount,
    patternAlert,
  };
}

async function createAssessment(userId, input) {
  const normalizedSymptom = input.symptom.trim().toLowerCase();
  const profile = normalizeProfile({
    age_group: input.age_group,
    lifestyle: input.lifestyle,
    activity_level: input.activity_level,
  });

  const recommendations = getRecommendationsBySymptom(normalizedSymptom, {
    age_group: profile.ageGroup,
    lifestyle: profile.lifestyle,
    activity_level: profile.activityLevel,
  });

  const matchedProfileId =
    recommendations.matched && recommendations.matchedSymptom
      ? recommendations.matchedSymptom.toLowerCase()
      : normalizedSymptom;

  const patternInfo = await detectPatternFromDb(userId, matchedProfileId);
  const routine = generateRoutine(input.wake_up_time, input.sleep_time, recommendations, profile);

  const selfSeverity = input.self_severity ?? 2;
  const doc = await Assessment.create({
    userId,
    rawInput: input.symptom.trim(),
    parsed: {
      symptoms: [matchedProfileId],
      durationDays: input.duration_days ?? null,
      selfSeverity,
    },
    matchedProfileId,
    matchedSymptom: recommendations.matchedSymptom || matchedProfileId,
    dosha: recommendations.dosha,
    triage: {
      level: 'self_care',
      reasons: [],
      message: '',
    },
    doshaEstimate: {
      vata: recommendations.dosha === 'Vata' ? 60 : 20,
      pitta: recommendations.dosha === 'Pitta' ? 60 : 20,
      kapha: recommendations.dosha === 'Kapha' ? 60 : 20,
      dominant: recommendations.dosha,
    },
    profile,
    recommendations: {
      remedies: recommendations.remedies,
      diet: recommendations.diet,
      lifestyle: recommendations.lifestyle,
      yoga: recommendations.yoga,
    },
    ranking: [],
    routine,
    patternAlert: patternInfo.patternAlert,
    historyCount: patternInfo.historyCount,
    personalization: recommendations.personalization || {},
    fallbackMessage: recommendations.matched
      ? ''
      : recommendations.fallbackMessage ||
        'Symptom not found in dataset. Returning safe preventive recommendations.',
  });

  return serializeAssessment(doc);
}

function serializeAssessment(doc) {
  return {
    id: doc._id.toString(),
    matchedProfileId: doc.matchedProfileId,
    matchedSymptom: doc.matchedSymptom,
    dosha: doc.dosha,
    triage: doc.triage,
    doshaEstimate: doc.doshaEstimate,
    profile: doc.profile,
    parsed: doc.parsed,
    recommendations: doc.recommendations,
    ranking: doc.ranking,
    routine: doc.routine,
    patternAlert: doc.patternAlert,
    historyCount: doc.historyCount,
    personalization: doc.personalization,
    fallbackMessage: doc.fallbackMessage || undefined,
    createdAt: doc.createdAt,
  };
}

async function listAssessments(userId, { cursor, limit = 20 } = {}) {
  const filter = { userId };

  if (cursor) {
    const cursorDate = new Date(cursor);
    if (!Number.isNaN(cursorDate.getTime())) {
      filter.createdAt = { $lt: cursorDate };
    } else if (mongoose.Types.ObjectId.isValid(cursor)) {
      filter._id = { $lt: new mongoose.Types.ObjectId(cursor) };
    } else {
      throw new AppError('Invalid pagination cursor', {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
    }
  }

  const rows = await Assessment.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit + 1)
    .lean();

  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  const items = sliced.map((row) => serializeAssessment(row));
  const nextCursor = hasMore ? sliced[sliced.length - 1].createdAt.toISOString() : null;

  return {
    items,
    nextCursor,
    // Legacy compatibility alias until client switches to items in Phase 4
    history: items.map((item) => ({
      _id: item.id,
      id: item.id,
      symptom: item.matchedSymptom,
      dosha: item.dosha,
      ageGroup: item.profile?.ageGroup || 'adult',
      lifestyle: item.profile?.lifestyle || 'other',
      activityLevel: item.profile?.activityLevel || 'medium',
      severityScore: item.parsed?.selfSeverity ?? 2,
      date: item.createdAt,
      createdAt: item.createdAt,
    })),
  };
}

async function getAssessmentById(userId, assessmentId) {
  const doc = await Assessment.findOne({ _id: assessmentId, userId }).lean();
  if (!doc) {
    throw new AppError('Assessment not found', {
      statusCode: 404,
      code: 'NOT_FOUND',
    });
  }
  return serializeAssessment(doc);
}

module.exports = {
  createAssessment,
  listAssessments,
  getAssessmentById,
};
