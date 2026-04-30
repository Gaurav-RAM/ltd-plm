const ShareLink = require('../models/ShareLink');
const Style = require('../models/Style');
const TechPackVersion = require('../models/TechPackVersion');
const {
  getTechPackPdfStream,
  putTechPackPdf,
} = require('../utils/techPackStorage');
const { renderTechPackPDFToBuffer } = require('../utils/techPackPdfRenderer');
const { publishVersion } = require('./techpackVersionController');

async function resolveVersionForStyle({ styleId, explicitVersionId, explicitVersionNumber, userId, round }) {
  if (explicitVersionId) {
    const v = await TechPackVersion.findById(explicitVersionId);
    if (v) return v;
  }
  if (explicitVersionNumber != null) {
    const v = await TechPackVersion.findOne({ style: styleId, version: explicitVersionNumber });
    if (v) return v;
  }
  const latest = await TechPackVersion.findOne({ style: styleId, status: 'active' }).sort({ version: -1 });
  if (latest) return latest;

  return publishVersion({
    styleId,
    userId,
    reason: 'share',
    label: 'Auto-published on share',
    round,
  });
}

exports.createShareLink = async (req, res) => {
  try {
    const { styleId, round, expiresInDays, techPackVersion, techPackVersionId } = req.body;

    const style = await Style.findById(styleId);
    if (!style) return res.status(404).json({ message: 'Style not found' });

    const version = await resolveVersionForStyle({
      styleId,
      explicitVersionId: techPackVersionId,
      explicitVersionNumber: typeof techPackVersion === 'number' ? techPackVersion : null,
      userId: req.user._id,
      round: round || null,
    });

    const days = Math.min(Math.max(expiresInDays || 30, 1), 90);
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    const link = await ShareLink.create({
      style: styleId,
      techPackVersion: version._id,
      round: version.round || round || null,
      createdBy: req.user._id,
      expiresAt,
    });

    res.status(201).json({
      _id: link._id,
      token: link.token,
      round: link.round,
      expiresAt: link.expiresAt,
      techPackVersion: {
        _id: version._id,
        version: version.version,
        label: version.label,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.listShareLinks = async (req, res) => {
  try {
    const { styleId } = req.params;
    const links = await ShareLink.find({ style: styleId, isRevoked: false })
      .populate('createdBy', 'name')
      .populate('techPackVersion', 'version label status publishedAt')
      .sort('-createdAt');
    res.json(links);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.revokeShareLink = async (req, res) => {
  try {
    const link = await ShareLink.findById(req.params.id);
    if (!link) return res.status(404).json({ message: 'Share link not found' });
    link.isRevoked = true;
    await link.save();
    res.json({ message: 'Link revoked' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.accessSharedTechPack = async (req, res) => {
  try {
    const link = await ShareLink.findOne({
      token: req.params.token,
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    });
    if (!link) return res.status(404).json({ message: 'Link expired or not found' });

    link.accessCount += 1;
    link.lastAccessedAt = new Date();
    await link.save();

    if (!link.techPackVersion) {
      return res.status(410).json({ message: 'Shared tech pack is no longer available' });
    }

    const version = await TechPackVersion.findById(link.techPackVersion);
    if (!version) return res.status(404).json({ message: 'Tech pack version missing' });

    const style = await Style.findById(link.style).select('styleNo');
    const filename = style
      ? `${style.styleNo}-techpack-v${version.version}.pdf`
      : `techpack-v${version.version}.pdf`;

    if (version.pdf?.storageKey) {
      const stream = await getTechPackPdfStream(version.pdf.storageKey);
      if (stream) {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
        stream.on('error', (err) => {
          console.error('[Share] stored PDF stream error:', err.message);
          if (!res.headersSent) res.status(500).end();
        });
        stream.pipe(res);
        return;
      }
    }

    const buffer = await renderTechPackPDFToBuffer(version.snapshot, {
      round: version.round,
      includeComments: true,
      versionLabel: `v${version.version}${version.label ? ` · ${version.label}` : ''}`,
      watermark: version.status === 'revoked' ? 'REVOKED' : null,
    });
    if (!version.pdf?.storageKey) {
      try {
        const stored = await putTechPackPdf(version.style, version.version, buffer);
        if (stored) {
          version.pdf = {
            storageKey: stored.storageKey,
            sizeBytes: stored.sizeBytes,
            sha256: stored.sha256,
          };
          await version.save();
        }
      } catch (err) {
        console.error('[Share] opportunistic cache write failed:', err.message);
      }
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.end(buffer);
  } catch (error) {
    console.error('Shared tech pack error:', error);
    if (!res.headersSent) {
      res.status(500).json({ message: 'Failed to generate tech pack' });
    }
  }
};
