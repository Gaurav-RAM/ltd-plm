const Artwork = require('../models/Artwork');
const BOM = require('../models/BOM');
const { deleteMultipleFromStorage, deleteFileFromStorage } = require('../utils/s3Delete');

exports.getArtworks = async (req, res) => {
  try {
    const { search, type, status, season, vendor } = req.query;
    const query = {};
    if (search) {
      query.$or = [
        { artworkId: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
      ];
    }
    if (type) query.type = type;
    if (status) query.status = status;
    if (season) query.season = season;
    if (vendor) query.vendor = vendor;

    if (req.user.role === 'vendor' && req.user.vendorId) {
      query.vendor = req.user.vendorId;
    }

    const artworks = await Artwork.find(query)
      .populate('season', 'code name')
      .populate('vendor', 'companyName vendorCode')
      .sort('-updatedAt');
    res.json(artworks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getArtwork = async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id)
      .populate('approvedBy', 'name email')
      .populate('season', 'code name')
      .populate('vendor', 'companyName vendorCode')
      .populate('colours.colorRef', 'code name hexCode');
    if (!artwork) return res.status(404).json({ message: 'Artwork not found' });

    // F3 fix: vendors must only see artworks owned by their own vendor
    // entity. Returning 404 instead of 403 avoids leaking existence.
    if (req.user.role === 'vendor') {
      const ownerId = artwork.vendor?._id?.toString() || artwork.vendor?.toString();
      if (!req.user.vendorId || ownerId !== req.user.vendorId.toString()) {
        return res.status(404).json({ message: 'Artwork not found' });
      }
    }

    res.json(artwork);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createArtwork = async (req, res) => {
  try {
    const data = { ...req.body };
    if (req.user.role === 'vendor' && req.user.vendorId) {
      data.vendor = req.user.vendorId;
      data.submittedByVendor = true;
      data.status = 'pending';
    }
    const artwork = await Artwork.create(data);
    res.status(201).json(artwork);
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: 'Artwork ID already exists' });
    res.status(500).json({ message: error.message });
  }
};

exports.updateArtwork = async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);
    if (!artwork) return res.status(404).json({ message: 'Artwork not found' });
    Object.assign(artwork, req.body);
    await artwork.save();
    res.json(artwork);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteArtwork = async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);
    if (!artwork) return res.status(404).json({ message: 'Artwork not found' });
    if (artwork.files?.length) {
      await deleteMultipleFromStorage(artwork.files.map(f => f.url));
    }
    await artwork.deleteOne();
    res.json({ message: 'Artwork removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.uploadFiles = async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);
    if (!artwork) return res.status(404).json({ message: 'Artwork not found' });
    const newFiles = req.files.map(f => ({
      url: f.location || `/uploads/${f.filename}`,
      format: f.mimetype,
      version: artwork.files.length + 1,
    }));
    artwork.files.push(...newFiles);
    await artwork.save();
    res.json(artwork);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteFile = async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);
    if (!artwork) return res.status(404).json({ message: 'Artwork not found' });
    const file = artwork.files.id(req.params.fileId);
    if (!file) return res.status(404).json({ message: 'File not found' });
    if (file.url) {
      try { await deleteFileFromStorage(file.url); } catch (_) {}
    }
    artwork.files.pull(req.params.fileId);
    await artwork.save();
    res.json(artwork);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getArtworkUsage = async (req, res) => {
  try {
    const boms = await BOM.find({ 'sections.items.artworkRef': req.params.id }).populate('styleId', 'styleNo description status');
    const usage = [];
    for (const bom of boms) {
      for (const section of bom.sections) {
        for (const item of section.items) {
          if (item.artworkRef?.toString() === req.params.id) {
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
