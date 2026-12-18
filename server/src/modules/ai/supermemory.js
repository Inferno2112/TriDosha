const crypto = require('node:crypto');
const { getEnv } = require('../../config/env');
const { logger } = require('../../config/logger');

const memoryPromptTemplate = (data) =>
  `
<tridosha_memory>
  <known_profile>
    ${data.userMemories || 'No prior profile stored yet.'}
  </known_profile>
  <relevant_past_conversation>
    ${data.generalSearchMemories || 'No specifically relevant prior turns.'}
  </relevant_past_conversation>
  Use this context only if it's relevant to the user's current question. Never invent facts that aren't supported by it.
</tridosha_memory>
`.trim();

/**
 * Derive a deterministic, collision-free Supermemory container tag from the
 * authenticated user's id (SHA-256 hex hashed first so raw user ids or emails
 * are never sent to external memory storage).
 */
function toSupermemoryContainerTag(userId) {
  const hashed = crypto.createHash('sha256').update(String(userId)).digest('hex');
  const bytes = new TextEncoder().encode(`u_${hashed}`);
  let out = '';
  for (const byte of bytes) {
    const isAlnum =
      (byte >= 0x30 && byte <= 0x39) ||
      (byte >= 0x41 && byte <= 0x5a) ||
      (byte >= 0x61 && byte <= 0x7a);
    if (isAlnum || byte === 0x5f || byte === 0x2d) {
      out += String.fromCharCode(byte);
    } else {
      out += ':' + byte.toString(16).padStart(2, '0');
    }
  }
  return out;
}

async function wrapModelWithSupermemory(baseModel, userId, rememberChats) {
  const env = getEnv();
  if (!rememberChats || !env.SUPERMEMORY_API_KEY) {
    return baseModel;
  }

  const { withSupermemory } = await import('@supermemory/tools/ai-sdk');
  return withSupermemory(baseModel, toSupermemoryContainerTag(userId), {
    apiKey: env.SUPERMEMORY_API_KEY,
    mode: 'full',
    addMemory: 'always',
    skipMemoryOnError: true,
    promptTemplate: memoryPromptTemplate,
  });
}

async function deleteUserSupermemory(userId) {
  const env = getEnv();
  if (!env.SUPERMEMORY_API_KEY) {
    return { skipped: true };
  }

  const tag = toSupermemoryContainerTag(userId);
  try {
    const { default: Supermemory } = await import('supermemory');
    const client = new Supermemory({ apiKey: env.SUPERMEMORY_API_KEY });
    await client.documents.deleteBulk({ containerTags: [tag] });
    return { skipped: false, deleted: true };
  } catch (error) {
    logger.warn({ errName: error && error.name }, 'Supermemory cleanup failed');
    return { skipped: false, deleted: false };
  }
}

module.exports = {
  toSupermemoryContainerTag,
  wrapModelWithSupermemory,
  deleteUserSupermemory,
};
