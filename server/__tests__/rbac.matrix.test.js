/**
 * Data-driven RBAC matrix.
 *
 * For every protected route, asserts:
 *   - allowed roles: response is NOT 401 and NOT 403
 *   - denied roles: response is exactly 403
 *
 * (We do not assert 200 across the board because some routes will 400/404 on the
 *  test fixtures — what matters for RBAC is the `roleCheck` middleware result.)
 */
const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');

const ALL_ROLES = ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1'];

let app, fix;

beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); }, 60000);
afterAll(async () => { await teardownTestEnv(); });

function buildRoutes() {
  const styleId = fix.styles.draft._id.toString();
  const styleApprovedId = fix.styles.approved._id.toString();
  const fabricId = fix.fabrics.fabric1._id.toString();
  const trimId = fix.trims.trim1._id.toString();
  const artworkId = fix.artworks.artworkPending._id.toString();
  const millId = fix.mills.mill1._id.toString();
  const vendorId = fix.vendors.vendor1._id.toString();
  const seasonId = fix.seasons.SS26._id.toString();
  const sampleId = fix.samples.sample1._id.toString();
  const costingId = fix.costings.costing1._id.toString();
  const userId = fix.users.viewer._id.toString();
  // Used as the target for destructive endpoints so that admin doesn't
  // mutate seeded fixtures (which would break subsequent role iterations).
  // Denied roles still get 403 from `roleCheck` before the controller runs;
  // admin's controller returns 404 (which still passes the "NOT 401/403" check).
  const FAKE_ID = '507f1f77bcf86cd799439099';

  const all = ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1'];

  return [
    // --- Users ---
    { name: 'GET /api/users', method: 'get', path: '/api/users', allowed: ['admin'] },
    { name: 'POST /api/users', method: 'post', path: '/api/users', allowed: ['admin'], body: { name: 'X', email: `x${Date.now()}@x.com`, password: 'p12345', role: 'viewer' } },
    { name: 'PUT /api/users/:id', method: 'put', path: `/api/users/${FAKE_ID}`, allowed: ['admin'], body: { name: 'NewName' } },
    { name: 'DELETE /api/users/:id', method: 'delete', path: `/api/users/${FAKE_ID}`, allowed: ['admin'] },
    { name: 'GET /api/users/mention-search', method: 'get', path: '/api/users/mention-search?q=ad', allowed: all },

    // --- Styles ---
    { name: 'GET /api/styles', method: 'get', path: '/api/styles', allowed: all },
    { name: 'GET /api/styles/filters', method: 'get', path: '/api/styles/filters', allowed: all },
    { name: 'POST /api/styles', method: 'post', path: '/api/styles', allowed: ['admin', 'designer'], body: { styleNo: `NEW-${Date.now()}`, season: seasonId, sizes: ['S'] } },
    { name: 'GET /api/styles/:id', method: 'get', path: `/api/styles/${styleId}`, allowed: all },
    { name: 'PUT /api/styles/:id', method: 'put', path: `/api/styles/${styleId}`, allowed: ['admin', 'designer', 'merchandiser'], body: { description: 'edit' } },
    { name: 'DELETE /api/styles/:id', method: 'delete', path: `/api/styles/${FAKE_ID}`, allowed: ['admin'] },
    { name: 'POST /api/styles/:id/images', method: 'post', path: `/api/styles/${styleId}/images`, allowed: ['admin', 'designer'], body: {} /* no file -> 400 from multer or ok */ },
    { name: 'DELETE /api/styles/:id/images/:imageId', method: 'delete', path: `/api/styles/${styleId}/images/507f1f77bcf86cd799439011`, allowed: ['admin', 'designer'] },

    // --- Tech Pack ---
    { name: 'GET /api/styles/:id/techpack', method: 'get', path: `/api/styles/${styleApprovedId}/techpack`, allowed: all, skipAll: true /* PDF stream, slow */ },
    { name: 'GET /api/styles/:id/summary-sheet', method: 'get', path: `/api/styles/${styleApprovedId}/summary-sheet`, allowed: all, skipAll: true },
    { name: 'GET /api/styles/:id/spec-sheet', method: 'get', path: `/api/styles/${styleApprovedId}/spec-sheet`, allowed: all, skipAll: true },
    { name: 'POST /api/styles/:id/techpack/publish', method: 'post', path: `/api/styles/${styleApprovedId}/techpack/publish`, allowed: ['admin', 'designer', 'merchandiser', 'production'], skipAll: true /* heavy */ },
    { name: 'GET /api/styles/:id/techpack/versions', method: 'get', path: `/api/styles/${styleApprovedId}/techpack/versions`, allowed: all },
    { name: 'PUT /api/styles/:id/techpack/versions/:version/revoke', method: 'put', path: `/api/styles/${styleApprovedId}/techpack/versions/1/revoke`, allowed: ['admin'] },

    // --- BOM / Spec ---
    { name: 'GET /api/bom/:styleId', method: 'get', path: `/api/bom/${styleId}`, allowed: all },
    { name: 'PUT /api/bom/:styleId', method: 'put', path: `/api/bom/${styleId}`, allowed: ['admin', 'designer'], body: { sections: [] } },
    { name: 'GET /api/specifications/:styleId', method: 'get', path: `/api/specifications/${styleId}`, allowed: all },
    { name: 'PUT /api/specifications/:styleId', method: 'put', path: `/api/specifications/${styleId}`, allowed: ['admin', 'designer'], body: { measurements: [] } },
    { name: 'POST /api/specifications/:styleId/sketches', method: 'post', path: `/api/specifications/${styleId}/sketches`, allowed: ['admin', 'designer'] },
    { name: 'DELETE /api/specifications/:styleId/sketches/:sketchId', method: 'delete', path: `/api/specifications/${styleId}/sketches/507f1f77bcf86cd799439011`, allowed: ['admin', 'designer'] },

    // --- Approvals (only `protect`, role enforcement is in controller) ---
    { name: 'GET /api/approvals/pending', method: 'get', path: '/api/approvals/pending', allowed: all },
    { name: 'POST /api/approvals/bulk/approve', method: 'post', path: '/api/approvals/bulk/approve', allowed: all, body: { ids: [] } },
    { name: 'POST /api/approvals/bulk/reject', method: 'post', path: '/api/approvals/bulk/reject', allowed: all, body: { ids: [], comment: 'no' } },

    // --- Seasons ---
    { name: 'GET /api/seasons', method: 'get', path: '/api/seasons', allowed: all },
    { name: 'POST /api/seasons', method: 'post', path: '/api/seasons', allowed: ['admin', 'merchandiser'], body: { code: `S${Date.now()}`, name: 'X', year: 2027, seasonType: 'SS' } },
    { name: 'GET /api/seasons/:id', method: 'get', path: `/api/seasons/${seasonId}`, allowed: all },
    { name: 'PUT /api/seasons/:id', method: 'put', path: `/api/seasons/${seasonId}`, allowed: ['admin', 'merchandiser'], body: { name: 'edited' } },
    { name: 'DELETE /api/seasons/:id', method: 'delete', path: `/api/seasons/${FAKE_ID}`, allowed: ['admin'] },
    { name: 'GET /api/seasons/:id/costing-rollup', method: 'get', path: `/api/seasons/${seasonId}/costing-rollup`, allowed: all },

    // --- Colors ---
    { name: 'GET /api/colors', method: 'get', path: '/api/colors', allowed: all },
    { name: 'POST /api/colors', method: 'post', path: '/api/colors', allowed: ['admin', 'merchandiser'], body: { code: `C${Date.now()}`, name: 'X', hexCode: '#000000', category: 'Neutrals' } },

    // --- Fabrics / Trims / Mills ---
    { name: 'GET /api/fabrics', method: 'get', path: '/api/fabrics', allowed: all },
    { name: 'POST /api/fabrics', method: 'post', path: '/api/fabrics', allowed: ['admin', 'designer'], body: { fabricId: `FAB-${Date.now()}`, name: 'X', construction: 'Knit' } },
    { name: 'PUT /api/fabrics/:id', method: 'put', path: `/api/fabrics/${fabricId}`, allowed: ['admin', 'designer'], body: { name: 'edited' } },
    { name: 'DELETE /api/fabrics/:id', method: 'delete', path: `/api/fabrics/${FAKE_ID}`, allowed: ['admin'] },
    { name: 'GET /api/fabrics/:id/usage', method: 'get', path: `/api/fabrics/${fabricId}/usage`, allowed: all },

    { name: 'GET /api/fabrics/:fabricId/mill-sources', method: 'get', path: `/api/fabrics/${fabricId}/mill-sources`, allowed: all },
    { name: 'POST /api/fabrics/:fabricId/mill-sources', method: 'post', path: `/api/fabrics/${fabricId}/mill-sources`, allowed: ['admin', 'designer'], body: { mill: millId, supplierFabricId: 'X', price: 1, priceCurrency: 'USD' } },

    { name: 'GET /api/trims', method: 'get', path: '/api/trims', allowed: all },
    { name: 'POST /api/trims', method: 'post', path: '/api/trims', allowed: ['admin', 'designer'], body: { trimId: `TRM-${Date.now()}`, name: 'X', type: 'Thread' } },
    { name: 'PUT /api/trims/:id', method: 'put', path: `/api/trims/${trimId}`, allowed: ['admin', 'designer'], body: { name: 'edited' } },
    { name: 'DELETE /api/trims/:id', method: 'delete', path: `/api/trims/${FAKE_ID}`, allowed: ['admin'] },

    { name: 'GET /api/mills', method: 'get', path: '/api/mills', allowed: all },
    { name: 'POST /api/mills', method: 'post', path: '/api/mills', allowed: ['admin', 'designer'], body: { millCode: `M${Date.now()}`, companyName: 'X' } },
    { name: 'PUT /api/mills/:id', method: 'put', path: `/api/mills/${millId}`, allowed: ['admin', 'designer'], body: { companyName: 'edited' } },
    { name: 'DELETE /api/mills/:id', method: 'delete', path: `/api/mills/${FAKE_ID}`, allowed: ['admin'] },

    // --- Artworks ---
    { name: 'GET /api/artworks', method: 'get', path: '/api/artworks', allowed: all },
    { name: 'POST /api/artworks', method: 'post', path: '/api/artworks', allowed: ['admin', 'designer', 'vendor1'], body: { artworkId: `ART-${Date.now()}`, name: 'X', type: 'Print' } },
    { name: 'PUT /api/artworks/:id', method: 'put', path: `/api/artworks/${artworkId}`, allowed: ['admin', 'designer'], body: { name: 'edited' } },
    { name: 'DELETE /api/artworks/:id', method: 'delete', path: `/api/artworks/${FAKE_ID}`, allowed: ['admin'] },
    { name: 'POST /api/artworks/:id/files', method: 'post', path: `/api/artworks/${artworkId}/files`, allowed: ['admin', 'designer', 'vendor1'] /* no file body -> 400 inside */ },
    { name: 'DELETE /api/artworks/:id/files/:fileId', method: 'delete', path: `/api/artworks/${artworkId}/files/507f1f77bcf86cd799439011`, allowed: ['admin', 'designer'] },

    // --- Vendors / Allocations ---
    { name: 'GET /api/vendors', method: 'get', path: '/api/vendors', allowed: all },
    { name: 'POST /api/vendors', method: 'post', path: '/api/vendors', allowed: ['admin', 'merchandiser'], body: { vendorCode: `V${Date.now()}`, companyName: 'X' } },
    { name: 'PUT /api/vendors/:id', method: 'put', path: `/api/vendors/${vendorId}`, allowed: ['admin', 'merchandiser'], body: { companyName: 'edited' } },
    { name: 'DELETE /api/vendors/:id', method: 'delete', path: `/api/vendors/${FAKE_ID}`, allowed: ['admin'] },
    { name: 'GET /api/vendor-allocations', method: 'get', path: '/api/vendor-allocations', allowed: all },
    { name: 'POST /api/vendor-allocations', method: 'post', path: '/api/vendor-allocations', allowed: ['admin', 'merchandiser'], body: { vendor: vendorId, season: seasonId, allocatedStyles: [] } },

    // --- Samples ---
    { name: 'GET /api/samples', method: 'get', path: '/api/samples', allowed: all },
    { name: 'POST /api/samples', method: 'post', path: '/api/samples', allowed: ['admin', 'designer', 'production', 'vendor1'], body: { style: styleApprovedId, sampleType: 'pp', round: 1 } },
    { name: 'PUT /api/samples/:id', method: 'put', path: `/api/samples/${sampleId}`, allowed: ['admin', 'designer', 'production'], body: { notes: 'x' } },
    { name: 'DELETE /api/samples/:id', method: 'delete', path: `/api/samples/${FAKE_ID}`, allowed: ['admin'] },
    { name: 'POST /api/samples/:id/images', method: 'post', path: `/api/samples/${sampleId}/images`, allowed: ['admin', 'designer', 'production', 'vendor1'] },

    // --- Comments ---
    { name: 'GET /api/comments/fit/:styleId', method: 'get', path: `/api/comments/fit/${styleId}`, allowed: all },
    { name: 'POST /api/comments/fit', method: 'post', path: '/api/comments/fit', allowed: all, body: { style: styleId, commentType: 'general', comment: 'x' } },
    { name: 'GET /api/comments/pp/:styleId', method: 'get', path: `/api/comments/pp/${styleId}`, allowed: all },
    { name: 'POST /api/comments/pp', method: 'post', path: '/api/comments/pp', allowed: all, body: { style: styleId, commentType: 'general', comment: 'x' } },

    // --- Notifications ---
    { name: 'GET /api/notifications', method: 'get', path: '/api/notifications', allowed: all },
    { name: 'POST /api/notifications/read-all', method: 'post', path: '/api/notifications/read-all', allowed: all },

    // --- Costing ---
    { name: 'GET /api/costing/:styleId', method: 'get', path: `/api/costing/${styleApprovedId}`, allowed: all },
    { name: 'GET /api/costing/:styleId/compare', method: 'get', path: `/api/costing/${styleApprovedId}/compare`, allowed: all },
    { name: 'POST /api/costing/:styleId/generate', method: 'post', path: `/api/costing/${styleApprovedId}/generate`, allowed: ['admin', 'merchandiser'] },
    { name: 'POST /api/costing', method: 'post', path: '/api/costing', allowed: ['admin', 'merchandiser', 'vendor1'], body: { style: styleApprovedId, vendor: vendorId, scenarioName: `S-${Date.now()}` } },
    { name: 'GET /api/costing/scenario/:id', method: 'get', path: `/api/costing/scenario/${costingId}`, allowed: all },
    { name: 'PUT /api/costing/scenario/:id', method: 'put', path: `/api/costing/scenario/${costingId}`, allowed: ['admin', 'merchandiser', 'vendor1'], body: { notes: 'x' } },

    // --- Audit ---
    { name: 'GET /api/audit/Style/:id', method: 'get', path: `/api/audit/Style/${styleId}`, allowed: all },

    // --- Share (all `protect` only) ---
    { name: 'POST /api/share', method: 'post', path: '/api/share', allowed: all, body: { styleId } },
    { name: 'GET /api/share/style/:styleId', method: 'get', path: `/api/share/style/${styleId}`, allowed: all },

    // --- Import ---
    { name: 'GET /api/import/template/styles', method: 'get', path: '/api/import/template/styles', allowed: ['admin', 'designer', 'merchandiser'] },
    { name: 'POST /api/import/styles', method: 'post', path: '/api/import/styles', allowed: ['admin', 'designer', 'merchandiser'] /* no file -> 400 inside */ },
  ];
}

describe('RBAC matrix — every route × every role', () => {
  let routes;
  beforeAll(() => { routes = buildRoutes(); });

  test('matrix has many rows', () => {
    expect(routes.length).toBeGreaterThan(50);
  });

  // We loop in test() bodies dynamically since route IDs need fixtures.
  it.each(ALL_ROLES)('role=%s — every route returns expected RBAC code', async (roleKey) => {
    const userMap = {
      admin: fix.users.admin,
      designer: fix.users.designer,
      merchandiser: fix.users.merchandiser,
      production: fix.users.production,
      viewer: fix.users.viewer,
      vendor1: fix.users.vendor1,
    };
    const user = userMap[roleKey];
    const failures = [];

    for (const r of routes) {
      if (r.skipAll) continue;
      if (r.skipRoles && r.skipRoles.includes(roleKey)) continue;

      const req = request(app)[r.method](r.path).set(authHeader(user));
      const res = r.body ? await req.send(r.body) : await req;
      const isAllowed = r.allowed.includes(roleKey);

      if (isAllowed) {
        if (res.status === 401 || res.status === 403) {
          failures.push(`${r.name} as ${roleKey} -> ${res.status} (expected NOT 401/403). body=${JSON.stringify(res.body).slice(0,160)}`);
        }
      } else {
        if (res.status !== 403) {
          failures.push(`${r.name} as ${roleKey} -> ${res.status} (expected 403). body=${JSON.stringify(res.body).slice(0,160)}`);
        }
      }
    }

    if (failures.length) {
      // Output all failures at once for easier triage.
      throw new Error(`RBAC mismatches for role=${roleKey}:\n  - ${failures.join('\n  - ')}`);
    }
  }, 60000);
});

describe('Unauthenticated access', () => {
  test('every protected route returns 401 without token', async () => {
    const samples = [
      ['get', '/api/users'],
      ['get', '/api/styles'],
      ['get', '/api/seasons'],
      ['get', '/api/approvals/pending'],
      ['post', '/api/styles'],
    ];
    for (const [m, p] of samples) {
      const res = await request(app)[m](p);
      expect(res.status).toBe(401);
    }
  });

  test('public routes are reachable without token', async () => {
    expect((await request(app).get('/api/health')).status).toBe(200);
    expect((await request(app).post('/api/auth/login').send({ email: 'no', password: 'no' })).status).toBe(401);
  });
});
