const AuditLog = require('../models/AuditLog');

exports.getHistory = async (req, res) => {
  try {
    const { entityType, entityId } = req.params;
    const { from, to, user, field } = req.query;

    const query = { entityType, entityId };

    if (from || to) {
      query.timestamp = {};
      if (from) query.timestamp.$gte = new Date(from);
      if (to) query.timestamp.$lte = new Date(to);
    }

    if (user) {
      query.user = user;
    }

    if (field) {
      query['changes.field'] = field;
    }

    const logs = await AuditLog.find(query)
      .populate('user', 'name email role')
      .sort('-timestamp');
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
