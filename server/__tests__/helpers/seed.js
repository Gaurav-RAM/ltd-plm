const User = require('../../models/User');
const Season = require('../../models/Season');
const Vendor = require('../../models/Vendor');
const VendorAllocation = require('../../models/VendorAllocation');
const Style = require('../../models/Style');
const BOM = require('../../models/BOM');
const Specification = require('../../models/Specification');
const Sample = require('../../models/Sample');
const Mill = require('../../models/Mill');
const Fabric = require('../../models/Fabric');
const FabricMillSource = require('../../models/FabricMillSource');
const Trim = require('../../models/Trim');
const Artwork = require('../../models/Artwork');
const Color = require('../../models/Color');
const CostingScenario = require('../../models/CostingScenario');
const Approval = require('../../models/Approval');

async function seedFixtures() {
  // Users — one per role + 2 vendors
  const usersData = [
    { name: 'Admin', email: 'admin@ltdplm.com', password: 'admin123', role: 'admin' },
    { name: 'Designer', email: 'designer@ltdplm.com', password: 'designer123', role: 'designer' },
    { name: 'Merch', email: 'merch@ltdplm.com', password: 'merch123', role: 'merchandiser' },
    { name: 'Production', email: 'production@ltdplm.com', password: 'production123', role: 'production' },
    { name: 'Viewer', email: 'viewer@ltdplm.com', password: 'viewer123', role: 'viewer' },
    { name: 'Vendor1', email: 'vendor1@ltdplm.com', password: 'vendor123', role: 'vendor' },
    { name: 'Vendor2', email: 'vendor2@ltdplm.com', password: 'vendor123', role: 'vendor' },
  ];
  const users = {};
  for (const u of usersData) {
    const doc = await User.create(u);
    users[u.role + (u.email.includes('vendor2') ? '2' : '')] = doc;
  }
  // map for clarity
  const admin = users.admin;
  const designer = users.designer;
  const merch = users.merchandiser;
  const production = users.production;
  const viewer = users.viewer;
  const vendor1User = users.vendor;
  const vendor2User = users.vendor2;

  // Seasons
  const seasonSS26 = await Season.create({
    code: 'SS26', name: 'Spring/Summer 2026', year: 2026, seasonType: 'SS', status: 'active',
    startDate: new Date('2026-01-15'), endDate: new Date('2026-06-30'),
    collections: [{ name: 'Mainline', description: 'Core' }],
  });
  const seasonAW26 = await Season.create({
    code: 'AW26', name: 'Autumn/Winter 2026', year: 2026, seasonType: 'AW', status: 'planning',
    startDate: new Date('2026-07-01'), endDate: new Date('2026-12-31'),
    collections: [{ name: 'Mainline', description: 'Core' }],
  });

  // Mills
  const mill1 = await Mill.create({
    millCode: 'MILL-001', companyName: 'Goldtex Mills', email: 'mill@goldtex.com',
    address: { city: 'Shanghai', country: 'China' }, status: 'active',
  });

  // Fabric + alt mill source
  const fabric1 = await Fabric.create({
    fabricId: 'FAB-KNT-001', name: 'Single Jersey', construction: 'Knit',
    fiberContent: '100% Cotton', primaryMill: mill1._id, status: 'approved',
  });
  await FabricMillSource.create({
    fabric: fabric1._id, mill: mill1._id, supplierFabricId: 'GTX-A1',
    price: 2.5, priceCurrency: 'USD', status: 'active',
  });

  // Trim
  const trim1 = await Trim.create({
    trimId: 'TRM-THR-001', name: 'Sewing Thread', type: 'Thread', status: 'approved',
  });

  // Artworks (one per vendor for IDOR test)
  const artworkV1 = await Artwork.create({
    artworkId: 'ART-V1', name: 'Vendor1 Art', type: 'Print', status: 'pending',
    season: seasonSS26._id,
  });
  const artworkPending = await Artwork.create({
    artworkId: 'ART-PEN', name: 'Pending Print', type: 'Print', status: 'pending',
    season: seasonSS26._id,
  });

  // Vendors (linked to vendor users)
  const vendor1 = await Vendor.create({
    vendorCode: 'VND-0001', companyName: 'Goldtex Garments', email: 'g@g.com',
    status: 'active', portalUserId: vendor1User._id,
  });
  const vendor2 = await Vendor.create({
    vendorCode: 'VND-0002', companyName: 'Pacific Apparel', email: 'p@p.com',
    status: 'active', portalUserId: vendor2User._id,
  });
  vendor1User.vendorId = vendor1._id; await vendor1User.save();
  vendor2User.vendorId = vendor2._id; await vendor2User.save();

  // Vendor-scoped artworks
  const artworkOwnedByV1 = await Artwork.create({
    artworkId: 'ART-V1-OWN', name: 'V1 owned', type: 'Print', status: 'pending',
    season: seasonSS26._id, vendor: vendor1._id, submittedByVendor: true,
  });
  const artworkOwnedByV2 = await Artwork.create({
    artworkId: 'ART-V2-OWN', name: 'V2 owned', type: 'Print', status: 'pending',
    season: seasonSS26._id, vendor: vendor2._id, submittedByVendor: true,
  });

  // Color
  await Color.create({
    code: 'COL-WHT', name: 'White', hexCode: '#FFFFFF', category: 'Whites', status: 'active',
  });

  // Styles — one per status to cover transitions
  const baseStyle = (overrides) => ({
    styleNo: overrides.styleNo,
    description: overrides.description || 'Test Style',
    season: seasonSS26._id,
    designer: 'Test Designer',
    sizes: ['S', 'M', 'L'],
    sellPrice: 10, retailPrice: 20,
    status: overrides.status || 'draft',
    createdBy: designer._id, updatedBy: designer._id,
    ...overrides,
  });
  const styleDraft = await Style.create(baseStyle({ styleNo: 'TST-DRAFT', status: 'draft' }));
  const styleDesignReview = await Style.create(baseStyle({ styleNo: 'TST-DESIGN', status: 'design_review' }));
  const styleProductionReview = await Style.create(baseStyle({ styleNo: 'TST-PROD', status: 'production_review' }));
  const styleFinalApproval = await Style.create(baseStyle({ styleNo: 'TST-FINAL', status: 'final_approval' }));
  const styleApproved = await Style.create(baseStyle({ styleNo: 'TST-APP', status: 'approved' }));
  const styleRejected = await Style.create(baseStyle({ styleNo: 'TST-REJ', status: 'rejected' }));

  // Approval records to back the in-flight statuses
  const approvalDesign = await Approval.create({
    styleId: styleDesignReview._id, approvalType: 'style', currentStage: 'design_review',
    submittedBy: designer._id,
    history: [{ stage: 'design_review', action: 'submitted', by: designer._id }],
  });
  const approvalProd = await Approval.create({
    styleId: styleProductionReview._id, approvalType: 'style', currentStage: 'production_review',
    submittedBy: designer._id,
    history: [
      { stage: 'design_review', action: 'submitted', by: designer._id },
      { stage: 'design_review', action: 'approved', by: designer._id },
    ],
  });
  const approvalFinal = await Approval.create({
    styleId: styleFinalApproval._id, approvalType: 'style', currentStage: 'final_approval',
    submittedBy: designer._id,
    history: [
      { stage: 'design_review', action: 'submitted', by: designer._id },
      { stage: 'design_review', action: 'approved', by: designer._id },
      { stage: 'production_review', action: 'approved', by: production._id },
    ],
  });
  const approvalRej = await Approval.create({
    styleId: styleRejected._id, approvalType: 'style', currentStage: 'design_review',
    submittedBy: designer._id,
    history: [
      { stage: 'design_review', action: 'submitted', by: designer._id },
      { stage: 'design_review', action: 'rejected', by: designer._id, comment: 'Try again' },
    ],
  });

  // BOM and Spec for the draft style (for nested route tests)
  await BOM.create({ styleId: styleDraft._id, sections: [] });
  await Specification.create({ styleId: styleDraft._id, measurements: [], sketches: [], createdBy: designer._id });

  // Vendor allocation: vendor1 allocated to styleApproved
  await VendorAllocation.create({
    vendor: vendor1._id, season: seasonSS26._id,
    allocatedStyles: [styleApproved._id], status: 'confirmed',
  });

  // Sample seeded for sample tests
  const sample1 = await Sample.create({
    style: styleApproved._id, sampleType: 'fit', round: 1, status: 'in_review',
    requestedBy: designer._id,
  });

  // Costing scenario for export tests
  const costing1 = await CostingScenario.create({
    style: styleApproved._id, vendor: vendor1._id, scenarioName: 'Quote A',
    lineItems: [{ category: 'Fabric', description: 'Jersey', unitCost: 2.5, quantity: 1.2, total: 3 }],
    fabricCost: 3, trimCost: 0.5, cmtCost: 5, otherCost: 0, totalCost: 8.5,
    status: 'submitted',
  });

  return {
    users: { admin, designer, merchandiser: merch, production, viewer, vendor1: vendor1User, vendor2: vendor2User },
    seasons: { SS26: seasonSS26, AW26: seasonAW26 },
    vendors: { vendor1, vendor2 },
    mills: { mill1 },
    fabrics: { fabric1 },
    trims: { trim1 },
    artworks: { artworkV1, artworkPending, artworkOwnedByV1, artworkOwnedByV2 },
    styles: {
      draft: styleDraft,
      designReview: styleDesignReview,
      productionReview: styleProductionReview,
      finalApproval: styleFinalApproval,
      approved: styleApproved,
      rejected: styleRejected,
    },
    approvals: { design: approvalDesign, prod: approvalProd, final: approvalFinal, rej: approvalRej },
    samples: { sample1 },
    costings: { costing1 },
  };
}

module.exports = { seedFixtures };
