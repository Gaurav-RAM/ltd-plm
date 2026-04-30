const mongoose = require('mongoose');

const vendorAllocationSchema = new mongoose.Schema({
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  season: { type: mongoose.Schema.Types.ObjectId, ref: 'Season', required: true },
  collection: { type: String, default: '' },
  allocatedStyles: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Style' }],
  status: { type: String, enum: ['proposed', 'confirmed', 'completed'], default: 'proposed' },
  allocatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  allocatedDate: { type: Date, default: Date.now },
}, { timestamps: true });

vendorAllocationSchema.index({ vendor: 1, season: 1 });

module.exports = mongoose.model('VendorAllocation', vendorAllocationSchema);
