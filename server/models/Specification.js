const mongoose = require('mongoose');

const measurementValueSchema = new mongoose.Schema({
  size: { type: String, required: true },
  value: { type: Number, default: 0 },
}, { _id: false });

const measurementSchema = new mongoose.Schema({
  pom: { type: String, required: true },
  description: { type: String, default: '' },
  values: [measurementValueSchema],
  tolerancePlus: { type: Number, default: 0 },
  toleranceMinus: { type: Number, default: 0 },
}, { _id: true });

const specificationSchema = new mongoose.Schema({
  styleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Style', required: true, unique: true },
  measurements: [measurementSchema],
  sketches: [{
    url: { type: String, required: true },
    label: { type: String, default: '' },
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Specification', specificationSchema);
