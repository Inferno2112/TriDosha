const router = require('express').Router();
const Conversation = require('../../models/Conversation');
const Message = require('../../models/Message');
const { AppError } = require('../../utils/AppError');
const { z } = require('zod');
const { validate } = require('../../middleware/validate');
async function owned(userId, id) {
  const doc = /^[a-f\d]{24}$/i.test(id) && (await Conversation.findOne({ userId, _id: id }));
  if (!doc) throw new AppError('Conversation unavailable', { statusCode: 404, code: 'NOT_FOUND' });
  return doc;
}
router.get('/', async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: await Conversation.find({ userId: req.user.id })
        .sort({ updatedAt: -1 })
        .select('title updatedAt')
        .limit(100),
    });
  } catch (e) {
    next(e);
  }
});
router.use('/:id', async (req, res, next) => {
  try {
    req.chat = await owned(req.user.id, req.params.id);
    next();
  } catch (e) {
    next(e);
  }
});
router.get('/:id', async (req, res, next) => {
  try {
    const rows = await Message.find({ userId: req.user.id, conversationId: req.chat.id })
      .sort({ _id: -1 })
      .limit(40);
    res.json({
      success: true,
      data: rows.reverse().map(({ id, role, parts }) => ({ id, role, parts })),
    });
  } catch (e) {
    next(e);
  }
});
router.patch(
  '/:id',
  validate({ body: z.object({ title: z.string().trim().min(1).max(120) }).strict() }),
  async (req, res, next) => {
    try {
      req.chat.title = req.body.title;
      await req.chat.save();
      res.json({ success: true });
    } catch (e) {
      next(e);
    }
  },
);
router.delete('/:id', async (req, res, next) => {
  try {
    await Message.deleteMany({ conversationId: req.chat.id, userId: req.user.id });
    await req.chat.deleteOne();
    res.json({ success: true });
  } catch (e) {
    next(e);
  }
});
async function save(userId, chat, text, reply) {
  const doc = chat || (await Conversation.create({ userId, title: text.slice(0, 80) }));
  await Message.insertMany(
    [text, reply].map((value, i) => ({
      userId,
      conversationId: doc.id,
      role: i ? 'assistant' : 'user',
      parts: [{ type: 'text', text: value }],
    })),
  );
  await Conversation.updateOne({ _id: doc.id, userId }, { $currentDate: { updatedAt: true } });
  return doc.id;
}
module.exports = { router, owned, save };
