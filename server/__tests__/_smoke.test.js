const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');

describe('Smoke', () => {
  let app, fixtures;
  beforeAll(async () => { ({ app, fixtures } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('GET /api/health -> 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('POST /api/auth/login as admin -> token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@ltdplm.com', password: 'admin123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  test('GET /api/auth/me with bearer -> own user', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set(authHeader(fixtures.users.admin));
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('admin@ltdplm.com');
  });
});
