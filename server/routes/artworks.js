const router = require('express').Router();
const { getArtworks, getArtwork, createArtwork, updateArtwork, deleteArtwork, uploadFiles, deleteFile, getArtworkUsage } = require('../controllers/artworkController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const { requireFeature } = require('../config/features');
const { vendorScope } = require('../middleware/vendorScope');
const upload = require('../middleware/upload');

router.use(protect);
// Phase 1: artwork library is admin-only while waiting for Phase 2.
// `requireFeature('artworkLibrary')` lets admins through even when off.
router.use(requireFeature('artworkLibrary'));
router.use(vendorScope);

router.route('/').get(getArtworks).post(roleCheck('admin', 'designer', 'vendor'), createArtwork);
router.route('/:id').get(getArtwork).put(roleCheck('admin', 'designer'), updateArtwork).delete(roleCheck('admin'), deleteArtwork);
router.post('/:id/files', roleCheck('admin', 'designer', 'vendor'), upload.array('files', 10), uploadFiles);
router.delete('/:id/files/:fileId', roleCheck('admin', 'designer'), deleteFile);
router.get('/:id/usage', getArtworkUsage);

module.exports = router;
