const router = require('express').Router();
const { getAllocations, createAllocation, updateAllocation, deleteAllocation } = require('../controllers/vendorAllocationController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const { requireFeature } = require('../config/features');
const { vendorScope } = require('../middleware/vendorScope');

router.use(protect);
router.use(requireFeature('vendorAllocations'));
router.use(vendorScope);

router.route('/').get(getAllocations).post(roleCheck('admin', 'merchandiser'), createAllocation);
router.route('/:id').put(roleCheck('admin', 'merchandiser'), updateAllocation).delete(roleCheck('admin'), deleteAllocation);

module.exports = router;
