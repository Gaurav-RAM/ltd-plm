const { renderTechPackPDFToBuffer } = require('./techPackPdfRenderer');
const { putTechPackPdf } = require('./techPackStorage');
const { copyReferencedAssets } = require('./techPackAssetCopier');

async function renderPdfAndStore(versionDoc) {
  if (process.env.SKIP_TECHPACK_RENDER_ON_PUBLISH === 'true') return null;
  if (!versionDoc?.snapshot) return null;

  try {
    await copyReferencedAssets(versionDoc.snapshot, versionDoc.style, versionDoc.version);
    versionDoc.markModified('snapshot');
    await versionDoc.save();
  } catch (err) {
    console.error('[TechPackVersion] asset copy failed (continuing):', err.message);
  }

  const snapshot = versionDoc.snapshot;
  const label = versionDoc.label
    ? `v${versionDoc.version} · ${versionDoc.label}`
    : `v${versionDoc.version}`;

  const buffer = await renderTechPackPDFToBuffer(snapshot, {
    round: versionDoc.round,
    includeComments: true,
    versionLabel: label,
    filename: `v${versionDoc.version}.pdf`,
  });

  const stored = await putTechPackPdf(versionDoc.style, versionDoc.version, buffer);
  if (!stored) return null;

  versionDoc.pdf = {
    storageKey: stored.storageKey,
    sizeBytes: stored.sizeBytes,
    sha256: stored.sha256,
  };
  await versionDoc.save();
  return versionDoc.pdf;
}

module.exports = { renderPdfAndStore };
