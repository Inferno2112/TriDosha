const { embed } = require('ai');
const { google } = require('@ai-sdk/google');
const { createHash } = require('node:crypto');
const Chunk = require('../../models/KnowledgeChunk');
const { chunks } = require('../../../utils/corpus');
const { getEnv } = require('../../config/env');
function corpus() {
  return chunks().map((c) => ({
    ...c,
    hash: createHash('sha256')
      .update(getEnv().GEMINI_EMBEDDING_MODEL + JSON.stringify(c))
      .digest('hex'),
  }));
}
async function vector(value) {
  return (
    await embed({
      model: google.textEmbeddingModel(getEnv().GEMINI_EMBEDDING_MODEL),
      value,
      abortSignal: AbortSignal.timeout(6000),
      maxRetries: 1,
    })
  ).embedding;
}
async function index() {
  const rows = corpus();
  if (!rows.length) {
    console.log('No reviewed chunks to embed');
    return;
  }
  await require('../../config/db').connectDB(getEnv().MONGO_URI);
  for (const c of rows) {
    if (await Chunk.exists({ chunkId: c.chunkId, hash: c.hash })) continue;
    await Chunk.updateOne(
      { chunkId: c.chunkId },
      { ...c, embedding: await vector(c.text) },
      { upsert: true },
    );
  }
}
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
function cosine(a, b) {
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}
async function search(query) {
  const hashes = corpus().map((c) => c.hash);
  if (!hashes.length) return [];
  const rows = await Chunk.find({ hash: { $in: hashes } }).lean();
  if (!rows.length) return [];
  const q = await vector(query);
  // Conservative starting threshold pending calibration against reviewed examples.
  return rows
    .map(({ text, sourceId, embedding }) => ({ text, sourceId, score: cosine(q, embedding) }))
    .filter((r) => r.score >= 0.8)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}
if (require.main === module) {
  require('dotenv').config();
  index().finally(() => require('mongoose').disconnect());
}
module.exports = { search, cosine };
