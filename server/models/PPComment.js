const mongoose = require('mongoose');

const ppCommentSchema = new mongoose.Schema({
  style: { type: mongoose.Schema.Types.ObjectId, ref: 'Style', required: true },
  colourId: { type: mongoose.Schema.Types.ObjectId, default: null },
  sample: { type: mongoose.Schema.Types.ObjectId, ref: 'Sample', default: null },
  round: { type: Number, default: 1 },
  commentType: {
    type: String,
    enum: ['fabric', 'trim', 'color_match', 'construction', 'general'],
    default: 'general',
  },
  component: { type: String, default: '' },
  comment: { type: String, required: true },
  attachments: [{
    url: { type: String, required: true },
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isResolved: { type: Boolean, default: false },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'PPComment', default: null, index: true },
  mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

ppCommentSchema.index({ style: 1, colourId: 1 });

module.exports = mongoose.model('PPComment', ppCommentSchema);
