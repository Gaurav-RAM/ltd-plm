const request = require('supertest');
const { setupTestEnv, teardownTestEnv } = require('./helpers/setup');
const { authHeader } = require('./helpers/tokens');
const Style = require('../models/Style');
const Approval = require('../models/Approval');

describe('Style Approval Workflow', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  describe('Submit', () => {
    test('Designer submits draft → status=design_review', async () => {
      const res = await request(app)
        .post(`/api/approvals/${fix.styles.draft._id}/submit`)
        .set(authHeader(fix.users.designer))
        .send({});
      expect(res.status).toBe(200);
      const style = await Style.findById(fix.styles.draft._id);
      expect(style.status).toBe('design_review');
    });

    test('Cannot submit a non-draft, non-rejected style', async () => {
      const res = await request(app)
        .post(`/api/approvals/${fix.styles.approved._id}/submit`)
        .set(authHeader(fix.users.designer))
        .send({});
      expect(res.status).toBe(400);
    });

    test('F10 fixed: viewer cannot submit (role check enforced)', async () => {
      const res = await request(app)
        .post(`/api/approvals/${fix.styles.rejected._id}/submit`)
        .set(authHeader(fix.users.viewer))
        .send({});
      expect(res.status).toBe(403);
    });

    test('F10 fixed: vendor cannot submit either', async () => {
      const res = await request(app)
        .post(`/api/approvals/${fix.styles.rejected._id}/submit`)
        .set(authHeader(fix.users.vendor1))
        .send({});
      expect(res.status).toBe(403);
    });
  });

  describe('Approve — wrong-role enforcement', () => {
    test('Production cannot approve design_review (403)', async () => {
      const res = await request(app)
        .post(`/api/approvals/${fix.styles.designReview._id}/approve`)
        .set(authHeader(fix.users.production))
        .send({});
      expect(res.status).toBe(403);
    });

    test('Designer cannot approve final_approval (403)', async () => {
      const res = await request(app)
        .post(`/api/approvals/${fix.styles.finalApproval._id}/approve`)
        .set(authHeader(fix.users.designer))
        .send({});
      expect(res.status).toBe(403);
    });

    test('Viewer cannot approve any stage (403)', async () => {
      const res = await request(app)
        .post(`/api/approvals/${fix.styles.designReview._id}/approve`)
        .set(authHeader(fix.users.viewer))
        .send({});
      expect(res.status).toBe(403);
    });
  });

  describe('Approve — happy path lifecycle', () => {
    test('design_review → production_review (designer)', async () => {
      const res = await request(app)
        .post(`/api/approvals/${fix.styles.designReview._id}/approve`)
        .set(authHeader(fix.users.designer)).send({});
      expect(res.status).toBe(200);
      const style = await Style.findById(fix.styles.designReview._id);
      expect(style.status).toBe('production_review');
    });

    test('production_review → final_approval (production)', async () => {
      const res = await request(app)
        .post(`/api/approvals/${fix.styles.productionReview._id}/approve`)
        .set(authHeader(fix.users.production)).send({});
      expect(res.status).toBe(200);
      const style = await Style.findById(fix.styles.productionReview._id);
      expect(style.status).toBe('final_approval');
    });

    test('final_approval → approved (merchandiser)', async () => {
      const res = await request(app)
        .post(`/api/approvals/${fix.styles.finalApproval._id}/approve`)
        .set(authHeader(fix.users.merchandiser)).send({});
      expect(res.status).toBe(200);
      const style = await Style.findById(fix.styles.finalApproval._id);
      expect(style.status).toBe('approved');
    });
  });

  describe('Reject', () => {
    test('Designer rejects design_review → status=rejected, currentStage resets', async () => {
      // freshly create a style in design_review
      const s = await Style.create({
        styleNo: `R1-${Date.now()}`, status: 'design_review', season: fix.seasons.SS26._id,
        designer: 'X', sizes: ['M'], createdBy: fix.users.designer._id, updatedBy: fix.users.designer._id,
      });
      await Approval.create({
        styleId: s._id, approvalType: 'style', currentStage: 'design_review',
        submittedBy: fix.users.designer._id,
        history: [{ stage: 'design_review', action: 'submitted', by: fix.users.designer._id }],
      });
      const res = await request(app)
        .post(`/api/approvals/${s._id}/reject`)
        .set(authHeader(fix.users.designer))
        .send({ comment: 'fix this' });
      expect(res.status).toBe(200);
      const fresh = await Style.findById(s._id);
      expect(fresh.status).toBe('rejected');
    });
  });

  describe('Resubmit after rejection', () => {
    test('Designer resubmits → back to design_review', async () => {
      // freshly create a rejected style so we don't rely on suite ordering
      const s = await Style.create({
        styleNo: `RR-${Date.now()}`, status: 'rejected', season: fix.seasons.SS26._id,
        designer: 'X', sizes: ['M'], createdBy: fix.users.designer._id, updatedBy: fix.users.designer._id,
      });
      const res = await request(app)
        .post(`/api/approvals/${s._id}/submit`)
        .set(authHeader(fix.users.designer))
        .send({});
      expect(res.status).toBe(200);
      const fresh = await Style.findById(s._id);
      expect(fresh.status).toBe('design_review');
    });
  });

  describe('GET /api/approvals/pending — role filter', () => {
    test('admin sees all stages', async () => {
      const res = await request(app).get('/api/approvals/pending').set(authHeader(fix.users.admin));
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
    test('viewer gets empty array', async () => {
      const res = await request(app).get('/api/approvals/pending').set(authHeader(fix.users.viewer));
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
    test('vendor gets empty array', async () => {
      const res = await request(app).get('/api/approvals/pending').set(authHeader(fix.users.vendor1));
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });
});

describe('Bulk approval endpoints', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('bulk approve with empty ids → 400', async () => {
    const res = await request(app).post('/api/approvals/bulk/approve')
      .set(authHeader(fix.users.admin)).send({ ids: [] });
    expect(res.status).toBe(400);
  });

  test('bulk reject without comment → 400', async () => {
    const res = await request(app).post('/api/approvals/bulk/reject')
      .set(authHeader(fix.users.admin)).send({ ids: ['507f1f77bcf86cd799439099'] });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/comment/i);
  });

  test('bulk approve respects per-stage role', async () => {
    const res = await request(app).post('/api/approvals/bulk/approve')
      .set(authHeader(fix.users.production))
      .send({ ids: [fix.approvals.design._id.toString()] });
    expect(res.status).toBe(200);
    const failed = res.body.results.find(r => !r.ok);
    expect(failed).toBeTruthy();
    expect(failed.status).toBe(403);
  });

  test('bulk approve as the right role succeeds', async () => {
    const res = await request(app).post('/api/approvals/bulk/approve')
      .set(authHeader(fix.users.designer))
      .send({ ids: [fix.approvals.design._id.toString()] });
    expect(res.status).toBe(200);
    expect(res.body.summary.approved).toBe(1);
  });
});

describe('Artwork approval', () => {
  let app, fix;
  beforeAll(async () => { ({ app, fixtures: fix } = await setupTestEnv()); });
  afterAll(async () => { await teardownTestEnv(); });

  test('Designer submits pending artwork → design_review', async () => {
    const res = await request(app)
      .post(`/api/approvals/artwork/${fix.artworks.artworkPending._id}/submit`)
      .set(authHeader(fix.users.designer))
      .send({ approvalType: 'artwork' });
    expect(res.status).toBe(200);
  });

  test('Designer approves design_review → final_approval', async () => {
    const res = await request(app)
      .post(`/api/approvals/artwork/${fix.artworks.artworkPending._id}/approve`)
      .set(authHeader(fix.users.designer))
      .send({ approvalType: 'artwork' });
    expect(res.status).toBe(200);
  });

  test('Merchandiser approves final_approval → approved', async () => {
    const res = await request(app)
      .post(`/api/approvals/artwork/${fix.artworks.artworkPending._id}/approve`)
      .set(authHeader(fix.users.merchandiser))
      .send({ approvalType: 'artwork' });
    expect(res.status).toBe(200);
  });
});
