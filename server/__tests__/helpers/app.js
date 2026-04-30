const express = require('express');
const cors = require('cors');
const path = require('path');

function buildApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));
  app.use('/uploads', express.static(path.join(__dirname, '..', '..', 'uploads')));

  app.use('/api/auth', require('../../routes/auth'));
  app.use('/api/users', require('../../routes/users'));
  app.use('/api/styles', require('../../routes/styles'));
  app.use('/api/bom', require('../../routes/bom'));
  app.use('/api/specifications', require('../../routes/specifications'));
  app.use('/api/approvals', require('../../routes/approvals'));
  app.use('/api/seasons', require('../../routes/seasons'));
  app.use('/api/colors', require('../../routes/colors'));
  app.use('/api/audit', require('../../routes/audit'));
  app.use('/api/fabrics', require('../../routes/fabrics'));
  app.use('/api/trims', require('../../routes/trims'));
  app.use('/api/artworks', require('../../routes/artworks'));
  app.use('/api/vendors', require('../../routes/vendors'));
  app.use('/api/mills', require('../../routes/mills'));
  app.use('/api/vendor-allocations', require('../../routes/vendorAllocations'));
  app.use('/api/samples', require('../../routes/samples'));
  app.use('/api/comments', require('../../routes/comments'));
  app.use('/api/notifications', require('../../routes/notifications'));
  app.use('/api/costing', require('../../routes/costing'));
  app.use('/api/styles', require('../../routes/techpack'));
  app.use('/api/share', require('../../routes/share'));
  app.use('/api/import', require('../../routes/import'));
  app.use('/api/lab-dip', require('../../routes/labDip'));
  app.use('/api/reporting', require('../../routes/reporting'));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  app.use('/api', (req, res) => {
    res.status(404).json({ message: 'Not found', path: req.originalUrl });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, _next) => {
    const status = err.status || 500;
    const payload = { message: err.message || 'Internal server error' };
    if (status >= 500) console.error('[test-error]', req.method, req.originalUrl, err);
    res.status(status).json(payload);
  });

  return app;
}

module.exports = { buildApp };
