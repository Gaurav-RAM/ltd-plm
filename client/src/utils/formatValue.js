import dayjs from 'dayjs';

const STATUS_MAP = {
  draft: 'Draft',
  design_review: 'Design Review',
  production_review: 'Production Review',
  final_approval: 'Final Approval',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  pending: 'Pending',
  submitted: 'Submitted',
  in_review: 'In Review',
  requested: 'Requested',
  active: 'Active',
  inactive: 'Inactive',
  archived: 'Archived',
  planning: 'Planning',
  probation: 'Probation',
  'under-evaluation': 'Under Evaluation',
  selected: 'Selected',
  pass: 'Pass',
  fail: 'Fail',
  conditional: 'Conditional',
};

const SAMPLE_TYPE_MAP = {
  fit: 'Fit Sample',
  size_set: 'Size Set',
  pp: 'Pre-Production',
  top_of_production: 'Top of Production',
  shipment: 'Shipment',
};

const SEASON_TYPE_MAP = {
  SS: 'Spring/Summer',
  AW: 'Autumn/Winter',
  Resort: 'Resort',
  'Pre-Fall': 'Pre-Fall',
  Cruise: 'Cruise',
};

const CURRENCY_FIELDS = new Set([
  'sellPrice', 'retailPrice', 'altRetailPrice', 'price',
  'laborCost', 'freightCost', 'totalFOB', 'totalLanded',
  'unitCost',
]);

const PERCENT_FIELDS = new Set([
  'overheadPercent', 'dutyPercent', 'stretchPercent', 'margin',
]);

const DATE_FIELDS = new Set([
  'startDate', 'endDate', 'requestedDate', 'receivedDate',
  'reviewedDate', 'submittedDate', 'testedDate',
]);

const RATING_FIELDS = new Set(['rating', 'qualityRating']);

const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

function isObjectId(val) {
  return typeof val === 'string' && OBJECT_ID_RE.test(val);
}

function extractDisplayName(val) {
  if (val == null) return null;
  if (typeof val === 'object' && !Array.isArray(val)) {
    return val.name || val.companyName || val.code || val.label || null;
  }
  return null;
}

function formatAddress(value) {
  if (value.street || value.city || value.state || value.country || value.zip) {
    return [value.street, value.city, value.state, value.zip, value.country].filter(Boolean).join(', ');
  }
  return null;
}

function formatDimensions(value) {
  if (value.width !== undefined || value.height !== undefined || value.length !== undefined) {
    const parts = [];
    if (value.width != null) parts.push(`W: ${value.width}`);
    if (value.height != null) parts.push(`H: ${value.height}`);
    if (value.length != null) parts.push(`L: ${value.length}`);
    if (value.unit) parts.push(value.unit);
    return parts.join(' × ') || null;
  }
  return null;
}

function formatNestedObject(value) {
  const display = extractDisplayName(value);
  if (display) return display;

  const address = formatAddress(value);
  if (address) return address;

  const dims = formatDimensions(value);
  if (dims) return dims;

  const entries = Object.entries(value).filter(([k, v]) => v != null && k !== '_id' && k !== '__v');
  if (entries.length === 0) return '(empty)';
  if (entries.length <= 4) {
    return entries.map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(', ');
  }
  const shown = entries.slice(0, 3).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`);
  return `${shown.join(', ')} (+${entries.length - 3} more)`;
}

export function formatValue(field, value) {
  if (value === null || value === undefined || value === '') {
    return '(empty)';
  }

  if (field === 'status' || field === 'currentStage') {
    return STATUS_MAP[value] || value;
  }

  if (field === 'sampleType') {
    return SAMPLE_TYPE_MAP[value] || value;
  }

  if (field === 'seasonType') {
    return SEASON_TYPE_MAP[value] || value;
  }

  if (field === 'labDipStatus') {
    return STATUS_MAP[value] || value;
  }

  if (CURRENCY_FIELDS.has(field)) {
    const num = Number(value);
    return isNaN(num) ? String(value) : `$${num.toFixed(2)}`;
  }

  if (PERCENT_FIELDS.has(field)) {
    const num = Number(value);
    return isNaN(num) ? String(value) : `${num}%`;
  }

  if (DATE_FIELDS.has(field)) {
    const d = dayjs(value);
    return d.isValid() ? d.format('DD MMM YYYY') : String(value);
  }

  if (RATING_FIELDS.has(field)) {
    const num = Number(value);
    if (!isNaN(num)) {
      return num === 1 ? '1 star' : `${num} stars`;
    }
    return String(value);
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  if (field === 'submittedByVendor') {
    return value ? 'Yes' : 'No';
  }

  if (isObjectId(value)) {
    return '(linked record)';
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return '(empty)';
    const names = value.map(item => {
      if (typeof item === 'string') return isObjectId(item) ? '(record)' : item;
      const display = extractDisplayName(item);
      if (display) return display;
      if (typeof item === 'object') return formatNestedObject(item);
      return String(item);
    });
    if (names.length <= 5) return names.join(', ');
    return `${names.slice(0, 5).join(', ')} (+${names.length - 5} more)`;
  }

  if (typeof value === 'object') {
    return formatNestedObject(value);
  }

  if (typeof value === 'number') {
    return String(value);
  }

  return String(value);
}
