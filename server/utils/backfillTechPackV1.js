/**
 * Backfill TechPackVersion v1 for every existing Style that has a BOM or Spec
 * and re-point every active, non-expired ShareLink at the newly created version.
 *
 * Run once (idempotent — skips styles that already have a v1):
 *
 *   node server/utils/backfillTechPackV1.js
 *
 * Optional env:
 *   - BACKFILL_USER_ID  ObjectId of a user to record as publishedBy (defaults to the first admin user)
 *   - BACKFILL_LIMIT    Max number of styles to process (useful when testing)
 *   - BACKFILL_RENDER   Set to 'true' to also render + upload a PDF to S3/local storage
 */

require('dotenv').config();
const mongoose = require('mongoose');

async function main() {
  const Style = require('../models/Style');
  const BOM = require('../models/BOM');
  const Specification = require('../models/Specification');
  const User = require('../models/User');
  const ShareLink = require('../models/ShareLink');
  const TechPackVersion = require('../models/TechPackVersion');
  const { publishVersion } = require('../controllers/techpackVersionController');

  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGO_URI not set');
  await mongoose.connect(uri);

  const userId = process.env.BACKFILL_USER_ID
    || (await User.findOne({ role: 'admin' }).select('_id'))?._id;
  if (!userId) throw new Error('No admin user found and BACKFILL_USER_ID not set');

  const limit = process.env.BACKFILL_LIMIT ? parseInt(process.env.BACKFILL_LIMIT, 10) : 0;
  const doRender = process.env.BACKFILL_RENDER === 'true';

  const candidateStyles = await Style.find().select('_id styleNo').lean();
  const stats = { total: candidateStyles.length, skipped: 0, created: 0, failed: 0, sharelinksUpdated: 0 };

  let processed = 0;
  for (const style of candidateStyles) {
    if (limit && processed >= limit) break;
    processed += 1;

    const existing = await TechPackVersion.findOne({ style: style._id }).select('_id version').lean();
    if (existing) {
      stats.skipped += 1;
      continue;
    }

    const hasBom = await BOM.exists({ styleId: style._id });
    const hasSpec = await Specification.exists({ styleId: style._id });
    if (!hasBom && !hasSpec) {
      stats.skipped += 1;
      continue;
    }

    try {
      if (!doRender) {
        process.env.SKIP_TECHPACK_RENDER_ON_PUBLISH = 'true';
      }
      const version = await publishVersion({
        styleId: style._id,
        userId,
        reason: 'manual',
        label: 'Backfilled v1',
        notes: 'Backfilled by server/utils/backfillTechPackV1.js',
        force: true,
      });
      stats.created += 1;

      const sharelinksRes = await ShareLink.updateMany(
        {
          style: style._id,
          techPackVersion: null,
          isRevoked: false,
          expiresAt: { $gt: new Date() },
        },
        { $set: { techPackVersion: version._id } }
      );
      stats.sharelinksUpdated += sharelinksRes.modifiedCount || 0;

      console.log(`[backfill] ${style.styleNo} → v${version.version}`);
    } catch (err) {
      stats.failed += 1;
      console.error(`[backfill] ${style.styleNo} FAILED: ${err.message}`);
    }
  }

  console.log('\n[backfill] DONE');
  console.log(stats);
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch(err => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { main };
