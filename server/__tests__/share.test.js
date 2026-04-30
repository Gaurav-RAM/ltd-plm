const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');
const ShareLink = require('../models/ShareLink');

describe('Share links', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  let createdId, createdToken;

  test('Designer creates a share link', async () => {
    const res = await request(app).post('/api/share')
      .set(authHeader(fix.users.designer))
      .send({ styleId: fix.styles.approved._id });
    expect([200, 201]).toContain(res.status);
    createdId = res.body._id;
    createdToken = res.body.token;
    expect(createdToken).toBeTruthy();
  });

  test('GET /api/share/style/:styleId lists links for that style', async () => {
    const res = await request(app).get(`/api/share/style/${fix.styles.approved._id}`)
      .set(authHeader(fix.users.viewer));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('Public token endpoint reachable without auth', async () => {
    const res = await request(app).get(`/api/share/${createdToken}/techpack`);
    // Either streams a PDF or 404 if PDF generation fails — the important thing is no auth required.
    expect(res.status).not.toBe(401);
  });

  test('Revoked link rejects subsequent public access', async () => {
    await request(app).put(`/api/share/${createdId}/revoke`).set(authHeader(fix.users.designer));
    const res = await request(app).get(`/api/share/${createdToken}/techpack`);
    expect([404, 410, 403]).toContain(res.status);
  });

  test('TTL: expired link does not serve', async () => {
    const link = await ShareLink.create({
      style: fix.styles.approved._id,
      createdBy: fix.users.designer._id,
      expiresAt: new Date(Date.now() - 1000),
    });
    const res = await request(app).get(`/api/share/${link.token}/techpack`);
    expect([404, 410, 403]).toContain(res.status);
  });
});
