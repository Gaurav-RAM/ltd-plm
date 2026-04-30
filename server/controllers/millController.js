const Mill = require('../models/Mill');

exports.getMills = async (req, res) => {
  try {
    const { search, status } = req.query;
    const query = {};
    if (search) {
      query.$or = [
        { millCode: { $regex: search, $options: 'i' } },
        { companyName: { $regex: search, $options: 'i' } },
      ];
    }
    if (status) query.status = status;
    const mills = await Mill.find(query).sort('-updatedAt');
    res.json(mills);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMill = async (req, res) => {
  try {
    const mill = await Mill.findById(req.params.id);
    if (!mill) return res.status(404).json({ message: 'Mill not found' });
    res.json(mill);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createMill = async (req, res) => {
  try {
    const mill = await Mill.create(req.body);
    res.status(201).json(mill);
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: 'Mill code already exists' });
    res.status(500).json({ message: error.message });
  }
};

exports.updateMill = async (req, res) => {
  try {
    const mill = await Mill.findById(req.params.id);
    if (!mill) return res.status(404).json({ message: 'Mill not found' });
    Object.assign(mill, req.body);
    await mill.save();
    res.json(mill);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteMill = async (req, res) => {
  try {
    const mill = await Mill.findById(req.params.id);
    if (!mill) return res.status(404).json({ message: 'Mill not found' });
    await mill.deleteOne();
    res.json({ message: 'Mill removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
