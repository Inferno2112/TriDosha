const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { getEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const { logger } = require('./config/logger');
const { createApp } = require('./app');

async function startServer() {
  const env = getEnv();
  await connectDB(env.MONGO_URI);

  const app = createApp();
  app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'TriDosha server listening');
  });
}

startServer().catch((error) => {
  logger.fatal({ message: error.message }, 'Failed to start server');
  process.exit(1);
});
