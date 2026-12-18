const mongoose = require('mongoose');
const { getEnv } = require('./env');
const { logger } = require('./logger');

async function connectDB(uriOverride) {
  const mongoURI = uriOverride || getEnv().MONGO_URI;
  await mongoose.connect(mongoURI, {
    autoIndex: true,
  });
  logger.info('MongoDB connected successfully');
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
