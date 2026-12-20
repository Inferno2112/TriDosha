const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rawInput: {
      type: String,
      required: true,
      trim: true,
    },
    parsed: {
      symptoms: [{ type: String }],
      course: String,
      durationDays: { type: Number, min: 0, max: 365, default: null },
      selfSeverity: { type: Number, min: 1, max: 5, default: 2 },
    },
    matchedProfileId: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    matchedSymptom: {
      type: String,
      required: true,
      trim: true,
    },
    dosha: {
      type: String,
      default: 'general',
    },
    triage: {
      level: {
        type: String,
        enum: ['emergency', 'see_doctor', 'self_care'],
        default: 'self_care',
      },
      reasons: [{ type: String }],
      message: { type: String, default: '' },
    },
    doshaEstimate: {
      vata: { type: Number, default: 33 },
      pitta: { type: Number, default: 33 },
      kapha: { type: Number, default: 34 },
      dominant: { type: String, default: 'general' },
    },
    profile: {
      ageGroup: {
        type: String,
        enum: ['young', 'adult', 'elderly'],
        default: 'adult',
      },
      lifestyle: {
        type: String,
        enum: ['student', 'working', 'other'],
        default: 'other',
      },
      activityLevel: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium',
      },
    },
    recommendations: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ remedies: [], diet: { eat: [], avoid: [] }, lifestyle: [], yoga: [] }),
    },
    ranking: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    routine: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    patternAlert: {
      type: String,
      default: '',
    },
    historyCount: {
      type: Number,
      default: 0,
    },
    personalization: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
    },
    fallbackMessage: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

assessmentSchema.index({ userId: 1, createdAt: -1 });
assessmentSchema.index({ userId: 1, matchedProfileId: 1, createdAt: -1 });

module.exports = mongoose.model('Assessment', assessmentSchema);
