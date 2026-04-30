const Sample = require('../models/Sample');
const { deleteMultipleFromStorage } = require('../utils/s3Delete');

exports.getSamples = async (req, res) => {
  try {
    const { style, vendor, sampleType, round } = req.query;
    const query = {};
    if (style) query.style = style;
    if (vendor) query.vendor = vendor;
    if (sampleType) query.sampleType = sampleType;
    if (round) query.round = Number(round);

    // F2 fix: vendors can only list samples attached to styles that
    // were allocated to their vendor entity.
    if (req.vendorScope) {
      const allowed = req.vendorScope.styleIds || [];
      if (query.style && !allowed.includes(String(query.style))) {
        return res.json([]);
      }
      if (!query.style) query.style = { $in: allowed };
    }

    const samples = await Sample.find(query)
      .populate('vendor', 'vendorCode companyName')
      .populate('reviewedBy', 'name')
      .sort('-createdAt');
    res.json(samples);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSample = async (req, res) => {
  try {
    const sample = await Sample.findById(req.params.id)
      .populate('vendor', 'vendorCode companyName')
      .populate('reviewedBy', 'name');
    if (!sample) return res.status(404).json({ message: 'Sample not found' });

    // F2 fix: vendors may only read samples for allocated styles.
    if (req.vendorScope) {
      const allowed = req.vendorScope.styleIds || [];
      if (!allowed.includes(String(sample.style))) {
        return res.status(404).json({ message: 'Sample not found' });
      }
    }

    res.json(sample);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createSample = async (req, res) => {
  try {
    const payload = { ...req.body };
    const sample = await Sample.create(payload);
    res.status(201).json(sample);
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        message: 'A sample already exists for this style, type, and round',
      });
    }
    res.status(500).json({ message: error.message });
  }
};

exports.updateSample = async (req, res) => {
  try {
    const sample = await Sample.findById(req.params.id);
    if (!sample) return res.status(404).json({ message: 'Sample not found' });

    Object.assign(sample, req.body);
    if (req.body.status === 'approved' || req.body.status === 'rejected') {
      sample.reviewedBy = req.user._id;
      sample.reviewedDate = new Date();
    }
    await sample.save();
    res.json(sample);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteSample = async (req, res) => {
  try {
    const sample = await Sample.findById(req.params.id);
    if (!sample) return res.status(404).json({ message: 'Sample not found' });
    if (sample.images?.length) {
      await deleteMultipleFromStorage(sample.images.map(img => img.url));
    }
    await sample.deleteOne();
    res.json({ message: 'Sample removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.uploadSampleImages = async (req, res) => {
  try {
    const sample = await Sample.findById(req.params.id);
    if (!sample) return res.status(404).json({ message: 'Sample not found' });
    const newImages = req.files.map(f => ({ url: f.location || `/uploads/${f.filename}`, label: f.originalname }));
    sample.images.push(...newImages);
    await sample.save();
    res.json(sample);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
