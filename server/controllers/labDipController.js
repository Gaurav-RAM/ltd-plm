const Style = require('../models/Style');

// Flatten Style.colours[] across the catalogue into a per-colour queue row.
// Phase 4 surfacing of a data point that has always existed on the model
// but was never reachable from the UI.
const STATUSES = new Set(['pending', 'submitted', 'approved', 'rejected']);

exports.getLabDipQueue = async (req, res) => {
  try {
    const { status, season } = req.query;
    const query = {};
    if (season) query.season = season;

    // Vendors may only see lab-dips on styles allocated to them.
    if (req.user.role === 'vendor') {
      if (!req.vendorScope?.styleIds?.length) return res.json([]);
      query._id = { $in: req.vendorScope.styleIds };
    }

    const styles = await Style.find(query)
      .select('styleNo description status colours season')
      .populate('season', 'code name')
      .lean();

    const rows = [];
    for (const s of styles) {
      for (const c of s.colours || []) {
        if (status && c.labDipStatus !== status) continue;
        if (!STATUSES.has(c.labDipStatus)) continue;
        rows.push({
          styleId: s._id,
          styleNo: s.styleNo,
          description: s.description,
          season: s.season,
          styleStatus: s.status,
          colorId: c._id,
          colorName: c.name,
          pantoneRef: c.pantoneRef || '',
          hexCode: c.hexCode || '',
          labDipStatus: c.labDipStatus,
        });
      }
    }

    // Most urgent at top: pending → submitted → rejected → approved.
    const order = { pending: 0, submitted: 1, rejected: 2, approved: 3 };
    rows.sort((a, b) => (order[a.labDipStatus] ?? 9) - (order[b.labDipStatus] ?? 9));

    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
