// Single source of truth for which product modules are live for this deploy.
// Defaults match Phase 1 of the phased rollout plan (see
// .cursor/plans/ltd-plm_phased_rollout_b2f9a37f.plan.md):
//   - Phase 1 ON : styles, BOM, spec, style approval, tech pack PDF, notifications, audit
//   - Phase 1 OFF: sampling, comments, artwork (non-admin), costing, vendors,
//                  vendor allocations, season costing rollup, public share,
//                  vendor portal, bulk import (non-admin)
//
// Each flag can be flipped per-environment with a FEATURE_<NAME>=true|false
// env var. Admins bypass the ADMIN_BYPASS flags even when off, so a Phase 1
// launch can still back-fill artwork/bulk-import data safely.

const flag = (name, defaultOn) => {
  const raw = process.env[name];
  if (raw == null || raw === '') return defaultOn;
  return raw === 'true' || raw === '1';
};

const features = {
  vendorPortal:        flag('FEATURE_VENDOR_PORTAL', false),         // Phase 3
  sampling:            flag('FEATURE_SAMPLING', false),              // Phase 2
  comments:            flag('FEATURE_COMMENTS', false),              // Phase 2
  artworkLibrary:      flag('FEATURE_ARTWORK_LIBRARY', false),       // Phase 2
  costing:             flag('FEATURE_COSTING', false),               // Phase 3
  seasonCostingRollup: flag('FEATURE_SEASON_COSTING', false),        // Phase 3
  vendors:             flag('FEATURE_VENDORS', false),               // Phase 3
  vendorAllocations:   flag('FEATURE_VENDOR_ALLOCATIONS', false),    // Phase 3
  publicShare:         flag('FEATURE_PUBLIC_SHARE', false),          // Phase 4
  bulkImportPublic:    flag('FEATURE_BULK_IMPORT_PUBLIC', false),    // Phase 2 (admin always)
  labDipQueue:         flag('FEATURE_LAB_DIP_QUEUE', false),         // Phase 4
  reporting:           flag('FEATURE_REPORTING', false),             // Phase 4
};

// Flags where admin should always have access even when the flag is off.
// This keeps back-fill / migration paths open during soft-launch phases.
const ADMIN_BYPASS = new Set(['artworkLibrary', 'bulkImportPublic']);

const requireFeature = (key) => (req, res, next) => {
  if (features[key]) return next();
  if (ADMIN_BYPASS.has(key) && req.user?.role === 'admin') return next();
  return res.status(404).json({ message: 'Not found' });
};

module.exports = { features, requireFeature };
