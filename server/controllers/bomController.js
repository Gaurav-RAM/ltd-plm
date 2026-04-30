const BOM = require('../models/BOM');

exports.getBOM = async (req, res) => {
  try {
    let bom = await BOM.findOne({ styleId: req.params.styleId });
    if (!bom) {
      bom = await BOM.create({ styleId: req.params.styleId, sections: [], makeNotes: [], createdBy: req.user._id });
    }
    res.json(bom);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateBOM = async (req, res) => {
  try {
    const { sections, makeNotes } = req.body;
    let bom = await BOM.findOne({ styleId: req.params.styleId });
    if (!bom) {
      bom = await BOM.create({ styleId: req.params.styleId, sections, makeNotes, createdBy: req.user._id });
    } else {
      bom.sections = sections;
      bom.makeNotes = makeNotes;
      await bom.save();
    }
    res.json(bom);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
