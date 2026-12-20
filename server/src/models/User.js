const mongoose = require('mongoose');

const prakritiSchema = new mongoose.Schema(
  {
    vata: { type: Number, min: 0, max: 100, default: null },
    pitta: { type: Number, min: 0, max: 100, default: null },
    kapha: { type: Number, min: 0, max: 100, default: null },
    dominant: {
      type: String,
      enum: ['Vata', 'Pitta', 'Kapha', null],
      default: null,
    },
    takenAt: { type: Date, default: null },
  },
  { _id: false },
);

const preferencesSchema = new mongoose.Schema(
  {
    rememberChats: { type: Boolean, default: false },
  },
  { _id: false },
);

const dailyTokenUsageSchema = new mongoose.Schema(
  {
    date: { type: String, default: '' },
    tokens: { type: Number, default: 0 },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    googleSubject: { type: String, unique: true, sparse: true },
    passwordHash: {
      type: String,
      required: function () {
        return !this.googleSubject;
      },
    },
    mealPlan: mongoose.Schema.Types.Mixed,
    prakriti: {
      type: prakritiSchema,
      default: () => ({}),
    },
    preferences: {
      type: preferencesSchema,
      default: () => ({ rememberChats: false }),
    },
    dailyTokenUsage: {
      type: dailyTokenUsageSchema,
      default: () => ({ date: '', tokens: 0 }),
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

module.exports = mongoose.model('User', userSchema);
