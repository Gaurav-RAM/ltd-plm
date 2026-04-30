const jwt = require('jsonwebtoken');
const User = require('../models/User');

// F8 fix: `?token=` query-string auth leaks JWTs into server access
// logs, browser history, and referer headers. A small allowlist below
// keeps the two download endpoints that only work via `window.open`
// (PDF + summary sheet) functional while rejecting query tokens
// everywhere else.
const QUERY_TOKEN_ALLOWLIST = [
  /^\/api\/styles\/[a-f0-9]{24}\/techpack(\/|$|\?)/i,
  /^\/api\/styles\/[a-f0-9]{24}\/summary-sheet(\?|$)/i,
];

const isQueryTokenAllowed = (req) => {
  const url = req.originalUrl || req.url || '';
  return QUERY_TOKEN_ALLOWLIST.some(re => re.test(url));
};

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token && req.query.token && isQueryTokenAllowed(req)) {
    token = req.query.token;
  }
  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user || !req.user.isActive) {
      return res.status(401).json({ message: 'Not authorized, user inactive' });
    }
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

module.exports = { protect };
