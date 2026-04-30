const mongoose = require('mongoose');

const fabricMillSourceSchema = new mongoose.Schema({
  fabric: { type: mongoose.Schema.Types.ObjectId, ref: 'Fabric', required: true },
  mill: { type: mongoose.Schema.Types.ObjectId, ref: 'Mill', required: true },
  supplierFabricId: { type: String, default: '' },
  price: { type: Number, default: 0 },
  priceCurrency: { type: String, default: 'USD' },
  moq: { type: Number, default: 0 },
  mcq: { type: Number, default: 0 },
  leadTimeDays: { type: Number, default: 0 },
  qualityRating: { type: Number, default: 0, min: 0, max: 5 },
  status: { type: String, enum: ['active', 'inactive', 'under-evaluation'], default: 'active' },
  notes: { type: String, default: '' },
}, { timestamps: true });

fabricMillSourceSchema.index({ fabric: 1, mill: 1 }, { unique: true });

const auditPlugin = require('../plugins/auditPlugin');
fabricMillSourceSchema.plugin(auditPlugin, { entityType: 'FabricMillSource' });

module.exports = mongoose.model('FabricMillSource', fabricMillSourceSchema);
