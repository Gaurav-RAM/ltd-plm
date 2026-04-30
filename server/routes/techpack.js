const router = require('express').Router();
const { generateTechPack } = require('../controllers/techpackController');
const { generateSummarySheet } = require('../controllers/summarySheetController');
const { generateSpecSheet } = require('../controllers/specSheetController');
const {
  publish: publishTechPackVersion,
  list: listTechPackVersions,
  getOne: getTechPackVersion,
  revoke: revokeTechPackVersion,
} = require('../controllers/techpackVersionController');
const {
  diff: diffTechPackVersions,
} = require('../controllers/techpackDiffController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.get('/:id/techpack', protect, generateTechPack);
router.get('/:id/summary-sheet', protect, generateSummarySheet);
router.get('/:id/spec-sheet', protect, generateSpecSheet);

router.post(
  '/:id/techpack/publish',
  protect,
  roleCheck('admin', 'designer', 'merchandiser', 'production'),
  publishTechPackVersion
);
router.get('/:id/techpack/versions', protect, listTechPackVersions);
router.get('/:id/techpack/versions/:version', protect, getTechPackVersion);
router.put(
  '/:id/techpack/versions/:version/revoke',
  protect,
  roleCheck('admin'),
  revokeTechPackVersion
);

router.get('/:id/techpack/diff', protect, diffTechPackVersions);

module.exports = router;
