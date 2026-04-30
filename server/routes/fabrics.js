const router = require('express').Router();
const { getFabrics, getFabric, createFabric, updateFabric, deleteFabric, uploadSwatchImage, uploadReferenceImage, getFabricUsage } = require('../controllers/fabricController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const upload = require('../middleware/upload');

router.use(protect);

router.route('/')
  .get(getFabrics)
  .post(roleCheck('admin', 'designer'), createFabric);

router.route('/:id')
  .get(getFabric)
  .put(roleCheck('admin', 'designer'), updateFabric)
  .delete(roleCheck('admin'), deleteFabric);

router.get('/:id/usage', getFabricUsage);
router.post('/:id/colorways/:colorwayId/swatch', roleCheck('admin', 'designer'), upload.single('swatch'), uploadSwatchImage);
router.post('/:id/reference-image', roleCheck('admin', 'designer'), upload.single('referenceImage'), uploadReferenceImage);

router.use('/:fabricId/mill-sources', require('./fabricMillSources'));

module.exports = router;
