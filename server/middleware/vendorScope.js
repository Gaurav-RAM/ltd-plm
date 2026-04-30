const VendorAllocation = require('../models/VendorAllocation');

const vendorScope = async (req, res, next) => {
  if (req.user.role !== 'vendor' || !req.user.vendorId) return next();

  try {
    const allocations = await VendorAllocation.find({ vendor: req.user.vendorId, status: { $in: ['proposed', 'confirmed'] } });
    const allocatedStyleIds = allocations.flatMap(a => a.allocatedStyles.map(id => id.toString()));
    const allocatedSeasonIds = [...new Set(allocations.map(a => a.season.toString()))];

    req.vendorScope = {
      styleIds: allocatedStyleIds,
      seasonIds: allocatedSeasonIds,
    };
    next();
  } catch (error) {
    res.status(500).json({ message: 'Vendor scope error' });
  }
};

module.exports = { vendorScope };
