const router = require('express').Router();
const { createShareLink, listShareLinks, revokeShareLink, accessSharedTechPack } = require('../controllers/shareController');
const { protect } = require('../middleware/auth');
const { features } = require('../config/features');

// Phase 4 feature. When off, the entire /api/share surface 404s so the
// public token endpoint (the only unauthenticated route in the app) can
// never be reached in Phase 1 launches.
const gate = (req, res, next) => {
  if (!features.publicShare) return res.status(404).json({ message: 'Not found' });
  next();
};

router.use(gate);

router.post('/', protect, createShareLink);
router.get('/style/:styleId', protect, listShareLinks);
router.put('/:id/revoke', protect, revokeShareLink);
router.get('/:token/techpack', accessSharedTechPack);

module.exports = router;
