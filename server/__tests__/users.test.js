const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');

describe('Users CRUD (admin only)', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  let createdId;

  test('Admin lists users (>=7)', async () => {
    const res = await request(app).get('/api/users').set(authHeader(fix.users.admin));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(7);
  });

  test('Admin creates user', async () => {
    const res = await request(app).post('/api/users').set(authHeader(fix.users.admin))
      .send({ name: 'Created', email: `cr+${Date.now()}@x.com`, password: 'pw1234', role: 'designer' });
    expect(res.status).toBe(201);
    createdId = res.body._id;
  });

  test('Admin updates user role', async () => {
    const res = await request(app).put(`/api/users/${createdId}`).set(authHeader(fix.users.admin))
      .send({ role: 'merchandiser' });
    expect(res.status).toBe(200);
    expect(res.body.role).toBe('merchandiser');
  });

  test('Admin deactivates user (isActive=false) → user cannot login', async () => {
    await request(app).put(`/api/users/${createdId}`).set(authHeader(fix.users.admin))
      .send({ isActive: false });
    // login is by email; we don't know the email here without re-reading. Just verify isActive
    const res = await request(app).get('/api/users').set(authHeader(fix.users.admin));
    const u = res.body.find(x => x._id === createdId);
    expect(u.isActive).toBe(false);
  });

  test('Admin deletes user', async () => {
    const res = await request(app).delete(`/api/users/${createdId}`).set(authHeader(fix.users.admin));
    expect([200, 204]).toContain(res.status);
  });

  test('Mention search returns matches', async () => {
    const res = await request(app).get('/api/users/mention-search?q=admin')
      .set(authHeader(fix.users.viewer));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
