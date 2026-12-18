const crypto = require('node:crypto');
const { logger } = require('../config/logger');

function requestId(req, res, next) {
  const incomingId = req.headers['x-request-id'];
  const id =
    typeof incomingId === 'string' && incomingId.trim().length > 0 && incomingId.length <= 128
      ? incomingId.trim()
      : crypto.randomUUID();

  req.id = id;
  res.setHeader('X-Request-Id', id);
  req.log = logger.child({ requestId: id });

  const startMs = Date.now();
  res.on('finish', () => {
    req.log.info(
      {
        method: req.method,
        path: req.originalUrl.split('?')[0],
        statusCode: res.statusCode,
        durationMs: Date.now() - startMs,
      },
      'request completed',
    );
  });

  next();
}

module.exports = { requestId };
