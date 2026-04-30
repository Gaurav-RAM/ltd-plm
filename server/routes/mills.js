const router = require('express').Router();
const { getMills, getMill, createMill, updateMill, deleteMill } = require('../controllers/millController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect);

router.route('/')
  .get(getMills)
  .post(roleCheck('admin', 'designer'), createMill);

router.route('/:id')
  .get(getMill)
  .put(roleCheck('admin', 'designer'), updateMill)
  .delete(roleCheck('admin'), deleteMill);

module.exports = router;
