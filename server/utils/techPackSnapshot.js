const crypto = require('crypto');
const Style = require('../models/Style');
const BOM = require('../models/BOM');
const Specification = require('../models/Specification');
const Sample = require('../models/Sample');
const FitComment = require('../models/FitComment');
const PPComment = require('../models/PPComment');

const VOLATILE_FIELDS = new Set(['__v', 'updatedAt', 'createdAt']);

function canonicalize(value) {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.map(canonicalize);
  if (typeof value === 'object') {
    if (value instanceof Date) return value.toISOString();
    if (typeof value.toHexString === 'function') return value.toHexString();
    const out = {};
    const keys = Object.keys(value).filter(k => !VOLATILE_FIELDS.has(k)).sort();
    for (const k of keys) out[k] = canonicalize(value[k]);
    return out;
  }
  return value;
}

function canonicalHash(snapshot) {
  const canon = canonicalize(snapshot);
  const json = JSON.stringify(canon);
  return crypto.createHash('sha256').update(json).digest('hex');
}

function pickFabric(f) {
  if (!f) return null;
  return {
    _id: f._id,
    fabricId: f.fabricId,
    name: f.name,
    construction: f.construction,
    fiberContent: f.fiberContent,
    weightGSM: f.weightGSM,
    yarnCount: f.yarnCount,
    finish: f.finish,
    cuttableWidth: f.cuttableWidth,
    width: f.width,
    referenceImage: f.referenceImage,
    colorways: f.colorways,
    price: f.price,
    priceCurrency: f.priceCurrency,
    moq: f.moq,
  };
}

function pickTrim(t) {
  if (!t) return null;
  return {
    _id: t._id,
    trimId: t.trimId,
    name: t.name,
    type: t.type,
    material: t.material,
    size: t.size,
    finish: t.finish,
    referenceImage: t.referenceImage,
    colorways: t.colorways,
  };
}

function pickArtwork(a) {
  if (!a) return null;
  return {
    _id: a._id,
    artworkId: a.artworkId,
    name: a.name,
    type: a.type,
    dimensions: a.dimensions,
    placement: a.placement,
    files: a.files,
    colours: a.colours,
  };
}

async function buildSnapshot(styleId, opts = {}) {
  const { round = null, includeComments = true } = opts;

  const style = await Style.findById(styleId)
    .populate('season', 'code name year seasonType')
    .populate('createdBy', 'name email')
    .lean();

  if (!style) {
    const err = new Error('Style not found');
    err.status = 404;
    throw err;
  }

  const bom = await BOM.findOne({ styleId: style._id })
    .populate('sections.items.fabricRef')
    .populate('sections.items.trimRef')
    .populate('sections.items.artworkRef')
    .lean();

  const specification = await Specification.findOne({ styleId: style._id }).lean();

  const sampleQuery = { style: style._id };
  if (round) sampleQuery.round = round;
  const samples = await Sample.find(sampleQuery)
    .populate('vendor', 'vendorCode companyName')
    .sort({ sampleType: 1, round: 1 })
    .lean();

  let fitComments = [];
  let ppComments = [];
  if (includeComments) {
    const commentQuery = { style: style._id };
    if (round) commentQuery.round = round;
    fitComments = await FitComment.find(commentQuery)
      .populate('createdBy', 'name')
      .sort({ createdAt: 1 })
      .lean();
    ppComments = await PPComment.find(commentQuery)
      .populate('createdBy', 'name')
      .sort({ createdAt: 1 })
      .lean();
  }

  const resolvedFabrics = [];
  const resolvedTrims = [];
  const resolvedArtworks = [];
  const seenFabrics = new Set();
  const seenTrims = new Set();
  const seenArtworks = new Set();

  if (bom?.sections) {
    for (const section of bom.sections) {
      for (const item of section.items || []) {
        if (item.fabricRef?._id && !seenFabrics.has(String(item.fabricRef._id))) {
          seenFabrics.add(String(item.fabricRef._id));
          resolvedFabrics.push(pickFabric(item.fabricRef));
        }
        if (item.trimRef?._id && !seenTrims.has(String(item.trimRef._id))) {
          seenTrims.add(String(item.trimRef._id));
          resolvedTrims.push(pickTrim(item.trimRef));
        }
        if (item.artworkRef?._id && !seenArtworks.has(String(item.artworkRef._id))) {
          seenArtworks.add(String(item.artworkRef._id));
          resolvedArtworks.push(pickArtwork(item.artworkRef));
        }
      }
    }
  }

  const snapshot = {
    style,
    bom,
    specification,
    samples,
    fitComments,
    ppComments,
    resolvedFabrics,
    resolvedTrims,
    resolvedArtworks,
    season: style.season || null,
  };

  const contentHash = canonicalHash(snapshot);

  return { snapshot, contentHash };
}

module.exports = {
  buildSnapshot,
  canonicalHash,
  canonicalize,
};
