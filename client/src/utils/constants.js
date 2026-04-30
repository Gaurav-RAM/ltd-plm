export const ROLES = [
  { value: 'admin', label: 'Admin' },
  { value: 'designer', label: 'Designer' },
  { value: 'merchandiser', label: 'Merchandiser' },
  { value: 'production', label: 'Production' },
  { value: 'viewer', label: 'Viewer' },
  { value: 'vendor', label: 'Vendor' },
];

export const STATUS_COLORS = {
  draft: 'default',
  design_review: 'processing',
  production_review: 'warning',
  final_approval: 'orange',
  approved: 'success',
  rejected: 'error',
  cancelled: 'default',
};

export const STATUS_LABELS = {
  draft: 'Draft',
  design_review: 'Design Review',
  production_review: 'Production Review',
  final_approval: 'Final Approval',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export const BOM_SECTIONS = ['Fabric', 'Trim', 'Branding', 'Labels', 'Packaging', 'Make'];
