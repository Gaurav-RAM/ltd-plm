const router = require('express').Router();
const { getHistory } = require('../controllers/auditController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/:entityType/:entityId', getHistory);

module.exports = router;
