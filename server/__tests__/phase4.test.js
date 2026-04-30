/**
 * Phase 4 surface area: public share links (UX fields), lab-dip queue,
 * reporting endpoints. These run with all feature flags ON (see
 * package.json `test` script) so gating is verified separately in
 * features.test.js.
 */
const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');

describe('Phase 4 — public share links', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('create → list → revoke round-trip', async () => {
    const styleId = fix.styles.approved._id;
    const createRes = await request(app).post('/api/share')
      .set(authHeader(fix.users.admin))
      .send({ styleId, expiresInDays: 7 });
    expect(createRes.status).toBe(201);
    expect(createRes.body.token).toBeTruthy();
    expect(new Date(createRes.body.expiresAt).getTime()).toBeGreaterThan(Date.now());

    const listRes = await request(app).get(`/api/share/style/${styleId}`)
      .set(authHeader(fix.users.admin));
    expect(listRes.status).toBe(200);
    expect(listRes.body.find((l) => String(l._id) === String(createRes.body._id))).toBeTruthy();

    const revokeRes = await request(app).put(`/api/share/${createRes.body._id}/revoke`)
      .set(authHeader(fix.users.admin));
    expect(revokeRes.status).toBe(200);

    const accessRes = await request(app).get(`/api/share/${createRes.body.token}/techpack`);
    expect(accessRes.status).toBe(404);
  });

  test('expiresInDays is clamped to a 1–90 day window', async () => {
    const styleId = fix.styles.approved._id;
    const tooLong = await request(app).post('/api/share')
      .set(authHeader(fix.users.admin))
      .send({ styleId, expiresInDays: 500 });
    expect(tooLong.status).toBe(201);
    const maxMs = Date.now() + 91 * 24 * 60 * 60 * 1000;
    expect(new Date(tooLong.body.expiresAt).getTime()).toBeLessThan(maxMs);
  });
});

describe('Phase 4 — lab-dip queue', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('returns rows with status + style reference', async () => {
    const res = await request(app).get('/api/lab-dip/queue')
      .set(authHeader(fix.users.admin));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    for (const r of res.body) {
      expect(r).toHaveProperty('styleId');
      expect(r).toHaveProperty('colorName');
      expect(['pending', 'submitted', 'approved', 'rejected']).toContain(r.labDipStatus);
    }
  });

  test('status filter is honoured', async () => {
    const res = await request(app).get('/api/lab-dip/queue?status=pending')
      .set(authHeader(fix.users.admin));
    expect(res.status).toBe(200);
    for (const r of res.body) {
      expect(r.labDipStatus).toBe('pending');
    }
  });

  test('vendor only sees lab-dips on their allocated styles', async () => {
    const res = await request(app).get('/api/lab-dip/queue')
      .set(authHeader(fix.users.vendor1));
    expect(res.status).toBe(200);
    const allowed = new Set([String(fix.styles.approved._id)]);
    for (const r of res.body) {
      expect(allowed.has(String(r.styleId))).toBe(true);
    }
  });
});

describe('Phase 4 — reporting', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('approval SLA returns the expected shape', async () => {
    const res = await request(app).get('/api/reporting/approval-sla')
      .set(authHeader(fix.users.admin));
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('approvedCount');
    expect(res.body).toHaveProperty('inFlightCount');
    expect(res.body).toHaveProperty('medianDays');
    expect(res.body).toHaveProperty('p90Days');
    expect(res.body).toHaveProperty('avgDays');
  });

  test('sample rounds returns the expected shape', async () => {
    const res = await request(app).get('/api/reporting/sample-rounds')
      .set(authHeader(fix.users.admin));
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('totalSamples');
    expect(res.body).toHaveProperty('byType');
  });

  test('costing variance returns the expected shape', async () => {
    const res = await request(app).get('/api/reporting/costing-variance')
      .set(authHeader(fix.users.admin));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.topVariance)).toBe(true);
  });

  test('vendor is forbidden from reporting endpoints', async () => {
    const res = await request(app).get('/api/reporting/approval-sla')
      .set(authHeader(fix.users.vendor1));
    expect(res.status).toBe(403);
  });
});
