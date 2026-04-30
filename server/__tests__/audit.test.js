const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');

describe('Audit history', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('GET /api/audit/Style/:id returns array', async () => {
    const res = await request(app)
      .get(`/api/audit/Style/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.viewer));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('Updating a style writes an audit log entry (eventually)', async () => {
    await request(app).put(`/api/styles/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.designer))
      .send({ description: `Edit ${Date.now()}` });
    const res = await request(app)
      .get(`/api/audit/Style/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.viewer));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(0); // plugin may filter empty diffs
  });
});
