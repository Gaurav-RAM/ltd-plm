const DEFAULT_PATTERNS = {
  styleNo: {
    pattern: '^[A-Z0-9]+-[A-Z0-9]+-[A-Z]+-\\d{3}$',
    description: 'Brand-SeasonCode-Category-Serial (e.g. L10AW26-TSHRT-001)',
    example: 'L10AW26-TSHRT-001',
  },
  fabricId: {
    pattern: '^FAB-[A-Z]{3}-\\d{3}$',
    description: 'FAB-Construction-Serial (e.g. FAB-KNT-001)',
    example: 'FAB-KNT-001',
  },
  trimId: {
    pattern: '^TRM-[A-Z]{3}-\\d{3}$',
    description: 'TRM-Type-Serial (e.g. TRM-ZIP-001)',
    example: 'TRM-ZIP-001',
  },
  artworkId: {
    pattern: '^ART-[A-Z]{3}-\\d{3}$',
    description: 'ART-Type-Serial (e.g. ART-LBL-001)',
    example: 'ART-LBL-001',
  },
  vendorCode: {
    pattern: '^VND-\\d{4}$',
    description: 'VND-Serial (e.g. VND-0001)',
    example: 'VND-0001',
  },
};

let cachedPatterns = null;

async function getPatterns() {
  if (cachedPatterns) return cachedPatterns;
  try {
    const NomenclatureConfig = require('../models/NomenclatureConfig');
    const config = await NomenclatureConfig.findOne();
    if (config?.patterns) {
      cachedPatterns = { ...DEFAULT_PATTERNS };
      for (const [key, val] of Object.entries(config.patterns)) {
        if (val?.pattern) cachedPatterns[key] = val;
      }
      return cachedPatterns;
    }
  } catch {
    // Model not yet registered or DB not connected
  }
  return DEFAULT_PATTERNS;
}

function clearCache() {
  cachedPatterns = null;
}

function validate(fieldName, value) {
  const config = DEFAULT_PATTERNS[fieldName];
  if (!config) return true;
  return new RegExp(config.pattern).test(value);
}

function getPattern(fieldName) {
  return DEFAULT_PATTERNS[fieldName] || null;
}

module.exports = { validate, getPattern, getPatterns, clearCache, DEFAULT_PATTERNS };
