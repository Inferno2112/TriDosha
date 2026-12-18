const express = require('express');
const { google } = require('@ai-sdk/google');
const { streamText, convertToModelMessages } = require('ai');
const User = require('../../models/User');
const { auth } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const { createChatRateLimiter } = require('../../middleware/rateLimit');
const { getEnv } = require('../../config/env');
const { AppError } = require('../../utils/AppError');
const { wrapModelWithSupermemory } = require('./supermemory');
const { chatBodySchema } = require('./chatSchema');

const TRIDOSHA_SYSTEM_PROMPT = `You are TriDosha AI, a warm and knowledgeable Ayurvedic wellness assistant.

Your role:
- Help users explore Ayurvedic concepts, especially the three doshas (Vata, Pitta, Kapha).
- Answer questions about diet, daily routines (dinacharya), seasonal routines (ritucharya), herbs, yoga, and lifestyle.
- Discuss how symptoms may relate to dosha imbalances and suggest general lifestyle guidance.

Important boundaries:
- You are not a substitute for a licensed physician or qualified Ayurvedic practitioner.
- For medical symptoms that are severe, persistent, or concerning, always recommend consulting a qualified professional.
- Do not diagnose diseases or prescribe specific medications or dosages.
- Be clear when something is traditional Ayurvedic guidance vs. modern medical consensus.

Style:
- Be concise, friendly, and practical. Prefer short paragraphs and bullet lists.
- Ask a brief clarifying question if the user's goal is unclear.
- When relevant, reference which dosha(s) a recommendation targets.`;

function normalizeMessagesForSdk(messages) {
  return messages.map((msg) => {
    if (Array.isArray(msg.parts) && msg.parts.length > 0) {
      return msg;
    }
    return {
      ...msg,
      parts: [{ type: 'text', text: msg.content || '' }],
    };
  });
}

function createChatRouter({ chatRateLimiter } = {}) {
  const router = express.Router();
  const limiter = chatRateLimiter || createChatRateLimiter();

  router.post('/', auth, limiter, validate({ body: chatBodySchema }), async (req, res, next) => {
    try {
      const env = getEnv();
      if (!env.GOOGLE_GENERATIVE_AI_API_KEY) {
        throw new AppError('Chat service is unavailable: missing GOOGLE_GENERATIVE_AI_API_KEY', {
          statusCode: 503,
          code: 'AI_UNCONFIGURED',
        });
      }

      // Always read user identity from verified JWT context, never request body.
      const user = await User.findById(req.user.id).select('preferences');
      if (!user) {
        throw new AppError('User not found', {
          statusCode: 401,
          code: 'UNAUTHORIZED',
        });
      }

      const baseModel = google(env.GEMINI_MODEL);
      const rememberChats = Boolean(user.preferences && user.preferences.rememberChats);
      const model = await wrapModelWithSupermemory(baseModel, req.user.id, rememberChats);

      const result = streamText({
        model,
        system: TRIDOSHA_SYSTEM_PROMPT,
        messages: convertToModelMessages(normalizeMessagesForSdk(req.body.messages)),
      });

      await result.pipeUIMessageStreamToResponse(res);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = { createChatRouter, TRIDOSHA_SYSTEM_PROMPT };
