const router = require('express').Router();
const {
  getStyles, getStyle, createStyle, updateStyle, deleteStyle,
  uploadImages, deleteImage, getFilterOptions,
} = require('../controllers/styleController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const { vendorScope } = require('../middleware/vendorScope');
const upload = require('../middleware/upload');

router.use(protect);
router.use(vendorScope);

router.get('/filters', getFilterOptions);
router.route('/')
  .get(getStyles)
  .post(roleCheck('admin', 'designer'), createStyle);
router.route('/:id')
  .get(getStyle)
  .put(roleCheck('admin', 'designer', 'merchandiser'), updateStyle)
  .delete(roleCheck('admin'), deleteStyle);
router.post('/:id/images', roleCheck('admin', 'designer'), upload.array('images', 10), uploadImages);
router.delete('/:id/images/:imageId', roleCheck('admin', 'designer'), deleteImage);

module.exports = router;
