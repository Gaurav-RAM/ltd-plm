const router = require('express').Router();
const { list, markRead, markAllRead } = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', list);
router.post('/:id/read', markRead);
router.post('/read-all', markAllRead);

module.exports = router;
