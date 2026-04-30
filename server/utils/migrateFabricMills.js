/**
 * One-time migration script to:
 * 1. Create Mill documents from unique `supplier` strings on existing fabrics
 * 2. Set `primaryMill` on each fabric to the corresponding Mill ObjectId
 * 3. Copy `width` value into `cuttableWidth` where cuttableWidth is empty
 *
 * Safe to run multiple times (idempotent).
 * Usage: node server/utils/migrateFabricMills.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Fabric = require('../models/Fabric');
const Mill = require('../models/Mill');

async function migrate() {
  await connectDB();
  console.log('\n🔄 Starting fabric-mill migration...\n');

  const fabrics = await Fabric.find({});
  console.log(`  Found ${fabrics.length} fabrics to process`);

  const supplierNames = [...new Set(
    fabrics.map(f => f.supplier).filter(Boolean).map(s => s.trim())
  )];
  console.log(`  Unique supplier names: ${supplierNames.length}`);

  const millMap = new Map();
  let millsCreated = 0;

  for (const name of supplierNames) {
    let mill = await Mill.findOne({
      $or: [
        { companyName: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
        { millCode: name },
      ],
    });

    if (!mill) {
      const code = 'MILL-MIG-' + String(millsCreated + 1).padStart(3, '0');
      mill = await Mill.create({
        millCode: code,
        companyName: name,
        status: 'active',
      });
      console.log(`  ✓ Created mill: ${code} — ${name}`);
      millsCreated++;
    } else {
      console.log(`  → Existing mill matched: ${mill.millCode} — ${mill.companyName}`);
    }

    millMap.set(name, mill._id);
  }

  let fabricsUpdated = 0;
  for (const fabric of fabrics) {
    let changed = false;

    if (fabric.supplier && !fabric.primaryMill) {
      const millId = millMap.get(fabric.supplier.trim());
      if (millId) {
        fabric.primaryMill = millId;
        changed = true;
      }
    }

    if (fabric.width && !fabric.cuttableWidth) {
      fabric.cuttableWidth = fabric.width;
      changed = true;
    }

    if (changed) {
      await fabric.save();
      fabricsUpdated++;
    }
  }

  console.log(`\n  Mills created: ${millsCreated}`);
  console.log(`  Fabrics updated: ${fabricsUpdated}`);
  console.log('\n✅ Migration complete.\n');

  process.exit(0);
}

migrate().catch(err => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
