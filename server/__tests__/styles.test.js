const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');

describe('Styles', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('GET /api/styles → paginated list', async () => {
    const res = await request(app).get('/api/styles').set(authHeader(fix.users.viewer));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.styles)).toBe(true);
    expect(res.body.total).toBeGreaterThanOrEqual(6);
  });

  test('GET /api/styles/:id → single style', async () => {
    const res = await request(app).get(`/api/styles/${fix.styles.draft._id}`).set(authHeader(fix.users.viewer));
    expect(res.status).toBe(200);
    expect(res.body.styleNo).toBe('TST-DRAFT');
  });

  test('GET /api/styles/:id with bad id → 404 or 500', async () => {
    const res = await request(app).get('/api/styles/507f1f77bcf86cd799439099').set(authHeader(fix.users.admin));
    expect([404, 500]).toContain(res.status);
  });

  test('POST /api/styles by designer creates draft style', async () => {
    const res = await request(app).post('/api/styles')
      .set(authHeader(fix.users.designer))
      .send({ styleNo: `NEW-${Date.now()}`, season: fix.seasons.SS26._id.toString(), sizes: ['S', 'M'] });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('draft');
  });

  test('POST /api/styles with duplicate styleNo → error', async () => {
    const res = await request(app).post('/api/styles')
      .set(authHeader(fix.users.admin))
      .send({ styleNo: 'TST-DRAFT', season: fix.seasons.SS26._id.toString(), sizes: ['S'] });
    expect([400, 500]).toContain(res.status);
  });

  test('PUT /api/styles/:id by designer updates description', async () => {
    const res = await request(app).put(`/api/styles/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.designer))
      .send({ description: 'Updated by designer' });
    expect(res.status).toBe(200);
    expect(res.body.description).toBe('Updated by designer');
  });

  test('F5 fixed: PUT /api/styles/:id rejects status=approved (use approval workflow)', async () => {
    const res = await request(app).put(`/api/styles/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.admin))
      .send({ status: 'approved' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/approval workflow/i);
  });

  test('GET /api/styles/filters returns filter options', async () => {
    const res = await request(app).get('/api/styles/filters').set(authHeader(fix.users.viewer));
    expect(res.status).toBe(200);
    expect(typeof res.body).toBe('object');
  });
});
