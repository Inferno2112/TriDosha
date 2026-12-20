const Report = require('../../models/Report');
const User = require('../../models/User');
const Assessment = require('../../models/Assessment');
const Conversation = require('../../models/Conversation');
const Message = require('../../models/Message');
const RefreshToken = require('../../models/RefreshToken');
const { serializeUser } = require('../auth/service');
const { deleteUserSupermemory } = require('../ai/supermemory');
const { AppError } = require('../../utils/AppError');

async function updatePreferences(userId, { rememberChats }) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { 'preferences.rememberChats': rememberChats } },
    { new: true },
  );
  if (!user) {
    throw new AppError('User not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return serializeUser(user);
}

async function exportUserData(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const [assessments, conversations, messages] = await Promise.all([
    Assessment.find({ userId }).sort({ createdAt: -1 }).lean(),
    Conversation.find({ userId }).sort({ updatedAt: -1 }).lean(),
    Message.find({ userId }).sort({ createdAt: 1 }).lean(),
  ]);

  return {
    reports: (await Report.find({ userId })).map(require('./reports').info),
    mealPlan: user.mealPlan,
    exportedAt: new Date().toISOString(),
    user: serializeUser(user),
    assessments,
    conversations,
    messages,
  };
}

async function deleteUserAccount(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  await Promise.all([
    Report.deleteMany({ userId }),
    Assessment.deleteMany({ userId }),
    Conversation.deleteMany({ userId }),
    Message.deleteMany({ userId }),
    RefreshToken.deleteMany({ userId }),
    deleteUserSupermemory(userId),
  ]);

  await User.deleteOne({ _id: userId });

  return { deleted: true };
}

module.exports = { updatePreferences, exportUserData, deleteUserAccount };
