const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');
const User = require('../models/User');

describe('Auth', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  describe('POST /api/auth/login', () => {
    test('valid credentials → 200 with token', async () => {
      const res = await request(app).post('/api/auth/login')
        .send({ email: 'admin@ltdplm.com', password: 'admin123' });
      expect(res.status).toBe(200);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.email).toBe('admin@ltdplm.com');
    });

    test('wrong password → 401', async () => {
      const res = await request(app).post('/api/auth/login')
        .send({ email: 'admin@ltdplm.com', password: 'wrong' });
      expect(res.status).toBe(401);
    });

    test('unknown email → 401', async () => {
      const res = await request(app).post('/api/auth/login')
        .send({ email: 'nobody@x.com', password: 'x' });
      expect(res.status).toBe(401);
    });

    test('inactive user → 401', async () => {
      const u = await User.create({ name: 'Dis', email: 'dis@x.com', password: 'p12345', role: 'viewer', isActive: false });
      const res = await request(app).post('/api/auth/login').send({ email: 'dis@x.com', password: 'p12345' });
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/deactivated/i);
      await User.deleteOne({ _id: u._id });
    });
  });

  describe('GET /api/auth/me', () => {
    test('no token → 401', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });
    test('tampered token → 401', async () => {
      const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not.a.jwt');
      expect(res.status).toBe(401);
    });
    test('valid token → user', async () => {
      const res = await request(app).get('/api/auth/me').set(authHeader(fix.users.designer));
      expect(res.status).toBe(200);
      expect(res.body.role).toBe('designer');
    });
    test('F8 fixed — ?token= is not accepted on /api/auth/me', async () => {
      const jwt = require('jsonwebtoken');
      const t = jwt.sign({ id: fix.users.admin._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
      const res = await request(app).get(`/api/auth/me?token=${t}`);
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/register — F1 privilege escalation', () => {
    test('register with no role → defaults to viewer', async () => {
      const email = `new+${Date.now()}@x.com`;
      const res = await request(app).post('/api/auth/register')
        .send({ name: 'New', email, password: 'pw1234' });
      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('viewer');
    });

    test('F1 fixed: register ignores role=admin and falls back to viewer', async () => {
      const email = `evil+${Date.now()}@x.com`;
      const res = await request(app).post('/api/auth/register')
        .send({ name: 'Evil', email, password: 'pw1234', role: 'admin' });
      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('viewer');
    });

    test('duplicate email → 400', async () => {
      const res = await request(app).post('/api/auth/register')
        .send({ name: 'Dup', email: 'admin@ltdplm.com', password: 'pw1234' });
      expect(res.status).toBe(400);
    });
  });
});
