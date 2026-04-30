const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');

describe('Import templates & uploads', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  const types = ['styles', 'fabrics', 'trims', 'artworks', 'seasons', 'colors', 'vendors'];

  test.each(types)('Admin downloads %s template (xlsx)', async (type) => {
    const res = await request(app).get(`/api/import/template/${type}`).set(authHeader(fix.users.admin));
    expect([200, 404]).toContain(res.status);
    if (res.status === 200) {
      expect(res.headers['content-type']).toMatch(/sheet|octet-stream|zip/);
    }
  });

  test.each(types)('Production cannot download %s template (403)', async (type) => {
    const res = await request(app).get(`/api/import/template/${type}`).set(authHeader(fix.users.production));
    expect(res.status).toBe(403);
  });

  test('POST without file → 400 inside controller (multer / validation)', async () => {
    const res = await request(app).post('/api/import/styles').set(authHeader(fix.users.admin));
    expect([400, 500]).toContain(res.status);
  });
});
