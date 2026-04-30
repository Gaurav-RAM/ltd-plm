const mongoose = require('mongoose');

const patternSchema = new mongoose.Schema({
  pattern: { type: String, required: true },
  description: { type: String, default: '' },
  example: { type: String, default: '' },
}, { _id: false });

const nomenclatureConfigSchema = new mongoose.Schema({
  patterns: {
    type: Map,
    of: patternSchema,
  },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('NomenclatureConfig', nomenclatureConfigSchema);
