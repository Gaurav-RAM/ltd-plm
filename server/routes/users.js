const router = require('express').Router();
const { getUsers, createUser, updateUser, deleteUser, mentionSearch } = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

// Mention autocomplete is available to any authenticated user.
router.get('/mention-search', protect, mentionSearch);

router.use(protect, roleCheck('admin'));

router.route('/').get(getUsers).post(createUser);
router.route('/:id').put(updateUser).delete(deleteUser);

module.exports = router;
