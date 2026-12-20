const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { getEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const { logger } = require('./config/logger');
const { createApp } = require('./app');

const mongoose = require('mongoose');
async function connectOnRender(uri) {
  try {
    await connectDB(uri);
  } catch (error) {
    // Mongoose reconnects after a successful connection, but initial failures need a retry.
    logger.warn(
      { name: error.name, code: error.code },
      'Database unavailable. Retrying in 15 seconds.',
    );
    setTimeout(() => connectOnRender(uri), 15000).unref();
  }
}

async function startServer() {
  const env = getEnv();
  const onRender = process.env.RENDER === 'true';
  if (onRender) void connectOnRender(env.MONGO_URI);
  else await connectDB(env.MONGO_URI);

  const app = createApp(
    onRender
      ? { behindProxy: true, databaseReady: () => mongoose.connection.readyState === 1 }
      : {},
  );
  app.listen(env.PORT, onRender ? '0.0.0.0' : undefined, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'TriDosha server listening');
  });
}

startServer().catch((error) => {
  logger.fatal({ name: error.name }, 'Failed to start server');
  process.exit(1);
});
