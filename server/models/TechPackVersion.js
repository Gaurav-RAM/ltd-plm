const mongoose = require('mongoose');

const pdfMetaSchema = new mongoose.Schema({
  storageKey: { type: String, default: '' },
  sizeBytes: { type: Number, default: 0 },
  sha256: { type: String, default: '' },
}, { _id: false });

const techPackVersionSchema = new mongoose.Schema({
  style: { type: mongoose.Schema.Types.ObjectId, ref: 'Style', required: true, index: true },
  version: { type: Number, required: true },
  label: { type: String, default: '' },
  round: { type: Number, default: null },

  snapshot: {
    style: { type: Object, required: true },
    bom: { type: Object, default: null },
    specification: { type: Object, default: null },
    samples: { type: Array, default: [] },
    fitComments: { type: Array, default: [] },
    ppComments: { type: Array, default: [] },
    resolvedFabrics: { type: Array, default: [] },
    resolvedTrims: { type: Array, default: [] },
    resolvedArtworks: { type: Array, default: [] },
    season: { type: Object, default: null },
  },

  contentHash: { type: String, required: true, index: true },

  pdf: { type: pdfMetaSchema, default: () => ({}) },

  publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  publishedAt: { type: Date, default: Date.now, index: true },
  reason: {
    type: String,
    enum: ['manual', 'submit_review', 'share', 'approval', 'production_release'],
    default: 'manual',
  },
  notes: { type: String, default: '' },

  status: {
    type: String,
    enum: ['active', 'superseded', 'revoked'],
    default: 'active',
    index: true,
  },
  supersededBy: { type: mongoose.Schema.Types.ObjectId, ref: 'TechPackVersion', default: null },
}, {
  timestamps: true,
  minimize: false,
});

techPackVersionSchema.index({ style: 1, version: -1 }, { unique: true });
techPackVersionSchema.index({ style: 1, status: 1 });

module.exports = mongoose.model('TechPackVersion', techPackVersionSchema);
