// Client mirror of server/config/features.js. At boot the app fetches
// /api/features and caches the result; until that returns, the defaults
// below are used (Phase 1 posture: everything post-MVP is OFF).
//
// Admin-bypass for artworkLibrary / bulkImportPublic is intentionally
// mirrored here so Phase 1 admins can see those menu items for back-fill
// work even when the flag is off.

const DEFAULTS = {
  vendorPortal: false,
  sampling: false,
  comments: false,
  artworkLibrary: false,
  costing: false,
  seasonCostingRollup: false,
  vendors: false,
  vendorAllocations: false,
  publicShare: false,
  bulkImportPublic: false,
  labDipQueue: false,
  reporting: false,
};

const ADMIN_BYPASS = new Set(['artworkLibrary', 'bulkImportPublic']);

let state = { ...DEFAULTS };

export const getFeatures = () => state;

export const hydrateFeatures = (fromServer) => {
  if (fromServer && typeof fromServer === 'object') {
    state = { ...DEFAULTS, ...fromServer };
  }
};

export const isFeatureOn = (key, user) => {
  if (state[key]) return true;
  if (ADMIN_BYPASS.has(key) && user?.role === 'admin') return true;
  return false;
};
