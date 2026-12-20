const mongoose = require('mongoose');
const schema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    kind: { type: String, required: true },
    bytes: Number,
    iv: Buffer,
    tag: Buffer,
    encrypted: { type: Buffer, select: false },
  },
  { timestamps: true },
);
schema.index({ userId: 1, createdAt: -1 });
module.exports = mongoose.model('Report', schema);
