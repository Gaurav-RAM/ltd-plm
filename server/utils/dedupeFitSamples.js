/**
 * One-time migration to enforce a single Fit sample per style.
 *
 * For each style with more than one `sampleType: 'fit'` sample, keep the most
 * recently updated one and mark the rest as `archived: true`. The kept fit
 * sample is also normalized to `round = 1` so the new partial-unique index
 * `{ style, sampleType: 'fit' }` can be created without conflict.
 *
 * Idempotent. Safe to re-run.
 *
 * Usage: node server/utils/dedupeFitSamples.js [--apply]
 *   Without --apply this performs a dry-run and only logs what would change.
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Sample = require('../models/Sample');

async function run() {
  const apply = process.argv.includes('--apply');
  await connectDB();
  console.log(`\nFit sample dedupe (${apply ? 'APPLY' : 'dry-run'})\n`);

  const groups = await Sample.aggregate([
    { $match: { sampleType: 'fit' } },
    { $group: { _id: '$style', count: { $sum: 1 }, ids: { $push: '$_id' } } },
    { $match: { count: { $gt: 1 } } },
  ]);

  console.log(`  Styles with multiple fit samples: ${groups.length}`);

  let archivedCount = 0;
  let normalizedCount = 0;

  for (const group of groups) {
    const samples = await Sample.find({ _id: { $in: group.ids } }).sort('-updatedAt');
    const [keeper, ...rest] = samples;
    console.log(`  Style ${group._id}: keeping ${keeper._id}, archiving ${rest.length} other(s)`);
    if (apply) {
      if (keeper.round !== 1) {
        keeper.round = 1;
        await keeper.save();
        normalizedCount += 1;
      }
      for (const s of rest) {
        s.set('archived', true, { strict: false });
        await s.save({ validateBeforeSave: false });
        archivedCount += 1;
      }
    }
  }

  if (apply) {
    const remaining = await Sample.find({ sampleType: 'fit', round: { $ne: 1 } });
    for (const s of remaining) {
      s.round = 1;
      await s.save();
      normalizedCount += 1;
    }
  }

  console.log(`\n  Done. archived=${archivedCount}, normalized=${normalizedCount}`);
  if (!apply) console.log('  Re-run with --apply to persist changes.');
  await mongoose.disconnect();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
