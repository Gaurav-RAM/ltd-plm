const mongoose = require('mongoose');

const artworkFileSchema = new mongoose.Schema({
  url: { type: String, required: true },
  format: { type: String, default: '' },
  version: { type: Number, default: 1 },
}, { _id: true });

const artworkColourSchema = new mongoose.Schema({
  colorRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Color', default: null },
  name: { type: String, default: '' },
  hexCode: { type: String, default: '#CCCCCC' },
  pantoneRef: { type: String, default: '' },
}, { _id: true });

const artworkSchema = new mongoose.Schema({
  artworkId: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['Label', 'Hangtag', 'Print', 'Embroidery', 'Packaging'], default: 'Label' },
  files: [artworkFileSchema],
  colours: [artworkColourSchema],
  dimensions: { type: String, default: '' },
  placement: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'design_review', 'final_approval'], default: 'pending' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  season: { type: mongoose.Schema.Types.ObjectId, ref: 'Season', default: null },
  collection: { type: String, default: '' },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
  submittedByVendor: { type: Boolean, default: false },
  tags: [{ type: String }],
}, { timestamps: true });

artworkSchema.index({ artworkId: 'text', name: 'text' });
artworkSchema.index({ status: 1 });
artworkSchema.index({ season: 1 });
artworkSchema.index({ vendor: 1 });

const auditPlugin = require('../plugins/auditPlugin');
artworkSchema.plugin(auditPlugin, { entityType: 'Artwork' });

module.exports = mongoose.model('Artwork', artworkSchema);
