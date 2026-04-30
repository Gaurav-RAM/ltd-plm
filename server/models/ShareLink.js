const mongoose = require('mongoose');
const crypto = require('crypto');

const shareLinkSchema = new mongoose.Schema({
  token: {
    type: String,
    required: true,
    unique: true,
    default: () => crypto.randomBytes(24).toString('hex'),
  },
  style: { type: mongoose.Schema.Types.ObjectId, ref: 'Style', required: true },
  techPackVersion: { type: mongoose.Schema.Types.ObjectId, ref: 'TechPackVersion', default: null },
  round: { type: Number, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date, required: true },
  accessCount: { type: Number, default: 0 },
  lastAccessedAt: { type: Date, default: null },
  isRevoked: { type: Boolean, default: false },
}, { timestamps: true });

shareLinkSchema.index({ token: 1 });
shareLinkSchema.index({ style: 1 });
shareLinkSchema.index({ techPackVersion: 1 });
shareLinkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('ShareLink', shareLinkSchema);
