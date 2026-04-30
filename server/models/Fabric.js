const mongoose = require('mongoose');

const fabricColorwaySchema = new mongoose.Schema({
  name: { type: String, required: true },
  hexCode: { type: String, default: '' },
  pantoneRef: { type: String, default: '' },
  swatchImage: { type: String, default: '' },
}, { _id: true });

const testResultSchema = new mongoose.Schema({
  testType: { type: String, required: true },
  result: { type: String, enum: ['pass', 'fail', 'conditional'], required: true },
  notes: { type: String, default: '' },
  testedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  testedDate: { type: Date, default: Date.now },
}, { _id: true });

const fabricSchema = new mongoose.Schema({
  fabricId: { type: String, required: true, unique: true, trim: true },
  supplierFabricId: { type: String, default: '' },
  name: { type: String, required: true },
  construction: { type: String, enum: ['Knit', 'Woven', 'Non-Woven'], default: 'Woven' },
  fiberContent: { type: String, default: '' },
  weightGSM: { type: Number, default: 0 },
  yarnCount: { type: String, default: '' },
  finish: { type: String, default: '' },
  stretchPercent: { type: Number, default: 0 },
  cuttableWidth: { type: String, default: '' },
  // Legacy field kept for backward compatibility during migration
  width: { type: String, default: '' },
  primaryMill: { type: mongoose.Schema.Types.ObjectId, ref: 'Mill', default: null },
  // Legacy field kept for backward compatibility during migration
  supplier: { type: String, default: '' },
  price: { type: Number, default: 0 },
  priceCurrency: { type: String, default: 'USD' },
  moq: { type: Number, default: 0 },
  mcq: { type: Number, default: 0 },
  leadTimeDays: { type: Number, default: 0 },
  qualityRating: { type: Number, default: 0, min: 0, max: 5 },
  referenceImage: { type: String, default: '' },
  colorways: [fabricColorwaySchema],
  testResults: [testResultSchema],
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  tags: [{ type: String }],
}, { timestamps: true });

fabricSchema.index({ fabricId: 'text', name: 'text', fiberContent: 'text' });
fabricSchema.index({ construction: 1 });
fabricSchema.index({ status: 1 });
fabricSchema.index({ primaryMill: 1 });

const auditPlugin = require('../plugins/auditPlugin');
fabricSchema.plugin(auditPlugin, { entityType: 'Fabric' });

module.exports = mongoose.model('Fabric', fabricSchema);
