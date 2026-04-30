const router = require('express').Router();
const {
  submitForApproval, approveStage, rejectStage, getApproval, getPendingApprovals,
  bulkApprove, bulkReject,
} = require('../controllers/approvalController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect);

// F10 fix: submitting a draft into design_review is a state transition
// and must be gated. Before this, any authenticated user (including
// viewer) could flip a draft. Approve/reject are already role-checked
// inside the controller via WORKFLOW_CONFIG.stageRoles.
const canSubmit = roleCheck('admin', 'designer');

router.get('/pending', getPendingApprovals);
router.post('/bulk/approve', bulkApprove);
router.post('/bulk/reject', bulkReject);

router.get('/artwork/:artworkId', (req, res, next) => {
  req.params.styleId = req.params.artworkId;
  req.query.approvalType = 'artwork';
  next();
}, getApproval);
router.post('/artwork/:artworkId/submit', canSubmit, (req, res, next) => {
  req.params.styleId = req.params.artworkId;
  req.body.approvalType = 'artwork';
  next();
}, submitForApproval);
router.post('/artwork/:artworkId/approve', (req, res, next) => {
  req.params.styleId = req.params.artworkId;
  req.body.approvalType = 'artwork';
  next();
}, approveStage);
router.post('/artwork/:artworkId/reject', (req, res, next) => {
  req.params.styleId = req.params.artworkId;
  req.body.approvalType = 'artwork';
  next();
}, rejectStage);

router.get('/:styleId', getApproval);
router.post('/:styleId/submit', canSubmit, submitForApproval);
router.post('/:styleId/approve', approveStage);
router.post('/:styleId/reject', rejectStage);

module.exports = router;
