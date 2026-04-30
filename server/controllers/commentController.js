const FitComment = require('../models/FitComment');
const PPComment = require('../models/PPComment');
const Notification = require('../models/Notification');
const User = require('../models/User');

// Extract @Name tokens from a comment body and resolve to user IDs.
// Matches @Name (supports single-word or quoted multi-word names like @"Jane Doe").
async function resolveMentions(body) {
  if (!body) return [];
  const tokens = new Set();
  const re = /@(?:"([^"]+)"|([A-Za-z][A-Za-z0-9_.\- ]*?)(?=\s|$|[,.;!?]))/g;
  let match;
  while ((match = re.exec(body)) !== null) {
    const name = (match[1] || match[2] || '').trim();
    if (name) tokens.add(name);
  }
  if (tokens.size === 0) return [];

  const names = Array.from(tokens);
  // Case-insensitive match on name OR email local part.
  const regexes = names.map(n => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));
  const users = await User.find({
    $or: [
      { name: { $in: regexes } },
      { email: { $in: regexes } },
    ],
  }).select('_id name email');
  return users.map(u => u._id);
}

async function fanoutNotifications({ entityType, comment, actorId }) {
  const actorStr = String(actorId);
  const notifs = [];

  // Mentions
  for (const userId of comment.mentions || []) {
    if (String(userId) === actorStr) continue;
    notifs.push({
      user: userId,
      type: 'mention',
      entityType,
      entityId: comment._id,
      styleId: comment.style,
      commentId: comment._id,
      actor: actorId,
      message: (comment.comment || '').slice(0, 240),
    });
  }

  // Reply → notify parent author
  if (comment.parentId) {
    const ParentModel = entityType === 'FitComment' ? FitComment : PPComment;
    const parent = await ParentModel.findById(comment.parentId).select('createdBy');
    if (parent && String(parent.createdBy) !== actorStr) {
      // Avoid duplicate if parent author was also @-mentioned.
      if (!notifs.some(n => String(n.user) === String(parent.createdBy))) {
        notifs.push({
          user: parent.createdBy,
          type: 'reply',
          entityType,
          entityId: comment._id,
          styleId: comment.style,
          commentId: comment._id,
          actor: actorId,
          message: (comment.comment || '').slice(0, 240),
        });
      }
    }
  }

  if (notifs.length) await Notification.insertMany(notifs);
}

exports.getFitComments = async (req, res) => {
  try {
    const { round, vendor } = req.query;
    const query = { style: req.params.styleId };
    if (round) query.round = Number(round);
    const comments = await FitComment.find(query)
      .populate('createdBy', 'name role')
      .populate('resolvedBy', 'name')
      .populate('mentions', 'name email')
      .populate('sample', 'sampleType round')
      .sort('createdAt');
    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createFitComment = async (req, res) => {
  try {
    const mentions = await resolveMentions(req.body.comment);
    const comment = await FitComment.create({
      ...req.body,
      createdBy: req.user._id,
      mentions,
    });
    await comment.populate('createdBy', 'name role');
    await comment.populate('mentions', 'name email');
    fanoutNotifications({ entityType: 'FitComment', comment, actorId: req.user._id })
      .catch(err => console.error('Notification fanout failed', err));
    res.status(201).json(comment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.resolveFitComment = async (req, res) => {
  try {
    const comment = await FitComment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    comment.isResolved = true;
    comment.resolvedBy = req.user._id;
    comment.resolvedAt = new Date();
    await comment.save();
    await comment.populate('createdBy', 'name role');
    await comment.populate('resolvedBy', 'name');
    res.json(comment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getPPComments = async (req, res) => {
  try {
    const { colourId, round } = req.query;
    const query = { style: req.params.styleId };
    if (colourId) query.colourId = colourId;
    if (round) query.round = Number(round);
    const comments = await PPComment.find(query)
      .populate('createdBy', 'name role')
      .populate('mentions', 'name email')
      .populate('sample', 'sampleType round')
      .sort('createdAt');
    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createPPComment = async (req, res) => {
  try {
    const mentions = await resolveMentions(req.body.comment);
    const comment = await PPComment.create({
      ...req.body,
      createdBy: req.user._id,
      mentions,
    });
    await comment.populate('createdBy', 'name role');
    await comment.populate('mentions', 'name email');
    fanoutNotifications({ entityType: 'PPComment', comment, actorId: req.user._id })
      .catch(err => console.error('Notification fanout failed', err));
    res.status(201).json(comment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.resolvePPComment = async (req, res) => {
  try {
    const comment = await PPComment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    comment.isResolved = true;
    await comment.save();
    await comment.populate('createdBy', 'name role');
    res.json(comment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
