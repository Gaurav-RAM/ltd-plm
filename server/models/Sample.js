const mongoose = require('mongoose');

const sampleSchema = new mongoose.Schema({
  style: { type: mongoose.Schema.Types.ObjectId, ref: 'Style', required: true },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
  sampleType: {
    type: String,
    enum: ['fit', 'size_set', 'pp', 'top_of_production', 'shipment'],
    required: true,
  },
  round: { type: Number, default: 1 },
  status: {
    type: String,
    enum: ['requested', 'submitted', 'in_review', 'approved', 'rejected'],
    default: 'requested',
  },
  requestedDate: { type: Date, default: Date.now },
  receivedDate: { type: Date, default: null },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedDate: { type: Date, default: null },
  images: [{
    url: { type: String, required: true },
    label: { type: String, default: '' },
  }],
  overallNotes: { type: String, default: '' },
}, { timestamps: true });

sampleSchema.index({ style: 1, sampleType: 1, round: 1 });

const auditPlugin = require('../plugins/auditPlugin');
sampleSchema.plugin(auditPlugin, { entityType: 'Sample' });

module.exports = mongoose.model('Sample', sampleSchema);
