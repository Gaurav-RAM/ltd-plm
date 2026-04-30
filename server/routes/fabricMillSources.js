const router = require('express').Router({ mergeParams: true });
const { getSources, createSource, updateSource, deleteSource } = require('../controllers/fabricMillSourceController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect);

router.route('/')
  .get(getSources)
  .post(roleCheck('admin', 'designer'), createSource);

router.route('/:sourceId')
  .put(roleCheck('admin', 'designer'), updateSource)
  .delete(roleCheck('admin'), deleteSource);

module.exports = router;
