const router = require('express').Router();
const { getSeasons, getSeason, createSeason, updateSeason, deleteSeason, getCostingRollup } = require('../controllers/seasonController');
const costingExport = require('../controllers/costingExportController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const { requireFeature } = require('../config/features');

router.use(protect);

router.route('/')
  .get(getSeasons)
  .post(roleCheck('admin', 'merchandiser'), createSeason);

// Season costing rollup depends on costing scenarios — gated by Phase 3
// feature flag so it disappears together with the rest of costing.
router.get('/:id/costing-rollup', requireFeature('seasonCostingRollup'), getCostingRollup);
router.get('/:id/costing-rollup/export.xlsx', requireFeature('seasonCostingRollup'), costingExport.exportSeasonRollupXlsx);
router.get('/:id/costing-rollup/export.pdf', requireFeature('seasonCostingRollup'), costingExport.exportSeasonRollupPdf);

router.route('/:id')
  .get(getSeason)
  .put(roleCheck('admin', 'merchandiser'), updateSeason)
  .delete(roleCheck('admin'), deleteSeason);

module.exports = router;
