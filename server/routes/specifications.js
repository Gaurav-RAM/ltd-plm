const router = require('express').Router();
const { getSpecification, updateSpecification, uploadSketches, deleteSketch } = require('../controllers/specController');
const { protect } = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');
const upload = require('../middleware/upload');

router.use(protect);

router.route('/:styleId')
  .get(getSpecification)
  .put(roleCheck('admin', 'designer'), updateSpecification);
router.post('/:styleId/sketches', roleCheck('admin', 'designer'), upload.array('sketches', 10), uploadSketches);
router.delete('/:styleId/sketches/:sketchId', roleCheck('admin', 'designer'), deleteSketch);

module.exports = router;
