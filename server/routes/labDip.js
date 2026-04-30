const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { requireFeature } = require('../config/features');
const { vendorScope } = require('../middleware/vendorScope');
const { getLabDipQueue } = require('../controllers/labDipController');

router.use(protect);
router.use(requireFeature('labDipQueue'));
router.use(vendorScope);

router.get('/queue', getLabDipQueue);

module.exports = router;
