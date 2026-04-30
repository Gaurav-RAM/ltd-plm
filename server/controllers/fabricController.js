const Fabric = require('../models/Fabric');
const BOM = require('../models/BOM');
const Style = require('../models/Style');

exports.getFabrics = async (req, res) => {
  try {
    const { search, construction, status, minGSM, maxGSM, tag, mill } = req.query;
    const query = {};
    if (search) {
      query.$or = [
        { fabricId: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
        { fiberContent: { $regex: search, $options: 'i' } },
      ];
    }
    if (construction) query.construction = construction;
    if (status) query.status = status;
    if (minGSM || maxGSM) {
      query.weightGSM = {};
      if (minGSM) query.weightGSM.$gte = Number(minGSM);
      if (maxGSM) query.weightGSM.$lte = Number(maxGSM);
    }
    if (tag) query.tags = tag;
    if (mill) query.primaryMill = mill;
    const fabrics = await Fabric.find(query)
      .populate('primaryMill', 'millCode companyName')
      .sort('-updatedAt');
    res.json(fabrics);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getFabric = async (req, res) => {
  try {
    const fabric = await Fabric.findById(req.params.id)
      .populate('approvedBy', 'name email')
      .populate('primaryMill', 'millCode companyName');
    if (!fabric) return res.status(404).json({ message: 'Fabric not found' });
    res.json(fabric);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createFabric = async (req, res) => {
  try {
    const fabric = await Fabric.create(req.body);
    const populated = await fabric.populate('primaryMill', 'millCode companyName');
    res.status(201).json(populated);
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: 'Fabric ID already exists' });
    res.status(500).json({ message: error.message });
  }
};

exports.updateFabric = async (req, res) => {
  try {
    const fabric = await Fabric.findById(req.params.id);
    if (!fabric) return res.status(404).json({ message: 'Fabric not found' });
    Object.assign(fabric, req.body);
    await fabric.save();
    const populated = await fabric.populate('primaryMill', 'millCode companyName');
    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteFabric = async (req, res) => {
  try {
    const fabric = await Fabric.findById(req.params.id);
    if (!fabric) return res.status(404).json({ message: 'Fabric not found' });
    await fabric.deleteOne();
    res.json({ message: 'Fabric removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.uploadSwatchImage = async (req, res) => {
  try {
    const fabric = await Fabric.findById(req.params.id);
    if (!fabric) return res.status(404).json({ message: 'Fabric not found' });
    const colorway = fabric.colorways.id(req.params.colorwayId);
    if (!colorway) return res.status(404).json({ message: 'Colorway not found' });
    colorway.swatchImage = req.file.location || `/uploads/${req.file.filename}`;
    await fabric.save();
    res.json(fabric);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.uploadReferenceImage = async (req, res) => {
  try {
    const fabric = await Fabric.findById(req.params.id);
    if (!fabric) return res.status(404).json({ message: 'Fabric not found' });
    fabric.referenceImage = req.file.location || `/uploads/${req.file.filename}`;
    await fabric.save();
    res.json(fabric);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getFabricUsage = async (req, res) => {
  try {
    const boms = await BOM.find({ 'sections.items.fabricRef': req.params.id }).populate('styleId', 'styleNo description status');
    const usage = [];
    for (const bom of boms) {
      for (const section of bom.sections) {
        for (const item of section.items) {
          if (item.fabricRef?.toString() === req.params.id) {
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
