const mongoose = require('mongoose');

const colourSchema = new mongoose.Schema({
  name: { type: String, required: true },
  hexCode: { type: String, default: '' },
  pantoneRef: { type: String, default: '' },
  labDipStatus: { type: String, enum: ['pending', 'submitted', 'approved', 'rejected'], default: 'pending' },
}, { _id: true });

const styleSchema = new mongoose.Schema({
  styleNo: { type: String, required: true, unique: true, trim: true },
  description: { type: String, default: '' },
  label: { type: String, default: '' },
  designNo: { type: String, default: '' },
  brand: { type: String, default: '' },
  story: { type: String, default: '' },
  license: { type: String, default: '' },
  department: { type: String, default: '' },
  designer: { type: String, default: '' },
  category: { type: String, default: '' },
  subCategory: { type: String, default: '' },
  type: { type: String, default: '' },
  subType: { type: String, default: '' },
  gender: { type: String, default: '' },
  season: { type: mongoose.Schema.Types.ObjectId, ref: 'Season', default: null },
  collection: { type: String, default: '' },
  costCenter: { type: String, default: '' },
  sellPrice: { type: Number, default: 0 },
  retailPrice: { type: Number, default: 0 },
  altRetailPrice: { type: Number, default: 0 },
  sizeScaleName: { type: String, default: '' },
  sizes: [{ type: String }],
  tariff: { type: String, default: '' },
  colours: [colourSchema],
  images: [{
    url: { type: String, required: true },
    isPrimary: { type: Boolean, default: false },
  }],
  status: {
    type: String,
    enum: ['draft', 'design_review', 'production_review', 'final_approval', 'approved', 'rejected', 'cancelled'],
    default: 'draft',
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

styleSchema.index({ status: 1 });
styleSchema.index({ category: 1 });
styleSchema.index({ season: 1 });
styleSchema.index({ brand: 1 });
styleSchema.index({ description: 'text', styleNo: 'text', designer: 'text', category: 'text' });

const auditPlugin = require('../plugins/auditPlugin');
styleSchema.plugin(auditPlugin, { entityType: 'Style' });

module.exports = mongoose.model('Style', styleSchema);
