const router = require('express').Router();
const { getScenarios, getScenario, getBreakdown, createScenario, updateScenario, generateFromBOM, compareScenarios } = require('../controllers/costingController');
const costingExport = require('../controllers/costingExportController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const { requireFeature } = require('../config/features');
const { vendorScope } = require('../middleware/vendorScope');

router.use(protect);
router.use(requireFeature('costing'));
router.use(vendorScope);

router.get('/:styleId', getScenarios);
router.get('/:styleId/compare', compareScenarios);
router.get('/:styleId/compare/export.xlsx', costingExport.exportCompareXlsx);
router.post('/:styleId/generate', roleCheck('admin', 'merchandiser'), generateFromBOM);
router.post('/', roleCheck('admin', 'merchandiser', 'vendor'), createScenario);
router.route('/scenario/:id').get(getScenario).put(roleCheck('admin', 'merchandiser', 'vendor'), updateScenario);
router.get('/scenario/:id/breakdown', getBreakdown);
router.get('/scenario/:id/export.xlsx', costingExport.exportScenarioXlsx);
router.get('/scenario/:id/export.pdf', costingExport.exportScenarioPdf);

module.exports = router;
