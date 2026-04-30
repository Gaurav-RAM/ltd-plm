export const STAGE_CAN_APPROVE = {
  design_review: ['admin', 'designer'],
  production_review: ['admin', 'production'],
  final_approval: ['admin', 'merchandiser'],
  sample_review: ['admin', 'designer', 'production'],
  cost_review: ['admin', 'merchandiser'],
};

export function canApproveStage(stage, role) {
  const allowed = STAGE_CAN_APPROVE[stage];
  return Array.isArray(allowed) && allowed.includes(role);
}

export function canApproveAny(approvals, role) {
  if (!Array.isArray(approvals)) return false;
  return approvals.some(a => canApproveStage(a.currentStage, role));
}
