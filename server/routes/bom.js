const router = require('express').Router();
const { getBOM, updateBOM } = require('../controllers/bomController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect);

router.route('/:styleId')
  .get(getBOM)
  .put(roleCheck('admin', 'designer'), updateBOM);

module.exports = router;
