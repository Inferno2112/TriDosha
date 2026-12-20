const mongoose = require('mongoose');
const Assessment = require('../../models/Assessment');
const { AppError } = require('../../utils/AppError');
const { normalizeProfile } = require('../../../utils/recommendationEngine');
const { generateRoutine } = require('../../../utils/routineGenerator');

async function detectPatternFromDb(userId, matchedProfileId) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Query only matching symptom logs for this user in the last 30 days using the compound index.
  const previous = await Assessment.countDocuments({
    userId,
    matchedProfileId,
    createdAt: { $gte: thirtyDaysAgo },
  });
  return require('../../../utils/patternDetector').pattern(matchedProfileId, previous);
}

async function createAssessment(userId, input) {
  const normalizedSymptom = input.symptom.trim().toLowerCase();
  const profile = normalizeProfile({
    age_group: input.age_group,
    lifestyle: input.lifestyle,
    activity_level: input.activity_level,
  });

  const { triage } = require('../../../utils/domain');
  const { rank } = require('../../../utils/rank');
  let safety = triage(normalizedSymptom, input.duration_days, input.self_severity, input.urgent);
  const env = require('../../config/env').getEnv();
  const model =
    env.GOOGLE_GENERATIVE_AI_API_KEY &&
    process.env.ENABLE_AI_PARSER === 'true' &&
    safety.level === 'self_care'
      ? require('@ai-sdk/google').google(env.GEMINI_MODEL)
      : null;
  const parsed = await require('../ai/agent').parseSymptoms(normalizedSymptom, model);
  const symptoms = parsed.symptoms;
  if (safety.level === 'self_care' && parsed.redFlags?.length)
    safety = {
      level: 'emergency',
      reasons: ['Possible red flag'],
      message: 'Seek emergency help now. In India call 112.',
    };
  if (safety.level === 'self_care')
    safety = triage(
      normalizedSymptom,
      input.duration_days ?? parsed.durationDays,
      input.self_severity ?? parsed.severity,
    );
  if (safety.level === 'self_care' && input.course === 'worse')
    safety = {
      level: 'see_doctor',
      reasons: ['Worsening symptoms'],
      message:
        'You reported worsening symptoms. Contact a doctor promptly and share your health history.',
    };
  const allow = safety.level === 'self_care' && symptoms.length > 0;
  const user = await require('../../models/User').findById(userId).select('prakriti').lean();
  const ranking = allow ? rank(symptoms, user?.prakriti?.dominant, profile) : [];
  const matchedProfileId = ranking[0]?.symptom || symptoms[0] || normalizedSymptom;
  const patternInfo = await detectPatternFromDb(userId, matchedProfileId);
  const dosha = ranking[0]?.dosha || 'general';
  const approved = allow
    ? require('../../../utils/corpus').reviewed.find((x) => x.symptom === matchedProfileId)
    : null;
  const doc = await Assessment.create({
    recommendations: approved
      ? {
          remedies: approved.remedies,
          diet: approved.diet,
          yoga: approved.yoga,
          lifestyle: approved.lifestyle,
          sources: approved.sources,
        }
      : undefined,
    userId,
    rawInput: input.symptom,
    profile,
    matchedProfileId,
    matchedSymptom: matchedProfileId,
    parsed: {
      course: input.course,
      symptoms,
      durationDays: input.duration_days,
      selfSeverity: input.self_severity ?? null,
    },
    triage: safety,
    ranking,
    dosha,
    doshaEstimate: { dominant: dosha, vata: null, pitta: null, kapha: null },
    routine: allow ? generateRoutine(input.wake_up_time, input.sleep_time) : [],
    ...patternInfo,
    fallbackMessage: approved
      ? ''
      : allow
        ? 'No reviewed remedy is available for this entry.'
        : safety.level === 'self_care'
          ? 'No confident match. Try a suggested symptom.'
          : '',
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
