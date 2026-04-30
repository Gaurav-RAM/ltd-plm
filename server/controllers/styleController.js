const Style = require('../models/Style');
const BOM = require('../models/BOM');
const Specification = require('../models/Specification');
const { deleteFileFromStorage, deleteMultipleFromStorage } = require('../utils/s3Delete');

exports.getStyles = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status, category, season, brand, colour, fabric, designer, gender } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { styleNo: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { designer: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }
    if (status) {
      query.status = status.includes(',') ? { $in: status.split(',') } : status;
    }
    if (category) query.category = category;
    if (season) query.season = season;
    if (brand) query.brand = brand;
    if (designer) query.designer = designer;
    if (gender) query.gender = gender;
    if (colour) query['colours.name'] = colour;

    if (fabric) {
      const boms = await BOM.find({ 'sections.items.fabricRef': fabric }, 'styleId');
      const styleIds = boms.map(b => b.styleId);
      query._id = query._id ? { $in: styleIds, ...query._id } : { $in: styleIds };
    }

    // F2 fix: vendor users see only styles that have been explicitly
    // allocated to their vendor entity via VendorAllocation. Scope is
    // pre-computed by server/middleware/vendorScope.js.
    if (req.vendorScope) {
      const allowed = req.vendorScope.styleIds || [];
      query._id = query._id
        ? { $in: allowed.filter(id => (query._id.$in || []).some(x => x.toString() === id)) }
        : { $in: allowed };
    }

    const total = await Style.countDocuments(query);
    const styles = await Style.find(query)
      .populate('createdBy', 'name')
      .populate('season', 'code name')
      .sort('-updatedAt')
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ styles, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getStyle = async (req, res) => {
  try {
    const style = await Style.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .populate('season', 'code name collections');
    if (!style) return res.status(404).json({ message: 'Style not found' });

    // F2 fix: vendors may only read styles within their allocation. We
    // return 404 (not 403) so we don't leak existence of other vendors'
    // styles.
    if (req.vendorScope) {
      const allowed = req.vendorScope.styleIds || [];
      if (!allowed.includes(style._id.toString())) {
        return res.status(404).json({ message: 'Style not found' });
      }
    }

    res.json(style);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createStyle = async (req, res) => {
  try {
    const style = await Style.create({ ...req.body, createdBy: req.user._id, updatedBy: req.user._id });
    await BOM.create({ styleId: style._id, sections: [], makeNotes: [], createdBy: req.user._id });
    await Specification.create({ styleId: style._id, measurements: [], sketches: [], createdBy: req.user._id });
    res.status(201).json(style);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Style number already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

// F5 fix: direct status writes are forbidden on PUT /api/styles/:id.
// The only legal way to transition a Style through
// draft → design_review → production_review → final_approval → approved
// is via POST /api/approvals/:styleId/{submit,approve,reject}. Admins
// that need to escape a stuck workflow can do so by approving/rejecting
// on the approval endpoints, which logs the action in history.
// `cancelled` is a terminal admin-only flag and is allowed here.
const ALLOWED_DIRECT_STATUS = new Set(['cancelled']);

exports.updateStyle = async (req, res) => {
  try {
    const style = await Style.findById(req.params.id);
    if (!style) return res.status(404).json({ message: 'Style not found' });

    const patch = { ...req.body };
    if (Object.prototype.hasOwnProperty.call(patch, 'status')) {
      const requested = patch.status;
      const isAdmin = req.user.role === 'admin';
      if (!isAdmin || !ALLOWED_DIRECT_STATUS.has(requested)) {
        return res.status(400).json({
          message: 'Status cannot be changed via this endpoint. Use the approval workflow.',
        });
      }
    }

    Object.assign(style, patch, { updatedBy: req.user._id });
    await style.save();
    res.json(style);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteStyle = async (req, res) => {
  try {
    const style = await Style.findById(req.params.id);
    if (!style) return res.status(404).json({ message: 'Style not found' });
    const imageUrls = style.images.map(img => img.url);
    const spec = await Specification.findOne({ styleId: style._id });
    if (spec) imageUrls.push(...spec.sketches.map(s => s.url));
    await deleteMultipleFromStorage(imageUrls);
    await BOM.deleteOne({ styleId: style._id });
    await Specification.deleteOne({ styleId: style._id });
    await style.deleteOne();
    res.json({ message: 'Style removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.uploadImages = async (req, res) => {
  try {
    const style = await Style.findById(req.params.id);
    if (!style) return res.status(404).json({ message: 'Style not found' });
    const newImages = req.files.map((f, i) => ({
      url: f.location || `/uploads/${f.filename}`,
      isPrimary: style.images.length === 0 && i === 0,
    }));
    style.images.push(...newImages);
    style.updatedBy = req.user._id;
    await style.save();
    res.json(style);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteImage = async (req, res) => {
  try {
    const style = await Style.findById(req.params.id);
    if (!style) return res.status(404).json({ message: 'Style not found' });
    const image = style.images.find(img => img._id.toString() === req.params.imageId);
    if (image) await deleteFileFromStorage(image.url);
    style.images = style.images.filter(img => img._id.toString() !== req.params.imageId);
    await style.save();
    res.json(style);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getFilterOptions = async (req, res) => {
  try {
    const Season = require('../models/Season');
    const Fabric = require('../models/Fabric');
    const [categories, brands, statuses, seasons, fabrics, colours, designers, genders] = await Promise.all([
      Style.distinct('category'),
      Style.distinct('brand'),
      Style.distinct('status'),
      Season.find({}, 'code name').sort('-year'),
      Fabric.find({ status: 'approved' }, 'fabricId name').sort('name'),
      Style.distinct('colours.name'),
      Style.distinct('designer'),
      Style.distinct('gender'),
    ]);
    res.json({
      categories: categories.filter(Boolean).sort(),
      seasons: seasons.map(s => ({ _id: s._id, code: s.code, name: s.name })),
      brands: brands.filter(Boolean).sort(),
      statuses: statuses.filter(Boolean),
      fabrics: fabrics.map(f => ({ _id: f._id, fabricId: f.fabricId, name: f.name })),
      colours: colours.filter(Boolean).sort(),
      designers: designers.filter(Boolean).sort(),
      genders: genders.filter(Boolean).sort(),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
