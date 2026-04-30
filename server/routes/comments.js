const router = require('express').Router();
const { getFitComments, createFitComment, resolveFitComment, getPPComments, createPPComment, resolvePPComment } = require('../controllers/commentController');
const { protect } = require('../middleware/auth');
const { requireFeature } = require('../config/features');

router.use(protect);
router.use(requireFeature('comments'));

router.get('/fit/:styleId', getFitComments);
router.post('/fit', createFitComment);
router.put('/fit/:id/resolve', resolveFitComment);

router.get('/pp/:styleId', getPPComments);
router.post('/pp', createPPComment);
router.put('/pp/:id/resolve', resolvePPComment);

module.exports = router;
