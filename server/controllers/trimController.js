const Trim = require('../models/Trim');
const BOM = require('../models/BOM');

exports.getTrims = async (req, res) => {
  try {
    const { search, type, status } = req.query;
    const query = {};
    if (search) {
      query.$or = [
        { trimId: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
      ];
    }
    if (type) query.type = type;
    if (status) query.status = status;
    const trims = await Trim.find(query).sort('-updatedAt');
    res.json(trims);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getTrim = async (req, res) => {
  try {
    const trim = await Trim.findById(req.params.id);
    if (!trim) return res.status(404).json({ message: 'Trim not found' });
    res.json(trim);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createTrim = async (req, res) => {
  try {
    const trim = await Trim.create(req.body);
    res.status(201).json(trim);
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: 'Trim ID already exists' });
    res.status(500).json({ message: error.message });
  }
};

exports.updateTrim = async (req, res) => {
  try {
    const trim = await Trim.findById(req.params.id);
    if (!trim) return res.status(404).json({ message: 'Trim not found' });
    Object.assign(trim, req.body);
    await trim.save();
    res.json(trim);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteTrim = async (req, res) => {
  try {
    const trim = await Trim.findById(req.params.id);
    if (!trim) return res.status(404).json({ message: 'Trim not found' });
    await trim.deleteOne();
    res.json({ message: 'Trim removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.uploadSwatchImage = async (req, res) => {
  try {
    const trim = await Trim.findById(req.params.id);
    if (!trim) return res.status(404).json({ message: 'Trim not found' });
    const colorway = trim.colorways.id(req.params.colorwayId);
    if (!colorway) return res.status(404).json({ message: 'Colorway not found' });
    colorway.swatchImage = req.file.location || `/uploads/${req.file.filename}`;
    await trim.save();
    res.json(trim);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.uploadReferenceImage = async (req, res) => {
  try {
    const trim = await Trim.findById(req.params.id);
    if (!trim) return res.status(404).json({ message: 'Trim not found' });
    trim.referenceImage = req.file.location || `/uploads/${req.file.filename}`;
    await trim.save();
    res.json(trim);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getTrimUsage = async (req, res) => {
  try {
    const boms = await BOM.find({ 'sections.items.trimRef': req.params.id }).populate('styleId', 'styleNo description status');
    const usage = [];
    for (const bom of boms) {
      for (const section of bom.sections) {
        for (const item of section.items) {
          if (item.trimRef?.toString() === req.params.id) {
            usage.push({
              styleId: bom.styleId?._id,
              styleNo: bom.styleId?.styleNo,
              styleDescription: bom.styleId?.description,
              styleStatus: bom.styleId?.status,
              section: section.sectionName,
              placement: item.placement,
              description: item.description,
            });
          }
        }
      }
    }
    res.json(usage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
