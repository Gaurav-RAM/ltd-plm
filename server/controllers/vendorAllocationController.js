const VendorAllocation = require('../models/VendorAllocation');

exports.getAllocations = async (req, res) => {
  try {
    const { season, vendor } = req.query;
    const query = {};
    if (season) query.season = season;
    if (vendor) query.vendor = vendor;

    // F2 fix: vendors may only view their own allocation rows.
    if (req.user.role === 'vendor') {
      if (!req.user.vendorId) return res.json([]);
      query.vendor = req.user.vendorId;
    }

    const allocations = await VendorAllocation.find(query)
      .populate('vendor', 'vendorCode companyName')
      .populate('season', 'code name')
      .populate('allocatedStyles', 'styleNo description')
      .populate('allocatedBy', 'name');
    res.json(allocations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createAllocation = async (req, res) => {
  try {
    const alloc = await VendorAllocation.create({ ...req.body, allocatedBy: req.user._id });
    res.status(201).json(alloc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateAllocation = async (req, res) => {
  try {
    const alloc = await VendorAllocation.findById(req.params.id);
    if (!alloc) return res.status(404).json({ message: 'Allocation not found' });
    Object.assign(alloc, req.body);
    await alloc.save();
    res.json(alloc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteAllocation = async (req, res) => {
  try {
    const alloc = await VendorAllocation.findById(req.params.id);
    if (!alloc) return res.status(404).json({ message: 'Allocation not found' });
    await alloc.deleteOne();
    res.json({ message: 'Allocation removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
