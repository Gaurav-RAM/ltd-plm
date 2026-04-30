const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema({
  vendorCode: { type: String, required: true, unique: true, trim: true },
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
  paymentTerms: { type: String, default: '' },
  leadTimeDays: { type: Number, default: 0 },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  status: { type: String, enum: ['active', 'inactive', 'probation'], default: 'active' },
  portalUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

vendorSchema.index({ vendorCode: 'text', companyName: 'text' });

const auditPlugin = require('../plugins/auditPlugin');
vendorSchema.plugin(auditPlugin, { entityType: 'Vendor' });

module.exports = mongoose.model('Vendor', vendorSchema);
