const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');

describe('BOM and Specification', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('GET /api/bom/:styleId returns BOM (creates if missing)', async () => {
    const res = await request(app).get(`/api/bom/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.viewer));
    expect(res.status).toBe(200);
    expect(res.body.styleId).toBe(String(fix.styles.draft._id));
  });

  test('PUT /api/bom by designer updates sections', async () => {
    const res = await request(app).put(`/api/bom/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.designer))
      .send({
        sections: [{
          sectionName: 'Fabric',
          items: [{ itemNo: 1, description: 'Jersey', qty: 1.2, unit: 'm' }],
        }],
        makeNotes: ['Use OEKO-TEX certified mill'],
      });
    expect(res.status).toBe(200);
    expect(res.body.sections.length).toBe(1);
    expect(res.body.sections[0].items[0].itemNo).toBe(1);
  });

  test('GET /api/specifications/:styleId returns spec', async () => {
    const res = await request(app).get(`/api/specifications/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.viewer));
    expect(res.status).toBe(200);
    expect(res.body.styleId).toBe(String(fix.styles.draft._id));
  });

  test('PUT /api/specifications updates measurements', async () => {
    const res = await request(app).put(`/api/specifications/${fix.styles.draft._id}`)
      .set(authHeader(fix.users.designer))
      .send({
        measurements: [{
          pom: 'Chest', description: 'flat',
          tolerancePlus: 1, toleranceMinus: 1,
          values: [{ size: 'S', value: 50 }],
        }],
      });
    expect(res.status).toBe(200);
    expect(res.body.measurements.length).toBe(1);
  });
});
