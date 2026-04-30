const router = require('express').Router();
const { getColors, getColor, createColor, updateColor, deleteColor } = require('../controllers/colorController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect);

router.route('/')
  .get(getColors)
  .post(roleCheck('admin', 'merchandiser'), createColor);

router.route('/:id')
  .get(getColor)
  .put(roleCheck('admin', 'merchandiser'), updateColor)
  .delete(roleCheck('admin'), deleteColor);

module.exports = router;
