const Specification = require('../models/Specification');
const { deleteFileFromStorage } = require('../utils/s3Delete');

exports.getSpecification = async (req, res) => {
  try {
    let spec = await Specification.findOne({ styleId: req.params.styleId });
    if (!spec) {
      spec = await Specification.create({ styleId: req.params.styleId, measurements: [], sketches: [], createdBy: req.user._id });
    }
    res.json(spec);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateSpecification = async (req, res) => {
  try {
    const { measurements } = req.body;
    let spec = await Specification.findOne({ styleId: req.params.styleId });
    if (!spec) {
      spec = await Specification.create({ styleId: req.params.styleId, measurements, sketches: [], createdBy: req.user._id });
    } else {
      spec.measurements = measurements;
      await spec.save();
    }
    res.json(spec);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.uploadSketches = async (req, res) => {
  try {
    let spec = await Specification.findOne({ styleId: req.params.styleId });
    if (!spec) {
      spec = await Specification.create({ styleId: req.params.styleId, measurements: [], sketches: [], createdBy: req.user._id });
    }
    const newSketches = req.files.map(f => ({
      url: f.location || `/uploads/${f.filename}`,
      label: f.originalname,
    }));
    spec.sketches.push(...newSketches);
    await spec.save();
    res.json(spec);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteSketch = async (req, res) => {
  try {
    const spec = await Specification.findOne({ styleId: req.params.styleId });
    if (!spec) return res.status(404).json({ message: 'Specification not found' });
    const sketch = spec.sketches.find(s => s._id.toString() === req.params.sketchId);
    if (sketch) await deleteFileFromStorage(sketch.url);
    spec.sketches = spec.sketches.filter(s => s._id.toString() !== req.params.sketchId);
    await spec.save();
    res.json(spec);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
