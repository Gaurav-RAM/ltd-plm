const mongoose = require('mongoose');

const fitCommentSchema = new mongoose.Schema({
  style: { type: mongoose.Schema.Types.ObjectId, ref: 'Style', required: true },
  sample: { type: mongoose.Schema.Types.ObjectId, ref: 'Sample', default: null },
  round: { type: Number, default: 1 },
  commentType: {
    type: String,
    enum: ['pattern', 'fit', 'construction', 'grading', 'general'],
    default: 'general',
  },
  area: { type: String, default: '' },
  comment: { type: String, required: true },
  attachments: [{
    url: { type: String, required: true },
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isResolved: { type: Boolean, default: false },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  resolvedAt: { type: Date, default: null },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'FitComment', default: null, index: true },
  mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

fitCommentSchema.index({ style: 1, round: 1 });

module.exports = mongoose.model('FitComment', fitCommentSchema);
