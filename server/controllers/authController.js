const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });
};

// F1 fix: public self-registration is ALWAYS created as 'viewer'.
// The `role` field from the request body is deliberately ignored so a
// caller cannot self-promote to admin. Elevated roles are provisioned
// exclusively through POST /api/users by an authenticated admin.
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    const user = await User.create({ name, email, password, role: 'viewer' });
    res.status(201).json({ user, token: generateToken(user._id) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Phase 0: vendor role is not exposed to users yet (see plan Phase 3).
// Block any vendor login at the API boundary so disabled portal surfaces
// can never be reached, even if the client bundle still ships them.
const VENDOR_PORTAL_ENABLED = process.env.VENDOR_PORTAL_ENABLED === 'true';

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated' });
    }
    if (user.role === 'vendor' && !VENDOR_PORTAL_ENABLED) {
      return res.status(403).json({ message: 'Vendor portal is not yet available' });
    }
    res.json({ user, token: generateToken(user._id) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// F11 fix: never return the full Mongoose user document to the client.
// Allow-list exactly the fields the UI needs so internal columns like
// `password` hashes, soft-deleted flags, audit timestamps, or future
// PII additions don't accidentally leak.
exports.getMe = async (req, res) => {
  if (!req.user) return res.status(401).json({ message: 'Not authorized' });
  const u = req.user;
  res.json({
    _id: u._id,
    name: u.name,
    email: u.email,
    role: u.role,
    isActive: u.isActive,
    vendorId: u.vendorId || null,
  });
};
