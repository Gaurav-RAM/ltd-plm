const mongoose = require('mongoose');

const colorwayValueSchema = new mongoose.Schema({
  colourId: { type: mongoose.Schema.Types.ObjectId },
  colourName: { type: String, default: '' },
  value: { type: String, default: '' },
  swatchRef: { type: String, default: '' },
}, { _id: false });

const bomItemSchema = new mongoose.Schema({
  itemNo: { type: Number, required: true },
  fabricRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Fabric', default: null },
  trimRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Trim', default: null },
  artworkRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', default: null },
  description: { type: String, default: '' },
  placement: { type: String, default: '' },
  qty: { type: Number, default: 0 },
  unit: { type: String, default: '' },
  moq: { type: Number, default: 0 },
  colorwayValues: [colorwayValueSchema],
}, { _id: true });

const bomSectionSchema = new mongoose.Schema({
  sectionName: {
    type: String,
    enum: ['Fabric', 'Trim', 'Branding', 'Labels', 'Packaging', 'Make'],
    required: true,
  },
  items: [bomItemSchema],
}, { _id: true });

const bomSchema = new mongoose.Schema({
  styleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Style', required: true, unique: true },
  sections: [bomSectionSchema],
  makeNotes: [{ type: String }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const auditPlugin = require('../plugins/auditPlugin');
bomSchema.plugin(auditPlugin, { entityType: 'BOM' });

module.exports = mongoose.model('BOM', bomSchema);
