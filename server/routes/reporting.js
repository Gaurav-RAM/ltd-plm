const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const { requireFeature } = require('../config/features');
const {
  approvalSLA,
  sampleRounds,
  costingVariance,
} = require('../controllers/reportingController');

router.use(protect);
router.use(requireFeature('reporting'));
// Reporting surfaces leak cross-style aggregates — vendors must not see them.
router.use(roleCheck('admin', 'designer', 'merchandiser', 'production'));

router.get('/approval-sla', approvalSLA);
router.get('/sample-rounds', sampleRounds);
router.get('/costing-variance', costingVariance);

module.exports = router;
