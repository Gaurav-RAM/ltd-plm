const mongoose = require('mongoose');

const trimColorwaySchema = new mongoose.Schema({
  name: { type: String, required: true },
  hexCode: { type: String, default: '' },
  swatchImage: { type: String, default: '' },
}, { _id: true });

const trimSchema = new mongoose.Schema({
  trimId: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['Button', 'Zipper', 'Elastic', 'Thread', 'Snap', 'Label', 'Other'], default: 'Other' },
  material: { type: String, default: '' },
  size: { type: String, default: '' },
  finish: { type: String, default: '' },
  supplier: { type: String, default: '' },
  referenceImage: { type: String, default: '' },
  colorways: [trimColorwaySchema],
  qualityAttributes: { type: Map, of: String },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  tags: [{ type: String }],
}, { timestamps: true });

trimSchema.index({ trimId: 'text', name: 'text' });

const auditPlugin = require('../plugins/auditPlugin');
trimSchema.plugin(auditPlugin, { entityType: 'Trim' });

module.exports = mongoose.model('Trim', trimSchema);
