const mongoose = require('mongoose');

const millSchema = new mongoose.Schema({
  millCode: { type: String, required: true, unique: true, trim: true },
  companyName: { type: String, required: true },
  contactPerson: { type: String, default: '' },
  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  address: {
    street: { type: String, default: '' },
    city: { type: String, default: '' },
    country: { type: String, default: '' },
  },
  capabilities: [{ type: String }],
  certifications: [{ type: String }],
  rating: { type: Number, default: 0, min: 0, max: 5 },
  status: { type: String, enum: ['active', 'inactive', 'under-evaluation'], default: 'active' },
}, { timestamps: true });

millSchema.index({ millCode: 'text', companyName: 'text' });

const auditPlugin = require('../plugins/auditPlugin');
millSchema.plugin(auditPlugin, { entityType: 'Mill' });

module.exports = mongoose.model('Mill', millSchema);
