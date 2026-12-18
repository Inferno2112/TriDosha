const pino = require('pino');
const { getEnv } = require('./env');

function createLogger() {
  let level = 'info';
  try {
    const env = getEnv();
    level = env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL;
  } catch {
    level = process.env.NODE_ENV === 'test' ? 'silent' : 'info';
  }

  return pino({
    level,
    // Never log health text, emails, passwords, cookies, or authorization tokens.
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers["set-cookie"]',
        '*.password',
        '*.passwordHash',
        '*.token',
        '*.refreshToken',
        '*.email',
        '*.symptom',
        '*.rawInput',
        '*.messages',
      ],
      censor: '[REDACTED]',
    },
  });
}

const logger = createLogger();

module.exports = { logger, createLogger };
