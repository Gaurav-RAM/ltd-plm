const mongoose = require('mongoose');

const approvalHistorySchema = new mongoose.Schema({
  stage: { type: String, required: true },
  action: {
    type: String,
    enum: ['submitted', 'approved', 'rejected', 'revision_requested'],
    required: true,
  },
  by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  comment: { type: String, default: '' },
  techPackVersion: { type: mongoose.Schema.Types.ObjectId, ref: 'TechPackVersion', default: null },
  techPackVersionNumber: { type: Number, default: null },
  date: { type: Date, default: Date.now },
}, { _id: true });

const approvalSchema = new mongoose.Schema({
  styleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Style', default: null },
  artworkId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', default: null },
  approvalType: {
    type: String,
    enum: ['style', 'sample', 'costing', 'artwork'],
    default: 'style',
  },
  currentStage: { type: String, required: true },
  history: [approvalHistorySchema],
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

approvalSchema.index({ styleId: 1 });
approvalSchema.index({ artworkId: 1 });
approvalSchema.index({ currentStage: 1 });
approvalSchema.index({ approvalType: 1 });

module.exports = mongoose.model('Approval', approvalSchema);
