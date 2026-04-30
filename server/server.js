require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');

connectDB();

const app = express();

// F7 fix: in non-development environments, restrict CORS to an explicit
// allowlist from CORS_ORIGINS (comma-separated). Dev defaults to open
// CORS so the Vite proxy works against any local port.
const corsOriginsEnv = process.env.CORS_ORIGINS;
const isProdLike = process.env.NODE_ENV === 'production' || process.env.NODE_ENV === 'staging';
if (corsOriginsEnv) {
  const allowList = corsOriginsEnv.split(',').map(s => s.trim()).filter(Boolean);
  app.use(cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (allowList.includes(origin)) return cb(null, true);
      return cb(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
  }));
} else if (isProdLike) {
  console.warn('[security] CORS_ORIGINS not set in production — refusing all cross-origin requests');
  app.use(cors({ origin: false }));
} else {
  app.use(cors());
}

app.use(express.json({ limit: '250mb' }));
app.use(express.urlencoded({ extended: true, limit: '250mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/styles', require('./routes/styles'));
app.use('/api/bom', require('./routes/bom'));
app.use('/api/specifications', require('./routes/specifications'));
app.use('/api/approvals', require('./routes/approvals'));
app.use('/api/seasons', require('./routes/seasons'));
app.use('/api/colors', require('./routes/colors'));
app.use('/api/audit', require('./routes/audit'));
app.use('/api/fabrics', require('./routes/fabrics'));
app.use('/api/trims', require('./routes/trims'));
app.use('/api/artworks', require('./routes/artworks'));
app.use('/api/vendors', require('./routes/vendors'));
app.use('/api/mills', require('./routes/mills'));
app.use('/api/vendor-allocations', require('./routes/vendorAllocations'));
app.use('/api/samples', require('./routes/samples'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/costing', require('./routes/costing'));
app.use('/api/styles', require('./routes/techpack'));
app.use('/api/share', require('./routes/share'));
app.use('/api/import', require('./routes/import'));
app.use('/api/lab-dip', require('./routes/labDip'));
app.use('/api/reporting', require('./routes/reporting'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Single source of truth for feature-flag state. The client hydrates
// from this at boot so the nav / tabs / buttons match the server config
// without duplicating env vars in two places.
app.get('/api/features', (req, res) => {
  const { features } = require('./config/features');
  res.json(features);
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '..', 'client', 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'client', 'dist', 'index.html'));
  });
}

// F6 fix: stable JSON 404 + error envelope for all /api/* traffic so
// Express never leaks a stack trace or an HTML default page to the
// client. Placed after all route registrations and after the SPA
// fallback so it only catches unmatched /api/* paths.
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Not found', path: req.originalUrl });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  const status = err.status || 500;
  const payload = { message: err.message || 'Internal server error' };
  if (process.env.NODE_ENV !== 'production' && err.stack) {
    payload.stack = err.stack;
  }
  if (status >= 500) {
    console.error('[error]', req.method, req.originalUrl, err);
  }
  res.status(status).json(payload);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
