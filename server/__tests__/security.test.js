/**
 * Regression tests for the security findings logged in docs/AUDIT_REPORT.md §7.
 * These tests document CURRENT behaviour. When a finding is fixed, the assertion
 * for "current" should be flipped to the "after fix" expectation.
 */
const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');

describe('Security findings (regression / vulnerability docs)', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('F1 fixed — register always lands in viewer role even when role=admin is posted', async () => {
    const email = `f1+${Date.now()}@x.com`;
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'F1', email, password: 'pw1234', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('viewer');
  });

  test('F2 fixed — vendor only sees styles allocated to their vendor entity', async () => {
    const res = await request(app).get('/api/styles').set(authHeader(fix.users.vendor1));
    expect(res.status).toBe(200);
    // Only styleApproved is allocated to vendor1 in the seed.
    expect(res.body.total).toBe(1);
    expect(res.body.styles[0]._id).toBe(String(fix.styles.approved._id));
  });

  test('F2 fixed — vendor cannot GET another style directly', async () => {
    const res = await request(app).get(`/api/styles/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.vendor1));
    expect(res.status).toBe(404);
  });

  test('F2 fixed — vendor samples list is scoped to allocated styles', async () => {
    const res = await request(app).get('/api/samples').set(authHeader(fix.users.vendor1));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    for (const s of res.body) {
      expect(String(s.style)).toBe(String(fix.styles.approved._id));
    }
  });

  test('F2 fixed — vendor only sees own costing scenarios', async () => {
    const res = await request(app).get(`/api/costing/${fix.styles.approved._id}`)
      .set(authHeader(fix.users.vendor1));
    expect(res.status).toBe(200);
    for (const c of res.body) {
      expect(String(c.vendor?._id || c.vendor)).toBe(String(fix.vendors.vendor1._id));
    }
  });

  test('F2 fixed — vendor costing on non-allocated style returns empty', async () => {
    const res = await request(app).get(`/api/costing/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.vendor1));
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('F3 fixed — vendor1 cannot GET vendor2-owned artwork (IDOR blocked)', async () => {
    const res = await request(app).get(`/api/artworks/${fix.artworks.artworkOwnedByV2._id}`)
      .set(authHeader(fix.users.vendor1));
    expect(res.status).toBe(404);
  });

  test('F3 fixed — vendor1 can still GET their own artwork', async () => {
    const res = await request(app).get(`/api/artworks/${fix.artworks.artworkOwnedByV1._id}`)
      .set(authHeader(fix.users.vendor1));
    expect(res.status).toBe(200);
    expect(String(res.body.vendor?._id || res.body.vendor)).toBe(String(fix.vendors.vendor1._id));
  });

  test('F5 fixed — PUT /api/styles cannot set status=approved (blocked by controller)', async () => {
    const res = await request(app).put(`/api/styles/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.designer))
      .send({ status: 'approved' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/approval workflow/i);
  });

  test('F5 fixed — admin can still mark a style cancelled via PUT', async () => {
    const res = await request(app).put(`/api/styles/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.admin))
      .send({ status: 'cancelled' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
  });

  test('F10 fixed — viewer cannot submit a draft for approval', async () => {
    const res = await request(app)
      .post(`/api/approvals/${fix.styles.rejected._id}/submit`)
      .set(authHeader(fix.users.viewer))
      .send({});
    expect(res.status).toBe(403);
  });

  test('F6 fixed — unknown /api route returns 404 with JSON envelope', async () => {
    const res = await request(app).get('/api/no-such-thing');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('path', '/api/no-such-thing');
  });

  test('F8 fixed — ?token= is rejected on generic endpoints', async () => {
    const jwt = require('jsonwebtoken');
    const t = jwt.sign({ id: fix.users.admin._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    const res = await request(app).get(`/api/styles?token=${t}`);
    expect(res.status).toBe(401);
  });

  test('F8 fixed — ?token= still works on tech pack PDF (window.open exception)', async () => {
    const jwt = require('jsonwebtoken');
    const t = jwt.sign({ id: fix.users.admin._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    const res = await request(app).get(`/api/styles/${fix.styles.approved._id}/techpack?token=${t}`);
    // The controller may 200 / 404 depending on whether a PDF exists —
    // the key assertion is that auth passes (not 401).
    expect(res.status).not.toBe(401);
  });

  test('F11 fixed — /api/auth/me never returns password or __v', async () => {
    const res = await request(app).get('/api/auth/me').set(authHeader(fix.users.admin));
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty('password');
    expect(res.body).not.toHaveProperty('__v');
    expect(res.body).toHaveProperty('email');
    expect(res.body).toHaveProperty('role');
  });
});

describe('Negative HTTP shapes', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('Missing JWT → 401', async () => {
    const res = await request(app).get('/api/styles');
    expect(res.status).toBe(401);
  });

  test('Tampered JWT → 401', async () => {
    const res = await request(app).get('/api/styles').set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
  });

  test('Malformed JSON body → 400 (express.json error handler)', async () => {
    const res = await request(app)
      .post('/api/styles')
      .set(authHeader(fix.users.admin))
      .set('Content-Type', 'application/json')
      .send('{not json');
    expect([400, 500]).toContain(res.status);
  });
});
