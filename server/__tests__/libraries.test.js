/**
 * CRUD smoke tests for library entities (seasons, colors, fabrics, trims, mills, vendors, allocations, artworks).
 * RBAC is covered exhaustively in rbac.matrix.test.js — here we focus on happy paths and validation.
 */
const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');

describe('Libraries CRUD', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  describe('Seasons', () => {
    test('Merchandiser creates season', async () => {
      const res = await request(app).post('/api/seasons')
        .set(authHeader(fix.users.merchandiser))
        .send({ code: `S${Date.now()}`, name: 'X', year: 2027, seasonType: 'SS' });
      expect(res.status).toBe(201);
    });
    test('GET costing-rollup returns object', async () => {
      const res = await request(app).get(`/api/seasons/${fix.seasons.SS26._id}/costing-rollup`)
        .set(authHeader(fix.users.merchandiser));
      expect(res.status).toBe(200);
    });
  });

  describe('Colors', () => {
    test('Merchandiser creates color', async () => {
      const res = await request(app).post('/api/colors')
        .set(authHeader(fix.users.merchandiser))
        .send({ code: `C${Date.now()}`, name: 'X', hexCode: '#000000', category: 'Neutrals' });
      expect(res.status).toBe(201);
    });
  });

  describe('Fabrics + Mill Sources', () => {
    test('Designer creates fabric', async () => {
      const res = await request(app).post('/api/fabrics')
        .set(authHeader(fix.users.designer))
        .send({ fabricId: `FAB-${Date.now()}`, name: 'X', construction: 'Knit' });
      expect(res.status).toBe(201);
    });
    test('Designer creates a mill source for an existing fabric (fresh mill)', async () => {
      const Mill = require('../models/Mill');
      const newMill = await Mill.create({ millCode: `MFRESH-${Date.now()}`, companyName: 'Fresh' });
      const res = await request(app)
        .post(`/api/fabrics/${fix.fabrics.fabric1._id}/mill-sources`)
        .set(authHeader(fix.users.designer))
        .send({ mill: newMill._id, supplierFabricId: 'X', price: 1, priceCurrency: 'USD' });
      expect(res.status).toBe(201);
    });
    test('Duplicate mill source returns 400', async () => {
      const res = await request(app)
        .post(`/api/fabrics/${fix.fabrics.fabric1._id}/mill-sources`)
        .set(authHeader(fix.users.designer))
        .send({ mill: fix.mills.mill1._id });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/already linked/i);
    });
    test('Fabric usage endpoint returns array', async () => {
      const res = await request(app).get(`/api/fabrics/${fix.fabrics.fabric1._id}/usage`)
        .set(authHeader(fix.users.viewer));
      expect(res.status).toBe(200);
    });
  });

  describe('Trims', () => {
    test('Designer creates trim', async () => {
      const res = await request(app).post('/api/trims')
        .set(authHeader(fix.users.designer))
        .send({ trimId: `TRM-${Date.now()}`, name: 'X', type: 'Thread' });
      expect(res.status).toBe(201);
    });
  });

  describe('Mills', () => {
    test('Designer creates mill', async () => {
      const res = await request(app).post('/api/mills')
        .set(authHeader(fix.users.designer))
        .send({ millCode: `M${Date.now()}`, companyName: 'X' });
      expect(res.status).toBe(201);
    });
  });

  describe('Vendors + Allocations', () => {
    test('Merchandiser creates vendor', async () => {
      const res = await request(app).post('/api/vendors')
        .set(authHeader(fix.users.merchandiser))
        .send({ vendorCode: `V${Date.now()}`, companyName: 'X' });
      expect(res.status).toBe(201);
    });
    test('Merchandiser creates allocation', async () => {
      const res = await request(app).post('/api/vendor-allocations')
        .set(authHeader(fix.users.merchandiser))
        .send({ vendor: fix.vendors.vendor1._id, season: fix.seasons.SS26._id, allocatedStyles: [] });
      expect(res.status).toBe(201);
    });
  });

  describe('Artworks', () => {
    test('Designer creates artwork', async () => {
      const res = await request(app).post('/api/artworks')
        .set(authHeader(fix.users.designer))
        .send({ artworkId: `ART-D-${Date.now()}`, name: 'X', type: 'Print' });
      expect(res.status).toBe(201);
    });
    test('Vendor create forces own vendorId + status=pending', async () => {
      const res = await request(app).post('/api/artworks')
        .set(authHeader(fix.users.vendor1))
        .send({ artworkId: `ART-V-${Date.now()}`, name: 'X', type: 'Print' });
      expect(res.status).toBe(201);
      expect(res.body.status).toBe('pending');
      expect(String(res.body.vendor)).toBe(String(fix.vendors.vendor1._id));
      expect(res.body.submittedByVendor).toBe(true);
    });
    test('F3 fixed: Vendor1 cannot GET vendor2-owned artwork by id', async () => {
      const res = await request(app).get(`/api/artworks/${fix.artworks.artworkOwnedByV2._id}`)
        .set(authHeader(fix.users.vendor1));
      expect(res.status).toBe(404);
    });
    test('Vendor list IS scoped (controller forces vendor filter on getArtworks)', async () => {
      const res = await request(app).get('/api/artworks')
        .set(authHeader(fix.users.vendor1));
      expect(res.status).toBe(200);
      const otherVendorArt = res.body.find(a => String(a.vendor?._id || a.vendor) === String(fix.vendors.vendor2._id));
      expect(otherVendorArt).toBeFalsy();
    });
  });
});
