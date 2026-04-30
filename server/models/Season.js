const mongoose = require('mongoose');

const collectionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
}, { _id: true });

const seasonSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true },
  year: { type: Number, required: true },
  seasonType: {
    type: String,
    enum: ['SS', 'AW', 'Resort', 'Pre-Fall', 'Cruise'],
    required: true,
  },
  status: {
    type: String,
    enum: ['planning', 'active', 'archived'],
    default: 'planning',
  },
  startDate: { type: Date, default: null },
  endDate: { type: Date, default: null },
  collections: [collectionSchema],
}, { timestamps: true });

seasonSchema.index({ year: -1 });
seasonSchema.index({ status: 1 });

const auditPlugin = require('../plugins/auditPlugin');
seasonSchema.plugin(auditPlugin, { entityType: 'Season' });

module.exports = mongoose.model('Season', seasonSchema);
