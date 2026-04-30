const TechPackVersion = require('../models/TechPackVersion');
const Style = require('../models/Style');
const { buildSnapshot } = require('../utils/techPackSnapshot');
const {
  streamTechPackPDF,
  renderTechPackPDFToBuffer,
} = require('../utils/techPackPdfRenderer');
const {
  getTechPackPdfStream,
  putTechPackPdf,
} = require('../utils/techPackStorage');

function filenameFor(style, { version, draft, round }) {
  const base = style?.styleNo || 'techpack';
  if (draft) return `${base}-techpack-draft.pdf`;
  if (version != null) {
    return round
      ? `${base}-techpack-v${version}-round${round}.pdf`
      : `${base}-techpack-v${version}.pdf`;
  }
  return round
    ? `${base}-techpack-round${round}.pdf`
    : `${base}-techpack.pdf`;
}

exports.generateTechPack = async (req, res) => {
  try {
    const styleId = req.params.id;
    const queryVersion = req.query.version ? parseInt(req.query.version, 10) : null;
    const draft = req.query.draft === 'true';
    const round = req.query.round ? parseInt(req.query.round, 10) : null;
    const includeComments = req.query.includeComments === 'true';

    const style = await Style.findById(styleId).select('styleNo');
    if (!style) return res.status(404).json({ message: 'Style not found' });

    let targetVersion = null;
    if (queryVersion != null) {
      targetVersion = await TechPackVersion.findOne({ style: styleId, version: queryVersion });
      if (!targetVersion) return res.status(404).json({ message: 'Tech pack version not found' });
    } else if (!draft) {
      targetVersion = await TechPackVersion.findOne({ style: styleId, status: 'active' })
        .sort({ version: -1 });
    }

    if (targetVersion) {
      const filename = filenameFor(style, { version: targetVersion.version, round: targetVersion.round });

      if (targetVersion.pdf?.storageKey) {
        try {
          const stream = await getTechPackPdfStream(targetVersion.pdf.storageKey);
          if (stream) {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            stream.on('error', (err) => {
              console.error('[TechPack] stored PDF stream error:', err.message);
              if (!res.headersSent) res.status(500).end();
            });
            stream.pipe(res);
            return;
          }
        } catch (err) {
          console.error('[TechPack] failed to stream stored PDF, falling back to render:', err.message);
        }
      }

      const snapshot = targetVersion.snapshot;
      const opts = {
        round: targetVersion.round,
        includeComments: true,
        versionLabel: `v${targetVersion.version}${targetVersion.label ? ` · ${targetVersion.label}` : ''}`,
        watermark: targetVersion.status === 'revoked' ? 'REVOKED' : null,
        filename,
      };

      const buffer = await renderTechPackPDFToBuffer(snapshot, opts);
      if (!targetVersion.pdf?.storageKey) {
        try {
          const stored = await putTechPackPdf(styleId, targetVersion.version, buffer);
          if (stored) {
            targetVersion.pdf = {
              storageKey: stored.storageKey,
              sizeBytes: stored.sizeBytes,
              sha256: stored.sha256,
            };
            await targetVersion.save();
          }
        } catch (err) {
          console.error('[TechPack] opportunistic cache write failed:', err.message);
        }
      }
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.end(buffer);
      return;
    }

    const { snapshot } = await buildSnapshot(styleId, { round, includeComments });
    await streamTechPackPDF(res, snapshot, {
      round,
      includeComments,
      watermark: 'DRAFT',
      filename: filenameFor(style, { draft: true, round }),
    });
  } catch (error) {
    console.error('Tech pack generation error:', error);
    if (!res.headersSent) {
      res.status(500).json({ message: error.message || 'Failed to generate tech pack' });
    }
  }
};
