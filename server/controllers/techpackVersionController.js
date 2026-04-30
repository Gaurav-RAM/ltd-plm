const TechPackVersion = require('../models/TechPackVersion');
const Style = require('../models/Style');
const { buildSnapshot } = require('../utils/techPackSnapshot');

const MAX_PUBLISH_RETRIES = 5;

async function publishVersion({ styleId, userId, label = '', round = null, reason = 'manual', notes = '', force = false }) {
  const style = await Style.findById(styleId);
  if (!style) {
    const err = new Error('Style not found');
    err.status = 404;
    throw err;
  }

  const { snapshot, contentHash } = await buildSnapshot(styleId, { round });

  const last = await TechPackVersion.findOne({ style: styleId }).sort({ version: -1 }).lean();
  if (last && last.contentHash === contentHash && !force) {
    const err = new Error('No changes since last published version');
    err.status = 409;
    err.code = 'no_changes';
    err.existingVersion = last.version;
    throw err;
  }

  let attempt = 0;
  let created = null;
  let lastVersionNum = last?.version || 0;

  while (attempt < MAX_PUBLISH_RETRIES) {
    attempt += 1;
    const nextVersion = lastVersionNum + 1;
    try {
      created = await TechPackVersion.create({
        style: styleId,
        version: nextVersion,
        label,
        round: round || null,
        snapshot,
        contentHash,
        publishedBy: userId,
        publishedAt: new Date(),
        reason,
        notes,
        status: 'active',
      });
      break;
    } catch (err) {
      if (err?.code === 11000 && /version/.test(err?.message || '')) {
        const latest = await TechPackVersion.findOne({ style: styleId }).sort({ version: -1 }).lean();
        lastVersionNum = latest?.version || lastVersionNum + 1;
        continue;
      }
      throw err;
    }
  }

  if (!created) {
    const err = new Error('Failed to allocate tech pack version after retries');
    err.status = 500;
    throw err;
  }

  try {
    const { renderPdfAndStore } = require('../utils/techPackPublishSink');
    await renderPdfAndStore(created);
  } catch (renderErr) {
    console.error('[TechPackVersion] PDF render/store skipped or failed:', renderErr?.message);
  }

  return created;
}

exports.publishVersion = publishVersion;

exports.publish = async (req, res) => {
  try {
    const { label, round, reason, notes, force } = req.body || {};
    const created = await publishVersion({
      styleId: req.params.id,
      userId: req.user._id,
      label,
      round,
      reason: reason || 'manual',
      notes,
      force: Boolean(force),
    });

    const out = created.toObject ? created.toObject() : created;
    delete out.snapshot;
    res.status(201).json(out);
  } catch (error) {
    const status = error.status || 500;
    if (error.code === 'no_changes') {
      return res.status(409).json({
        message: error.message,
        existingVersion: error.existingVersion,
        code: 'no_changes',
      });
    }
    res.status(status).json({ message: error.message || 'Failed to publish tech pack' });
  }
};

exports.list = async (req, res) => {
  try {
    const includeRevoked = req.query.includeRevoked === 'true';
    const filter = { style: req.params.id };
    if (!includeRevoked) filter.status = { $ne: 'revoked' };

    const versions = await TechPackVersion.find(filter)
      .select('-snapshot')
      .sort({ version: -1 })
      .populate('publishedBy', 'name email role')
      .lean();

    res.json(versions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const includeFull = req.query.full === 'true';
    const query = TechPackVersion.findOne({
      style: req.params.id,
      version: parseInt(req.params.version, 10),
    }).populate('publishedBy', 'name email role');

    if (!includeFull) query.select('-snapshot');

    const version = await query.lean();
    if (!version) return res.status(404).json({ message: 'Tech pack version not found' });
    res.json(version);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.revoke = async (req, res) => {
  try {
    const version = await TechPackVersion.findOne({
      style: req.params.id,
      version: parseInt(req.params.version, 10),
    });
    if (!version) return res.status(404).json({ message: 'Tech pack version not found' });
    version.status = 'revoked';
    await version.save();
    const out = version.toObject();
    delete out.snapshot;
    res.json(out);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
