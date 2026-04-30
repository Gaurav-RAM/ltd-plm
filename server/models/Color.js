const mongoose = require('mongoose');

const colorSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true },
  hexCode: { type: String, default: '#CCCCCC' },
  pantoneRef: { type: String, default: '' },
  category: {
    type: String,
    enum: ['Reds', 'Oranges', 'Yellows', 'Greens', 'Blues', 'Purples', 'Neutrals', 'Blacks', 'Whites', 'Metallics'],
    default: 'Neutrals',
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active',
  },
}, { timestamps: true });

colorSchema.index({ status: 1 });
colorSchema.index({ category: 1 });

const auditPlugin = require('../plugins/auditPlugin');
colorSchema.plugin(auditPlugin, { entityType: 'Color' });

module.exports = mongoose.model('Color', colorSchema);
