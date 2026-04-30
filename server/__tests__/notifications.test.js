const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');
const Notification = require('../models/Notification');

describe('Notifications', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('GET /api/notifications returns { items, unreadCount }', async () => {
    const res = await request(app).get('/api/notifications').set(authHeader(fix.users.admin));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(typeof res.body.unreadCount).toBe('number');
  });

  test('Posting a fit comment with mentions succeeds', async () => {
    const res = await request(app).post('/api/comments/fit')
      .set(authHeader(fix.users.designer))
      .send({
        style: fix.styles.draft._id,
        commentType: 'general',
        comment: 'Hey @Admin, please review',
      });
    expect([200, 201]).toContain(res.status);
  });

  test('Mark all read', async () => {
    const res = await request(app).post('/api/notifications/read-all')
      .set(authHeader(fix.users.admin));
    expect([200, 204]).toContain(res.status);
  });

  test('Cross-user isolation', async () => {
    const fakeId = new (require('mongoose')).Types.ObjectId();
    await Notification.create({
      user: fix.users.designer._id,
      type: 'mention', entityType: 'FitComment',
      entityId: fakeId, styleId: fix.styles.draft._id, commentId: fakeId,
      message: 'just for designer',
    });
    const adminList = await request(app).get('/api/notifications').set(authHeader(fix.users.admin));
    const designerList = await request(app).get('/api/notifications').set(authHeader(fix.users.designer));
    const designerIds = designerList.body.items.map(n => n._id);
    const adminIds = adminList.body.items.map(n => n._id);
    const overlap = designerIds.filter(id => adminIds.includes(id));
    expect(overlap.length).toBe(0);
  });
});
