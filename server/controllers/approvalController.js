const Approval = require('../models/Approval');
const Style = require('../models/Style');
const Artwork = require('../models/Artwork');
const TechPackVersion = require('../models/TechPackVersion');
const { publishVersion } = require('./techpackVersionController');

async function ensureSubmissionVersion(styleId, userId, reason = 'submit_review') {
  try {
    const latest = await TechPackVersion.findOne({ style: styleId, status: 'active' }).sort({ version: -1 });
    const { canonicalHash } = require('../utils/techPackSnapshot');
    const { buildSnapshot } = require('../utils/techPackSnapshot');
    const { contentHash } = await buildSnapshot(styleId);
    if (latest && latest.contentHash === contentHash) return latest;
    return await publishVersion({
      styleId,
      userId,
      reason,
      label: reason === 'submit_review' ? 'Submitted for review' : 'Approval checkpoint',
    });
  } catch (err) {
    console.error('[Approval] failed to auto-publish tech pack version:', err.message);
    return null;
  }
}

async function currentActiveVersion(styleId) {
  return TechPackVersion.findOne({ style: styleId, status: 'active' }).sort({ version: -1 });
}

const WORKFLOW_CONFIG = {
  style: {
    stageOrder: ['design_review', 'production_review', 'final_approval', 'completed'],
    stageRoles: {
      design_review: ['admin', 'designer'],
      production_review: ['admin', 'production'],
      final_approval: ['admin', 'merchandiser'],
    },
    firstStage: 'design_review',
  },
  sample: {
    stageOrder: ['sample_review', 'completed'],
    stageRoles: {
      sample_review: ['admin', 'designer', 'production'],
    },
    firstStage: 'sample_review',
  },
  costing: {
    stageOrder: ['cost_review', 'completed'],
    stageRoles: {
      cost_review: ['admin', 'merchandiser'],
    },
    firstStage: 'cost_review',
  },
  artwork: {
    stageOrder: ['design_review', 'final_approval', 'completed'],
    stageRoles: {
      design_review: ['admin', 'designer'],
      final_approval: ['admin', 'merchandiser'],
    },
    firstStage: 'design_review',
  },
};

exports.submitForApproval = async (req, res) => {
  try {
    const approvalType = req.body.approvalType || 'style';
    const config = WORKFLOW_CONFIG[approvalType];
    if (!config) return res.status(400).json({ message: 'Invalid approval type' });

    let entityId, findQuery, createData;

    if (approvalType === 'artwork') {
      const artworkIdParam = req.params.styleId;
      const artwork = await Artwork.findById(artworkIdParam);
      if (!artwork) return res.status(404).json({ message: 'Artwork not found' });
      if (artwork.status !== 'pending' && artwork.status !== 'rejected') {
        return res.status(400).json({ message: 'Artwork must be in pending or rejected status to submit' });
      }
      artwork.status = config.firstStage;
      await artwork.save();
      entityId = artwork._id;
      findQuery = { artworkId: artwork._id, approvalType };
      createData = { artworkId: artwork._id, approvalType };
    } else {
      const style = await Style.findById(req.params.styleId);
      if (!style) return res.status(404).json({ message: 'Style not found' });
      if (approvalType === 'style') {
        if (style.status !== 'draft' && style.status !== 'rejected') {
          return res.status(400).json({ message: 'Style must be in draft or rejected status to submit' });
        }
        style.status = config.firstStage;
        await style.save();
      }
      entityId = style._id;
      findQuery = { styleId: style._id, approvalType };
      createData = { styleId: style._id, approvalType };
    }

    const submittedVersion = approvalType === 'style'
      ? await ensureSubmissionVersion(entityId, req.user._id, 'submit_review')
      : null;

    const historyEntry = {
      stage: config.firstStage,
      action: 'submitted',
      by: req.user._id,
      comment: req.body.comment || '',
      techPackVersion: submittedVersion?._id || null,
      techPackVersionNumber: submittedVersion?.version || null,
    };

    let approval = await Approval.findOne(findQuery);
    if (approval) {
      approval.currentStage = config.firstStage;
      approval.history.push(historyEntry);
      await approval.save();
    } else {
      approval = await Approval.create({
        ...createData,
        currentStage: config.firstStage,
        submittedBy: req.user._id,
        history: [historyEntry],
      });
    }
    await approval.populate('history.by', 'name email role');
    res.json(approval);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

async function approveOne(approval, user, comment = '') {
  const approvalType = approval.approvalType || 'style';
  const config = WORKFLOW_CONFIG[approvalType];
  if (!config) {
    const err = new Error('Invalid approval type');
    err.status = 400;
    throw err;
  }

  const allowedRoles = config.stageRoles[approval.currentStage];
  if (!allowedRoles || !allowedRoles.includes(user.role)) {
    const err = new Error('You do not have permission to approve this stage');
    err.status = 403;
    throw err;
  }

  const currentIdx = config.stageOrder.indexOf(approval.currentStage);
  const nextStage = config.stageOrder[currentIdx + 1];

  const entityId = approvalType === 'artwork' ? approval.artworkId : approval.styleId;

  let pinnedVersion = null;
  if (approvalType === 'style') {
    const lastSubmitted = [...approval.history].reverse()
      .find(h => h.action === 'submitted' && h.techPackVersion);
    if (lastSubmitted) {
      pinnedVersion = await TechPackVersion.findById(lastSubmitted.techPackVersion);
    }
    if (!pinnedVersion) pinnedVersion = await currentActiveVersion(entityId);
  }

  approval.history.push({
    stage: approval.currentStage,
    action: 'approved',
    by: user._id,
    comment: comment || '',
    techPackVersion: pinnedVersion?._id || null,
    techPackVersionNumber: pinnedVersion?.version || null,
  });
  approval.currentStage = nextStage;
  await approval.save();

  if (approvalType === 'style' && nextStage === 'completed') {
    try {
      await publishVersion({
        styleId: entityId,
        userId: user._id,
        reason: 'approval',
        label: 'Final approved',
        force: true,
      });
    } catch (err) {
      console.error('[Approval] final-approval republish failed:', err.message);
    }
  }

  if (approvalType === 'style') {
    const style = await Style.findById(entityId);
    if (style) {
      style.status = nextStage === 'completed' ? 'approved' : nextStage;
      await style.save();
    }
  } else if (approvalType === 'artwork') {
    const artwork = await Artwork.findById(entityId);
    if (artwork) {
      artwork.status = nextStage === 'completed' ? 'approved' : nextStage;
      if (nextStage === 'completed') artwork.approvedBy = user._id;
      await artwork.save();
    }
  }

  return approval;
}

async function rejectOne(approval, user, comment = 'Rejected') {
  const approvalType = approval.approvalType || 'style';
  const config = WORKFLOW_CONFIG[approvalType];
  if (!config) {
    const err = new Error('Invalid approval type');
    err.status = 400;
    throw err;
  }

  const allowedRoles = config.stageRoles[approval.currentStage];
  if (!allowedRoles || !allowedRoles.includes(user.role)) {
    const err = new Error('You do not have permission to reject this stage');
    err.status = 403;
    throw err;
  }

  const entityId = approvalType === 'artwork' ? approval.artworkId : approval.styleId;

  let pinnedVersion = null;
  if (approvalType === 'style') {
    const lastSubmitted = [...approval.history].reverse()
      .find(h => h.action === 'submitted' && h.techPackVersion);
    if (lastSubmitted) {
      pinnedVersion = await TechPackVersion.findById(lastSubmitted.techPackVersion);
    }
    if (!pinnedVersion) pinnedVersion = await currentActiveVersion(entityId);
  }

  approval.history.push({
    stage: approval.currentStage,
    action: 'rejected',
    by: user._id,
    comment: comment || 'Rejected',
    techPackVersion: pinnedVersion?._id || null,
    techPackVersionNumber: pinnedVersion?.version || null,
  });
  approval.currentStage = config.firstStage;
  await approval.save();

  if (approvalType === 'style') {
    const style = await Style.findById(entityId);
    if (style) {
      style.status = 'rejected';
      await style.save();
    }
  } else if (approvalType === 'artwork') {
    const artwork = await Artwork.findById(entityId);
    if (artwork) {
      artwork.status = 'rejected';
      await artwork.save();
    }
  }

  return approval;
}

exports.approveStage = async (req, res) => {
  try {
    const approvalType = req.body.approvalType || 'style';
    const findQuery = approvalType === 'artwork'
      ? { artworkId: req.params.styleId, approvalType }
      : { styleId: req.params.styleId, approvalType };
    const approval = await Approval.findOne(findQuery);
    if (!approval) return res.status(404).json({ message: 'No approval request found' });

    await approveOne(approval, req.user, req.body.comment);
    await approval.populate('history.by', 'name email role');
    res.json(approval);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};

exports.rejectStage = async (req, res) => {
  try {
    const approvalType = req.body.approvalType || 'style';
    const findQuery = approvalType === 'artwork'
      ? { artworkId: req.params.styleId, approvalType }
      : { styleId: req.params.styleId, approvalType };
    const approval = await Approval.findOne(findQuery);
    if (!approval) return res.status(404).json({ message: 'No approval request found' });

    await rejectOne(approval, req.user, req.body.comment);
    await approval.populate('history.by', 'name email role');
    res.json(approval);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};

exports.getApproval = async (req, res) => {
  try {
    const approvalType = req.query.approvalType || 'style';
    const findQuery = approvalType === 'artwork'
      ? { artworkId: req.params.styleId, approvalType }
      : { styleId: req.params.styleId, approvalType };
    const approval = await Approval.findOne(findQuery)
      .populate('history.by', 'name email role')
      .populate('history.techPackVersion', 'version label status publishedAt')
      .populate('submittedBy', 'name email');
    if (!approval) return res.json(null);
    res.json(approval);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getPendingApprovals = async (req, res) => {
  try {
    const roleStageMap = {
      admin: ['design_review', 'production_review', 'final_approval', 'sample_review', 'cost_review'],
      designer: ['design_review', 'sample_review'],
      production: ['production_review', 'sample_review'],
      merchandiser: ['final_approval', 'cost_review'],
    };
    const stages = roleStageMap[req.user.role] || [];
    if (stages.length === 0) return res.json([]);

    const filter = { currentStage: { $in: stages } };
    if (req.query.approvalType) filter.approvalType = req.query.approvalType;

    let approvals = await Approval.find(filter)
      .populate({
        path: 'styleId',
        select: 'styleNo description category status images season',
        populate: { path: 'season', select: 'code name year seasonType' },
      })
      .populate({ path: 'artworkId', select: 'artworkId name type status' })
      .populate('submittedBy', 'name')
      .sort('-updatedAt');

    if (req.query.seasonId) {
      const seasonId = String(req.query.seasonId);
      approvals = approvals.filter(a => {
        const s = a.styleId?.season;
        if (!s) return false;
        const sid = typeof s === 'object' ? String(s._id) : String(s);
        return sid === seasonId;
      });
    }

    res.json(approvals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.bulkApprove = async (req, res) => {
  try {
    const { ids, comment } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: 'ids must be a non-empty array' });
    }
    const approvals = await Approval.find({ _id: { $in: ids } });
    const byId = new Map(approvals.map(a => [String(a._id), a]));

    const settled = await Promise.allSettled(ids.map(async (id) => {
      const approval = byId.get(String(id));
      if (!approval) {
        const err = new Error('Approval not found');
        err.status = 404;
        throw err;
      }
      await approveOne(approval, req.user, comment);
      return { id: String(approval._id), currentStage: approval.currentStage };
    }));

    const results = settled.map((s, i) => s.status === 'fulfilled'
      ? { id: String(ids[i]), ok: true, currentStage: s.value.currentStage }
      : { id: String(ids[i]), ok: false, error: s.reason?.message || 'Failed', status: s.reason?.status || 500 });

    const okCount = results.filter(r => r.ok).length;
    res.json({ results, summary: { total: ids.length, approved: okCount, failed: ids.length - okCount } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.bulkReject = async (req, res) => {
  try {
    const { ids, comment } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: 'ids must be a non-empty array' });
    }
    if (!comment || !String(comment).trim()) {
      return res.status(400).json({ message: 'comment is required for rejection' });
    }
    const approvals = await Approval.find({ _id: { $in: ids } });
    const byId = new Map(approvals.map(a => [String(a._id), a]));

    const settled = await Promise.allSettled(ids.map(async (id) => {
      const approval = byId.get(String(id));
      if (!approval) {
        const err = new Error('Approval not found');
        err.status = 404;
        throw err;
      }
      await rejectOne(approval, req.user, comment);
      return { id: String(approval._id), currentStage: approval.currentStage };
    }));

    const results = settled.map((s, i) => s.status === 'fulfilled'
      ? { id: String(ids[i]), ok: true, currentStage: s.value.currentStage }
      : { id: String(ids[i]), ok: false, error: s.reason?.message || 'Failed', status: s.reason?.status || 500 });

    const okCount = results.filter(r => r.ok).length;
    res.json({ results, summary: { total: ids.length, rejected: okCount, failed: ids.length - okCount } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
