const mongoose = require('mongoose');

const costOptionSchema = new mongoose.Schema({
  optionName: { type: String, default: '' },
  unitCost: { type: Number, default: 0 },
  currency: { type: String, default: 'USD' },
  moq: { type: Number, default: 0 },
  leadTimeDays: { type: Number, default: 0 },
  notes: { type: String, default: '' },
}, { _id: true });

const colorwayOverrideSchema = new mongoose.Schema({
  colourId: { type: mongoose.Schema.Types.ObjectId },
  unitCost: { type: Number, default: 0 },
  notes: { type: String, default: '' },
}, { _id: false });

const costLineItemSchema = new mongoose.Schema({
  bomItemId: { type: mongoose.Schema.Types.ObjectId },
  bomSection: { type: String, default: '' },
  description: { type: String, default: '' },
  qty: { type: Number, default: 1 },
  unit: { type: String, default: '' },
  fabricRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Fabric', default: null },
  trimRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Trim', default: null },
  options: [costOptionSchema],
  selectedOption: { type: Number, default: 0 },
  colorwayOverrides: [colorwayOverrideSchema],
}, { _id: true });

const costingScenarioSchema = new mongoose.Schema({
  style: { type: mongoose.Schema.Types.ObjectId, ref: 'Style', required: true },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
  version: { type: Number, default: 1 },
  status: { type: String, enum: ['draft', 'submitted', 'selected', 'rejected'], default: 'draft' },
  lineItems: [costLineItemSchema],
  laborCost: { type: Number, default: 0 },
  overheadPercent: { type: Number, default: 0 },
  freightCost: { type: Number, default: 0 },
  dutyPercent: { type: Number, default: 0 },
  totalFOB: { type: Number, default: 0 },
  totalLanded: { type: Number, default: 0 },
  margin: { type: Number, default: 0 },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  submittedDate: { type: Date, default: null },
  notes: { type: String, default: '' },
}, { timestamps: true });

costingScenarioSchema.index({ style: 1, vendor: 1 });

const auditPlugin = require('../plugins/auditPlugin');
costingScenarioSchema.plugin(auditPlugin, { entityType: 'CostingScenario' });

module.exports = mongoose.model('CostingScenario', costingScenarioSchema);
