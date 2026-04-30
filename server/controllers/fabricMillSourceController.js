const FabricMillSource = require('../models/FabricMillSource');

exports.getSources = async (req, res) => {
  try {
    const sources = await FabricMillSource.find({ fabric: req.params.fabricId })
      .populate('mill', 'millCode companyName status')
      .sort('-updatedAt');
    res.json(sources);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createSource = async (req, res) => {
  try {
    const source = await FabricMillSource.create({
      ...req.body,
      fabric: req.params.fabricId,
    });
    const populated = await source.populate('mill', 'millCode companyName status');
    res.status(201).json(populated);
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: 'This mill is already linked to this fabric' });
    res.status(500).json({ message: error.message });
  }
};

exports.updateSource = async (req, res) => {
  try {
    const source = await FabricMillSource.findOne({
      _id: req.params.sourceId,
      fabric: req.params.fabricId,
    });
    if (!source) return res.status(404).json({ message: 'Source not found' });
    Object.assign(source, req.body);
    await source.save();
    const populated = await source.populate('mill', 'millCode companyName status');
    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteSource = async (req, res) => {
  try {
    const source = await FabricMillSource.findOne({
      _id: req.params.sourceId,
      fabric: req.params.fabricId,
    });
    if (!source) return res.status(404).json({ message: 'Source not found' });
    await source.deleteOne();
    res.json({ message: 'Source removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
