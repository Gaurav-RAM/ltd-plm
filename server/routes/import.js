const router = require('express').Router();
const multer = require('multer');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const { requireFeature } = require('../config/features');
const {
  importStyles, importFabrics, importTrims,
  importArtworks, importSeasons, importColors, importVendors,
  importStyleImages, downloadTemplate,
} = require('../controllers/importController');

const memUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 250 * 1024 * 1024 } });

const importFields = memUpload.fields([
  { name: 'file', maxCount: 1 },
  { name: 'images', maxCount: 1 },
]);

router.use(protect);
// Phase 1: bulk import is admin-only. requireFeature admits admin regardless.
router.use(requireFeature('bulkImportPublic'));
router.use(roleCheck('admin', 'designer', 'merchandiser'));

router.get('/template/:type', downloadTemplate);
router.post('/styles', importFields, importStyles);
router.post('/fabrics', importFields, importFabrics);
router.post('/trims', importFields, importTrims);
router.post('/artworks', importFields, importArtworks);
router.post('/seasons', importFields, importSeasons);
router.post('/colors', importFields, importColors);
router.post('/vendors', importFields, importVendors);
router.post('/style-images', memUpload.fields([{ name: 'images', maxCount: 1 }]), importStyleImages);

module.exports = router;
