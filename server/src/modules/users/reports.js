const crypto = require('node:crypto');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { getEnv } = require('../../config/env');
const Report = require('../../models/Report');
const { AppError } = require('../../utils/AppError');
const { auth } = require('../../middleware/auth');
const router = express.Router();
const types = {
  'application/pdf': ['255044462d', 'pdf'],
  'image/jpeg': ['ffd8ff', 'jpg'],
  'image/png': ['89504e470d0a1a0a', 'png'],
};
function key() {
  const hex = getEnv().REPORT_KEY;
  if (!hex)
    throw new AppError('Report storage is unavailable', {
      statusCode: 503,
      code: 'REPORTS_DISABLED',
    });
  return Buffer.from(hex, 'hex');
}
function info({ _id, name, kind, bytes, createdAt }) {
  return { id: _id, name, kind, bytes, createdAt };
}
function bind(doc) {
  return Buffer.from([doc.userId, doc._id, doc.kind].join(':'));
}
router.use(auth, (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.get('/', async (req, res, next) => {
  try {
    const rows = await Report.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: rows.map(info) });
  } catch (e) {
    next(e);
  }
});
router.post(
  '/',
  rateLimit({ windowMs: 60000, max: 10, keyGenerator: (req) => req.user.id }),
  express.raw({ type: () => true, limit: '5mb', inflate: false }),
  async (req, res, next) => {
    try {
      const kind = req.get('Content-Type'),
        spec = types[kind],
        data = req.body;
      if (
        !Array.isArray(spec) ||
        !Buffer.isBuffer(data) ||
        !data.subarray(0, spec[0].length / 2).equals(Buffer.from(spec[0], 'hex'))
      )
        throw new AppError('Choose a valid PDF, PNG or JPEG file.', {
          statusCode: 400,
          code: 'BAD_REPORT',
        });
      const userId = req.user.id;
      if ((await Report.countDocuments({ userId })) >= 30)
        throw new AppError('Remove a report before adding another. Limit 30.', {
          statusCode: 409,
          code: 'REPORT_LIMIT',
        });
      const name =
        String(req.get('X-Report-Name') || 'Report')
          .replace(/[^a-zA-Z0-9 _-]/g, '')
          .trim()
          .slice(0, 80) || 'Report';
      const doc = new Report({
        userId,
        kind,
        name: name + '.' + spec[1],
        bytes: data.length,
        iv: crypto.randomBytes(12),
      });
      const cipher = crypto.createCipheriv('aes-256-gcm', key(), doc.iv);
      cipher.setAAD(bind(doc));
      doc.encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
      doc.tag = cipher.getAuthTag();
      await doc.save();
      res.status(201).json({ success: true, data: info(doc) });
    } catch (e) {
      next(e);
    }
  },
);
function filter(req) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id))
    throw new AppError('Invalid report', { statusCode: 400, code: 'BAD_ID' });
  return { _id: req.params.id, userId: req.user.id };
}
router.get('/:id', async (req, res, next) => {
  try {
    const doc = await Report.findOne(filter(req)).select('+encrypted');
    if (!doc) throw new AppError('Report unavailable', { statusCode: 404, code: 'NOT_FOUND' });
    const decipher = crypto.createDecipheriv('aes-256-gcm', key(), doc.iv);
    decipher.setAAD(bind(doc));
    decipher.setAuthTag(doc.tag);
    const data = Buffer.concat([decipher.update(doc.encrypted), decipher.final()]);
    res.attachment(doc.name).type('application/octet-stream').send(data);
  } catch (e) {
    next(e);
  }
});
router.delete('/:id', async (req, res, next) => {
  try {
    const doc = await Report.findOneAndDelete(filter(req));
    if (!doc) throw new AppError('Report unavailable', { statusCode: 404, code: 'NOT_FOUND' });
    res.json({ success: true, data: { deleted: true } });
  } catch (e) {
    next(e);
  }
});
module.exports = { router, info };
