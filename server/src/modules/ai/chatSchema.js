const { z } = require('zod');

const messagePartSchema = z
  .object({
    type: z.string().min(1).max(64),
    text: z.string().max(2000, 'Message part exceeds 2000 character limit').optional(),
  })
  .passthrough();

const uiMessageSchema = z
  .object({
    id: z.string().max(128).optional(),
    role: z.enum(['user', 'assistant', 'system']),
    parts: z.array(messagePartSchema).min(1).max(20).optional(),
    content: z.string().max(2000).optional(),
  })
  .passthrough();

const chatBodySchema = z
  .object({
    id: z.string().max(128).optional(),
    conversationId: z.string().max(128).optional(),
    messages: z
      .array(uiMessageSchema)
      .min(1, 'At least one message is required')
      .max(50, 'Conversation context cannot exceed 50 messages'),
    trigger: z.string().max(64).optional(),
    messageId: z.string().max(128).optional(),
  })
  .strict();

module.exports = { chatBodySchema };
