const mongoose = require('mongoose');

const knowledgeChunkSchema = new mongoose.Schema(
  {
    chunkId: {
      type: String,
      required: true,
      unique: true,
    },
    profileId: {
      type: String,
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['remedy', 'diet', 'yoga', 'lifestyle'],
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    dosha: {
      type: String,
      required: true,
    },
    sourceId: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      default: [],
    },
    hash: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  },
);

module.exports = mongoose.model('KnowledgeChunk', knowledgeChunkSchema);
