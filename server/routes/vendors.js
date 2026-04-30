const router = require('express').Router();
const { getVendors, getVendor, createVendor, updateVendor, deleteVendor } = require('../controllers/vendorController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const { requireFeature } = require('../config/features');

router.use(protect);
router.use(requireFeature('vendors'));

router.route('/').get(getVendors).post(roleCheck('admin', 'merchandiser'), createVendor);
router.route('/:id').get(getVendor).put(roleCheck('admin', 'merchandiser'), updateVendor).delete(roleCheck('admin'), deleteVendor);

module.exports = router;
