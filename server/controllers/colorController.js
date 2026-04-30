const Color = require('../models/Color');

exports.getColors = async (req, res) => {
  try {
    const { status, category } = req.query;
    const query = {};
    if (status) query.status = status;
    if (category) query.category = category;
    const colors = await Color.find(query).sort('name');
    res.json(colors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getColor = async (req, res) => {
  try {
    const color = await Color.findById(req.params.id);
    if (!color) return res.status(404).json({ message: 'Color not found' });
    res.json(color);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createColor = async (req, res) => {
  try {
    const color = await Color.create(req.body);
    res.status(201).json(color);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Color code already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.updateColor = async (req, res) => {
  try {
    const color = await Color.findById(req.params.id);
    if (!color) return res.status(404).json({ message: 'Color not found' });
    Object.assign(color, req.body);
    await color.save();
    res.json(color);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteColor = async (req, res) => {
  try {
    const color = await Color.findById(req.params.id);
    if (!color) return res.status(404).json({ message: 'Color not found' });
    await color.deleteOne();
    res.json({ message: 'Color removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
