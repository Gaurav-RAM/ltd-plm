const router = require('express').Router();
const { getSamples, getSample, createSample, updateSample, deleteSample, uploadSampleImages } = require('../controllers/sampleController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const { requireFeature } = require('../config/features');
const { vendorScope } = require('../middleware/vendorScope');
const upload = require('../middleware/upload');

router.use(protect);
router.use(requireFeature('sampling'));
router.use(vendorScope);

router.route('/').get(getSamples).post(roleCheck('admin', 'designer', 'production', 'vendor'), createSample);
router.route('/:id').get(getSample).put(roleCheck('admin', 'designer', 'production'), updateSample).delete(roleCheck('admin'), deleteSample);
router.post('/:id/images', roleCheck('admin', 'designer', 'production', 'vendor'), upload.array('images', 10), uploadSampleImages);

module.exports = router;
