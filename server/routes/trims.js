const router = require('express').Router();
const { getTrims, getTrim, createTrim, updateTrim, deleteTrim, uploadSwatchImage, uploadReferenceImage, getTrimUsage } = require('../controllers/trimController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const upload = require('../middleware/upload');

router.use(protect);

router.route('/').get(getTrims).post(roleCheck('admin', 'designer'), createTrim);
router.route('/:id').get(getTrim).put(roleCheck('admin', 'designer'), updateTrim).delete(roleCheck('admin'), deleteTrim);
router.get('/:id/usage', getTrimUsage);
router.post('/:id/colorways/:colorwayId/swatch', roleCheck('admin', 'designer'), upload.single('swatch'), uploadSwatchImage);
router.post('/:id/reference-image', roleCheck('admin', 'designer'), upload.single('referenceImage'), uploadReferenceImage);

module.exports = router;
