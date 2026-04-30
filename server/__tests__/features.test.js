/**
 * Regression coverage for Phase 1 feature flags (see server/config/features.js
 * and docs/phased rollout plan). Each feature that is OFF in Phase 1 must
 * 404 its HTTP surface — with the single exception of ADMIN_BYPASS flags
 * (artworkLibrary, bulkImportPublic), where admins still have access.
 *
 * We isolate this suite from the rest of the test run by clearing the
 * `FEATURE_*` env vars and re-requiring the app BEFORE setupTestEnv runs.
 */

jest.resetModules();
const SAVED_FEATURE_ENV = {};
for (const k of Object.keys(process.env)) {
  if (k.startsWith('FEATURE_')) {
    SAVED_FEATURE_ENV[k] = process.env[k];
    delete process.env[k];
  }
}

const request = require('supertest');
const express = require('express');
const cors = require('cors');
const { connect, disconnect } = require('./helpers/db');
const { seedFixtures } = require('./helpers/seed');
const { authHeader } = require('./helpers/tokens');

function buildPhase1App() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use('/api/auth', require('../routes/auth'));
  app.use('/api/styles', require('../routes/styles'));
  app.use('/api/samples', require('../routes/samples'));
  app.use('/api/comments', require('../routes/comments'));
  app.use('/api/artworks', require('../routes/artworks'));
  app.use('/api/costing', require('../routes/costing'));
  app.use('/api/vendors', require('../routes/vendors'));
  app.use('/api/vendor-allocations', require('../routes/vendorAllocations'));
  app.use('/api/share', require('../routes/share'));
  app.use('/api/import', require('../routes/import'));
  app.use('/api/seasons', require('../routes/seasons'));
  app.get('/api/features', (req, res) => {
    res.json(require('../config/features').features);
  });
  app.use('/api', (req, res) => res.status(404).json({ message: 'Not found', path: req.originalUrl }));
  return app;
}

describe('Phase 1 feature flags (OFF by default)', () => {
  let app, fix;

  beforeAll(async () => {
    await connect();
    app = buildPhase1App();
    fix = await seedFixtures();
  });
  afterAll(async () => {
    await disconnect();
    for (const [k, v] of Object.entries(SAVED_FEATURE_ENV)) {
      process.env[k] = v;
    }
    jest.resetModules();
  });

  test('GET /api/features exposes the flag map', async () => {
    const res = await request(app).get('/api/features');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(expect.objectContaining({
      sampling: false, comments: false, costing: false, vendors: false,
      vendorAllocations: false, publicShare: false, vendorPortal: false,
      seasonCostingRollup: false, artworkLibrary: false, bulkImportPublic: false,
    }));
  });

  test('GET /api/samples → 404 when sampling flag is off', async () => {
    const res = await request(app).get('/api/samples').set(authHeader(fix.users.designer));
    expect(res.status).toBe(404);
  });

  test('GET /api/comments/fit/:id → 404 when comments flag is off', async () => {
    const res = await request(app).get(`/api/comments/fit/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.designer));
    expect(res.status).toBe(404);
  });

  test('GET /api/costing/:styleId → 404 when costing flag is off', async () => {
    const res = await request(app).get(`/api/costing/${fix.styles.approved._id}`)
      .set(authHeader(fix.users.merchandiser));
    expect(res.status).toBe(404);
  });

  test('GET /api/vendors → 404 when vendors flag is off', async () => {
    const res = await request(app).get('/api/vendors').set(authHeader(fix.users.merchandiser));
    expect(res.status).toBe(404);
  });

  test('GET /api/vendor-allocations → 404 when allocations flag is off', async () => {
    const res = await request(app).get('/api/vendor-allocations').set(authHeader(fix.users.merchandiser));
    expect(res.status).toBe(404);
  });

  test('GET /api/seasons/:id/costing-rollup → 404 when rollup flag is off', async () => {
    const res = await request(app).get(`/api/seasons/${fix.seasons.SS26._id}/costing-rollup`)
      .set(authHeader(fix.users.merchandiser));
    expect(res.status).toBe(404);
  });

  test('GET /api/share/:token/techpack (public) → 404 when publicShare flag is off', async () => {
    const res = await request(app).get('/api/share/some-token/techpack');
    expect(res.status).toBe(404);
  });

  test('POST /api/share (authed) → 404 when publicShare flag is off', async () => {
    const res = await request(app).post('/api/share')
      .set(authHeader(fix.users.designer))
      .send({ styleId: String(fix.styles.approved._id) });
    expect(res.status).toBe(404);
  });

  test('ADMIN BYPASS: admin can still GET /api/artworks with artworkLibrary off', async () => {
    const res = await request(app).get('/api/artworks').set(authHeader(fix.users.admin));
    expect(res.status).toBe(200);
  });

  test('Designer cannot GET /api/artworks with artworkLibrary off (no bypass)', async () => {
    const res = await request(app).get('/api/artworks').set(authHeader(fix.users.designer));
    expect(res.status).toBe(404);
  });

  test('ADMIN BYPASS: admin can still GET /api/import/template with bulkImport off', async () => {
    const res = await request(app).get('/api/import/template/styles')
      .set(authHeader(fix.users.admin));
    expect([200, 400]).toContain(res.status); // 200 if template exists, 400 if unknown type
  });

  test('Designer cannot GET /api/import/template with bulkImport off (no bypass)', async () => {
    const res = await request(app).get('/api/import/template/styles')
      .set(authHeader(fix.users.designer));
    expect(res.status).toBe(404);
  });
});
