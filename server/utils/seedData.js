require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Season = require('../models/Season');
const Fabric = require('../models/Fabric');
const Trim = require('../models/Trim');
const Artwork = require('../models/Artwork');
const Vendor = require('../models/Vendor');
const Style = require('../models/Style');
const BOM = require('../models/BOM');
const Specification = require('../models/Specification');
const VendorAllocation = require('../models/VendorAllocation');
const Sample = require('../models/Sample');
const FitComment = require('../models/FitComment');
const PPComment = require('../models/PPComment');
const CostingScenario = require('../models/CostingScenario');
const Approval = require('../models/Approval');
const Color = require('../models/Color');
const Mill = require('../models/Mill');
const FabricMillSource = require('../models/FabricMillSource');

const log = (msg) => console.log(`  ✓ ${msg}`);

async function upsert(Model, uniqueField, data) {
  const existing = await Model.findOne({ [uniqueField]: data[uniqueField] });
  if (existing) return existing;
  const doc = await Model.create(data);
  log(`${Model.modelName}: ${data[uniqueField]}`);
  return doc;
}

async function seed() {
  await connectDB();
  console.log('\n🌱 Starting seed...\n');

  // ─── USERS ────────────────────────────────────────────
  console.log('👤 Users');
  const usersData = [
    { name: 'Admin User', email: 'admin@ltdplm.com', password: 'admin123', role: 'admin' },
    { name: 'Katy Beeson', email: 'designer@ltdplm.com', password: 'designer123', role: 'designer' },
    { name: 'Sarah Mitchell', email: 'merch@ltdplm.com', password: 'merch123', role: 'merchandiser' },
    { name: 'James Taylor', email: 'production@ltdplm.com', password: 'production123', role: 'production' },
    { name: 'Alex Viewer', email: 'viewer@ltdplm.com', password: 'viewer123', role: 'viewer' },
    { name: 'Chen Wei (Goldtex)', email: 'vendor1@ltdplm.com', password: 'vendor123', role: 'vendor' },
    { name: 'Anya Sharma (Pacific)', email: 'vendor2@ltdplm.com', password: 'vendor123', role: 'vendor' },
  ];
  const users = {};
  for (const u of usersData) {
    const doc = await upsert(User, 'email', u);
    users[u.role + (u.email.includes('vendor2') ? '2' : '')] = doc;
  }
  const admin = users.admin;
  const designer = users.designer;
  const merch = users.merchandiser;
  const production = users.production;
  const vendorUser1 = users.vendor;
  const vendorUser2 = users.vendor2;

  // ─── SEASONS ──────────────────────────────────────────
  console.log('\n📅 Seasons');
  const seasonsData = [
    { code: 'SS25', name: 'Spring/Summer 2025', year: 2025, seasonType: 'SS', status: 'archived',
      startDate: new Date('2025-01-15'), endDate: new Date('2025-06-30'),
      collections: [{ name: 'Mainline', description: 'Core collection' }] },
    { code: 'AW25', name: 'Autumn/Winter 2025', year: 2025, seasonType: 'AW', status: 'archived',
      startDate: new Date('2025-07-01'), endDate: new Date('2025-12-31'),
      collections: [{ name: 'Mainline', description: 'Core collection' }, { name: 'Premium', description: 'Premium outerwear range' }] },
    { code: 'SS26', name: 'Spring/Summer 2026', year: 2026, seasonType: 'SS', status: 'active',
      startDate: new Date('2026-01-15'), endDate: new Date('2026-06-30'),
      collections: [{ name: 'Mainline', description: 'Core collection' }, { name: 'Diffusion', description: 'Value-driven secondary line' }, { name: 'Collab', description: 'Artist collaboration capsule' }] },
    { code: 'AW26', name: 'Autumn/Winter 2026', year: 2026, seasonType: 'AW', status: 'planning',
      startDate: new Date('2026-07-01'), endDate: new Date('2026-12-31'),
      collections: [{ name: 'Mainline', description: 'Core collection' }, { name: 'Premium', description: 'Premium range' }, { name: 'Active', description: 'Performance outdoor line' }] },
    { code: 'RES27', name: 'Resort 2027', year: 2027, seasonType: 'Resort', status: 'planning',
      startDate: new Date('2026-11-01'), endDate: new Date('2027-02-28'),
      collections: [{ name: 'Resort', description: 'Holiday & travel capsule' }] },
  ];
  const seasons = {};
  for (const s of seasonsData) {
    seasons[s.code] = await upsert(Season, 'code', s);
  }

  // ─── MILLS ──────────────────────────────────────────
  console.log('\n🏭 Mills');
  const millsData = [
    { millCode: 'MILL-001', companyName: 'Goldtex Mills', contactPerson: 'Chen Wei', email: 'mill@goldtex.com', phone: '+86 21 5555 7777',
      address: { street: '88 Textiles Road', city: 'Shanghai', country: 'China' },
      capabilities: ['Knit', 'Woven', 'Non-Woven', 'Dyeing'], certifications: ['OEKO-TEX', 'GOTS', 'ISO 9001'],
      rating: 4, status: 'active' },
    { millCode: 'MILL-002', companyName: 'Pacific Textiles', contactPerson: 'Anya Sharma', email: 'mill@pacifictextiles.com', phone: '+91 44 2222 4444',
      address: { street: '15 Textile Park', city: 'Chennai', country: 'India' },
      capabilities: ['Knit', 'Woven', 'Dyeing', 'Printing'], certifications: ['GOTS', 'OEKO-TEX', 'SA8000'],
      rating: 4, status: 'active' },
    { millCode: 'MILL-003', companyName: 'EuroWeave Srl', contactPerson: 'Marco Bianchi', email: 'marco@euroweave.it', phone: '+39 02 8888 2222',
      address: { street: 'Via Tessile 10', city: 'Como', country: 'Italy' },
      capabilities: ['Woven', 'Printing'], certifications: ['OEKO-TEX', 'ISO 14001'],
      rating: 5, status: 'active' },
  ];
  const millDocs = {};
  for (const m of millsData) {
    millDocs[m.millCode] = await upsert(Mill, 'millCode', m);
  }

  // ─── FABRICS ──────────────────────────────────────────
  console.log('\n🧵 Fabrics');
  const fabricsData = [
    { fabricId: 'FAB-KNT-001', supplierFabricId: 'GTX-SJ-160', name: 'Single Jersey 160gsm', construction: 'Knit', fiberContent: '100% Organic Cotton', weightGSM: 160, yarnCount: '30/1 Ne', finish: 'Bio-wash', stretchPercent: 5, cuttableWidth: '170cm', width: '180cm open', primaryMill: millDocs['MILL-001']._id, supplier: 'Goldtex Mills', price: 2.80, priceCurrency: 'USD', moq: 500, mcq: 200, leadTimeDays: 30, qualityRating: 4, status: 'approved', tags: ['organic', 'jersey', 'basic'],
      colorways: [
        { name: 'White', hexCode: '#FFFFFF', pantoneRef: '11-0601 TCX' },
        { name: 'Black', hexCode: '#1A1A1A', pantoneRef: '19-4007 TCX' },
        { name: 'Navy', hexCode: '#1B2A4A', pantoneRef: '19-3933 TCX' },
        { name: 'Sage Green', hexCode: '#8BA888', pantoneRef: '16-6116 TCX' },
      ],
      testResults: [
        { testType: 'Shrinkage', result: 'pass', notes: '-3% warp, -2% weft after 3 washes', testedBy: production._id },
        { testType: 'Colour Fastness', result: 'pass', notes: 'Grade 4-5 wash, Grade 4 light', testedBy: production._id },
        { testType: 'Pilling', result: 'pass', notes: 'Grade 4 after 2000 cycles', testedBy: production._id },
      ] },
    { fabricId: 'FAB-KNT-002', supplierFabricId: 'PTX-FT-280', name: 'French Terry 280gsm', construction: 'Knit', fiberContent: '80% Cotton, 20% Polyester', weightGSM: 280, yarnCount: '20/1 Ne', finish: 'Brushed inside', stretchPercent: 8, cuttableWidth: '175cm', width: '185cm tubular', primaryMill: millDocs['MILL-002']._id, supplier: 'Pacific Textiles', price: 4.20, priceCurrency: 'USD', moq: 500, mcq: 200, leadTimeDays: 35, qualityRating: 4, status: 'approved', tags: ['terry', 'sweatshirt', 'brushed'],
      colorways: [
        { name: 'Heather Grey', hexCode: '#B0B0B0', pantoneRef: '15-4305 TCX' },
        { name: 'Ecru', hexCode: '#F5F0E1', pantoneRef: '11-0107 TCX' },
        { name: 'Dusty Rose', hexCode: '#D4A5A5', pantoneRef: '15-1614 TCX' },
      ] },
    { fabricId: 'FAB-WVN-001', supplierFabricId: 'GTX-POP-120', name: 'Poplin 120gsm', construction: 'Woven', fiberContent: '100% Cotton', weightGSM: 120, yarnCount: '60x60', finish: 'Easy-care', stretchPercent: 0, cuttableWidth: '145cm', width: '150cm', primaryMill: millDocs['MILL-001']._id, supplier: 'Goldtex Mills', price: 1.90, priceCurrency: 'USD', moq: 800, mcq: 300, leadTimeDays: 25, qualityRating: 4, status: 'approved', tags: ['poplin', 'shirting', 'woven'],
      colorways: [
        { name: 'White', hexCode: '#FFFFFF', pantoneRef: '11-0601 TCX' },
        { name: 'Sky Blue', hexCode: '#87CEEB', pantoneRef: '14-4318 TCX' },
        { name: 'Blush Pink', hexCode: '#F4C2C2', pantoneRef: '13-1520 TCX' },
      ] },
    { fabricId: 'FAB-WVN-002', supplierFabricId: 'PTX-TWL-230', name: 'Twill Chino 230gsm', construction: 'Woven', fiberContent: '98% Cotton, 2% Elastane', weightGSM: 230, yarnCount: '40x32', finish: 'Garment dye', stretchPercent: 3, cuttableWidth: '145cm', width: '150cm', primaryMill: millDocs['MILL-002']._id, supplier: 'Pacific Textiles', price: 3.50, priceCurrency: 'USD', moq: 600, mcq: 250, leadTimeDays: 40, qualityRating: 3, status: 'approved', tags: ['twill', 'chino', 'stretch'] },
    { fabricId: 'FAB-KNT-003', supplierFabricId: 'GTX-RIB-200', name: 'Rib 1x1 200gsm', construction: 'Knit', fiberContent: '95% Cotton, 5% Elastane', weightGSM: 200, yarnCount: '30/1 Ne', finish: 'Bio-wash', stretchPercent: 30, cuttableWidth: '90cm', width: '100cm tubular', primaryMill: millDocs['MILL-001']._id, supplier: 'Goldtex Mills', price: 2.50, priceCurrency: 'USD', moq: 300, mcq: 100, leadTimeDays: 25, qualityRating: 4, status: 'approved', tags: ['rib', 'trim', 'neckband'] },
    { fabricId: 'FAB-WVN-003', supplierFabricId: 'PTX-VIS-140', name: 'Viscose Crepe 140gsm', construction: 'Woven', fiberContent: '100% Viscose', weightGSM: 140, finish: 'Soft-hand', cuttableWidth: '135cm', width: '140cm', primaryMill: millDocs['MILL-002']._id, supplier: 'Pacific Textiles', price: 3.20, priceCurrency: 'USD', moq: 500, mcq: 200, leadTimeDays: 35, qualityRating: 3, status: 'pending', tags: ['viscose', 'dress', 'drape'] },
    { fabricId: 'FAB-NWN-001', supplierFabricId: 'GTX-WAD-080', name: 'Recycled Poly Wadding 80gsm', construction: 'Non-Woven', fiberContent: '100% Recycled Polyester', weightGSM: 80, finish: 'Quilted', cuttableWidth: '145cm', width: '150cm', primaryMill: millDocs['MILL-001']._id, supplier: 'Goldtex Mills', price: 2.20, priceCurrency: 'USD', moq: 1000, mcq: 500, leadTimeDays: 20, qualityRating: 4, status: 'approved', tags: ['wadding', 'insulation', 'recycled'] },
  ];
  const fabrics = {};
  for (const f of fabricsData) {
    fabrics[f.fabricId] = await upsert(Fabric, 'fabricId', { ...f, approvedBy: f.status === 'approved' ? admin._id : null });
  }

  // ─── FABRIC MILL SOURCES (alternate suppliers) ──────
  console.log('\n🔗 Fabric Mill Sources');
  const existingSourceCount = await FabricMillSource.countDocuments();
  if (existingSourceCount === 0) {
    const sourcesData = [
      { fabric: fabrics['FAB-KNT-001']._id, mill: millDocs['MILL-002']._id, supplierFabricId: 'PTX-SJ-160A', price: 2.50, priceCurrency: 'USD', moq: 1000, mcq: 300, leadTimeDays: 40, qualityRating: 3, status: 'active', notes: 'Competitive pricing at higher MOQ' },
      { fabric: fabrics['FAB-KNT-001']._id, mill: millDocs['MILL-003']._id, supplierFabricId: 'EW-SJ-ORG', price: 3.80, priceCurrency: 'EUR', moq: 300, mcq: 100, leadTimeDays: 20, qualityRating: 5, status: 'under-evaluation', notes: 'Premium Italian quality, shorter lead time' },
      { fabric: fabrics['FAB-WVN-002']._id, mill: millDocs['MILL-001']._id, supplierFabricId: 'GTX-CHN-230', price: 3.30, priceCurrency: 'USD', moq: 500, mcq: 200, leadTimeDays: 30, qualityRating: 4, status: 'active', notes: 'Goldtex can also supply this twill' },
      { fabric: fabrics['FAB-KNT-002']._id, mill: millDocs['MILL-001']._id, supplierFabricId: 'GTX-FT-280', price: 4.00, priceCurrency: 'USD', moq: 500, mcq: 200, leadTimeDays: 30, qualityRating: 4, status: 'active', notes: 'Backup source for French Terry' },
    ];
    for (const s of sourcesData) {
      await FabricMillSource.create(s);
    }
    log(`Fabric mill sources: ${sourcesData.length} alternate sources created`);
  }

  // ─── TRIMS ────────────────────────────────────────────
  console.log('\n✂️  Trims');
  const trimsData = [
    { trimId: 'TRM-THR-001', name: 'Core Sewing Thread', type: 'Thread', material: 'Polyester Core-Spun', size: 'Tex 40', supplier: 'Coats Group', status: 'approved', tags: ['thread', 'core'],
      colorways: [{ name: 'White', hexCode: '#FFFFFF' }, { name: 'Black', hexCode: '#1A1A1A' }, { name: 'Navy', hexCode: '#1B2A4A' }] },
    { trimId: 'TRM-ZIP-001', name: 'YKK Vislon Zip', type: 'Zipper', material: 'Plastic Vislon', size: '#5', finish: 'Semi-auto lock', supplier: 'YKK Europe', status: 'approved', tags: ['zip', 'ykk', 'outerwear'],
      colorways: [{ name: 'Black', hexCode: '#1A1A1A' }, { name: 'Navy', hexCode: '#1B2A4A' }] },
    { trimId: 'TRM-BTN-001', name: 'Corozo 4-Hole Button', type: 'Button', material: 'Corozo Nut', size: '20L', finish: 'Matte', supplier: 'B&F Fasteners', status: 'approved', tags: ['button', 'natural', 'sustainable'] },
    { trimId: 'TRM-ELA-001', name: 'Woven Waist Elastic', type: 'Elastic', material: 'Polyester/Rubber', size: '30mm', supplier: 'Trim Solutions Ltd', status: 'approved', tags: ['elastic', 'waistband'] },
    { trimId: 'TRM-SNP-001', name: 'Snap Button 15mm', type: 'Snap', material: 'Brass', size: '15mm', finish: 'Nickel-free', supplier: 'B&F Fasteners', status: 'approved', tags: ['snap', 'brass'] },
    { trimId: 'TRM-LBL-001', name: 'Woven Main Label', type: 'Label', material: 'Satin Weave Polyester', size: '60x25mm', supplier: 'Label King', status: 'approved', tags: ['label', 'main', 'woven'] },
    { trimId: 'TRM-LBL-002', name: 'Printed Care Label', type: 'Label', material: 'Nylon Taffeta', size: '30x50mm', supplier: 'Label King', status: 'approved', tags: ['label', 'care', 'printed'] },
    { trimId: 'TRM-LBL-003', name: 'Size Tab', type: 'Label', material: 'Woven Polyester', size: '15x30mm', supplier: 'Label King', status: 'approved', tags: ['label', 'size'] },
  ];
  const trims = {};
  for (const t of trimsData) {
    trims[t.trimId] = await upsert(Trim, 'trimId', t);
  }

  // ─── ARTWORKS ─────────────────────────────────────────
  console.log('\n🎨 Artworks');
  const artworksData = [
    { artworkId: 'ART-LBL-001', name: 'LTD Brand Label', type: 'Label', dimensions: '60x25mm', placement: 'Centre back neck', status: 'approved', tags: ['label', 'brand'],
      season: seasons['SS26']._id, collection: 'Mainline',
      colours: [
        { name: 'White', hexCode: '#FFFFFF', pantoneRef: '11-0601 TCX' },
        { name: 'Black', hexCode: '#1A1A1A', pantoneRef: '19-4007 TCX' },
      ] },
    { artworkId: 'ART-HNG-001', name: 'LTD Recycled Card Hangtag', type: 'Hangtag', dimensions: '80x50mm', placement: 'Left side seam loop', status: 'approved', tags: ['hangtag', 'recycled'],
      season: seasons['SS26']._id, collection: 'Mainline',
      colours: [
        { name: 'Kraft Brown', hexCode: '#A0826D', pantoneRef: '17-1134 TCX' },
      ] },
    { artworkId: 'ART-PRT-001', name: 'Tropical Leaf AOP', type: 'Print', dimensions: 'All-over repeat 64cm', placement: 'Full garment', status: 'pending', tags: ['print', 'AOP', 'tropical'],
      season: seasons['SS26']._id, collection: 'Mainline',
      colours: [
        { name: 'Blush Pink', hexCode: '#F4C2C2', pantoneRef: '13-1520 TCX' },
        { name: 'Sky Blue', hexCode: '#87CEEB', pantoneRef: '14-4318 TCX' },
        { name: 'Sage Green', hexCode: '#8BA888', pantoneRef: '16-6116 TCX' },
      ] },
    { artworkId: 'ART-EMB-001', name: 'LTD Logo Embroidery', type: 'Embroidery', dimensions: '35x12mm', placement: 'Left chest', status: 'approved', tags: ['embroidery', 'logo'],
      season: seasons['SS26']._id,
      colours: [
        { name: 'White', hexCode: '#FFFFFF', pantoneRef: '11-0601 TCX' },
        { name: 'Navy', hexCode: '#1B2A4A', pantoneRef: '19-3933 TCX' },
      ] },
    { artworkId: 'ART-PKG-001', name: 'Polybag + Header Card', type: 'Packaging', dimensions: '400x300mm', placement: 'Final pack', status: 'approved', tags: ['packaging', 'polybag'],
      season: seasons['SS26']._id },
  ];
  const artworks = {};
  for (const a of artworksData) {
    artworks[a.artworkId] = await upsert(Artwork, 'artworkId', { ...a, approvedBy: a.status === 'approved' ? admin._id : null });
  }
  // Vendor-submitted artworks are seeded after the Vendors block below
  // (they reference vendors[...]._id which doesn't exist yet at this point).

  // ─── COLORS ──────────────────────────────────────────
  console.log('\n🎨 Colors');
  const colorsData = [
    { code: 'COL-WHT', name: 'White', hexCode: '#FFFFFF', pantoneRef: '11-0601 TCX', category: 'Whites', status: 'active' },
    { code: 'COL-BLK', name: 'Black', hexCode: '#1A1A1A', pantoneRef: '19-4007 TCX', category: 'Blacks', status: 'active' },
    { code: 'COL-NVY', name: 'Navy', hexCode: '#1B2A4A', pantoneRef: '19-3933 TCX', category: 'Blues', status: 'active' },
    { code: 'COL-SGR', name: 'Sage Green', hexCode: '#8BA888', pantoneRef: '16-6116 TCX', category: 'Greens', status: 'active' },
    { code: 'COL-BPK', name: 'Blush Pink', hexCode: '#F4C2C2', pantoneRef: '13-1520 TCX', category: 'Reds', status: 'active' },
    { code: 'COL-SKB', name: 'Sky Blue', hexCode: '#87CEEB', pantoneRef: '14-4318 TCX', category: 'Blues', status: 'active' },
    { code: 'COL-STN', name: 'Stone', hexCode: '#D2C6B2', pantoneRef: '14-1118 TCX', category: 'Neutrals', status: 'active' },
    { code: 'COL-OLV', name: 'Olive', hexCode: '#6B7B3A', pantoneRef: '18-0430 TCX', category: 'Greens', status: 'active' },
    { code: 'COL-HGR', name: 'Heather Grey', hexCode: '#B0B0B0', pantoneRef: '15-4305 TCX', category: 'Neutrals', status: 'active' },
    { code: 'COL-ECR', name: 'Ecru', hexCode: '#F5F0E1', pantoneRef: '11-0107 TCX', category: 'Whites', status: 'active' },
    { code: 'COL-DRS', name: 'Dusty Rose', hexCode: '#D4A5A5', pantoneRef: '15-1614 TCX', category: 'Reds', status: 'active' },
    { code: 'COL-FGR', name: 'Forest Green', hexCode: '#355E3B', pantoneRef: '19-6050 TCX', category: 'Greens', status: 'active' },
    { code: 'COL-CRM', name: 'Cream', hexCode: '#FFFDD0', pantoneRef: '11-0110 TCX', category: 'Whites', status: 'active' },
    { code: 'COL-CML', name: 'Camel', hexCode: '#C19A6B', pantoneRef: '16-1334 TCX', category: 'Neutrals', status: 'active' },
    { code: 'COL-SND', name: 'Sand', hexCode: '#D2B48C', pantoneRef: '15-1225 TCX', category: 'Neutrals', status: 'active' },
    { code: 'COL-IVR', name: 'Ivory', hexCode: '#FFFFF0', pantoneRef: '11-0507 TCX', category: 'Whites', status: 'active' },
  ];
  for (const c of colorsData) {
    await upsert(Color, 'code', c);
  }

  // ─── VENDORS ──────────────────────────────────────────
  console.log('\n🏭 Vendors');
  const vendorsData = [
    { vendorCode: 'VND-0001', companyName: 'Goldtex Garments Ltd', contactPerson: 'Chen Wei', email: 'chen@goldtex.com', phone: '+86 21 5555 8888',
      address: { street: '88 Textiles Road', city: 'Shanghai', country: 'China' },
      capabilities: ['Knit', 'Cut & Sew', 'Print', 'Embroidery'], certifications: ['OEKO-TEX', 'BSCI', 'ISO 9001'],
      paymentTerms: 'Net 60 TT', leadTimeDays: 45, rating: 4, status: 'active', portalUserId: vendorUser1._id },
    { vendorCode: 'VND-0002', companyName: 'Pacific Apparel Co', contactPerson: 'Anya Sharma', email: 'anya@pacificapparel.com', phone: '+91 44 2222 3333',
      address: { street: '12 Industrial Estate', city: 'Chennai', country: 'India' },
      capabilities: ['Woven', 'Cut & Sew', 'Dyeing'], certifications: ['GOTS', 'OEKO-TEX', 'SA8000'],
      paymentTerms: 'Net 45 LC', leadTimeDays: 50, rating: 3, status: 'active', portalUserId: vendorUser2._id },
    { vendorCode: 'VND-0003', companyName: 'EuroStitch Srl', contactPerson: 'Marco Rossi', email: 'marco@eurostitch.it', phone: '+39 02 8888 1111',
      address: { street: 'Via della Moda 5', city: 'Milan', country: 'Italy' },
      capabilities: ['Woven', 'Cut & Sew'], certifications: ['ISO 9001'],
      paymentTerms: 'Net 30 TT', leadTimeDays: 30, rating: 5, status: 'active' },
  ];
  const vendors = {};
  for (const v of vendorsData) {
    vendors[v.vendorCode] = await upsert(Vendor, 'vendorCode', v);
  }

  // Link vendor users to their vendors
  if (!vendorUser1.vendorId) {
    vendorUser1.vendorId = vendors['VND-0001']._id;
    await vendorUser1.save();
  }
  if (!vendorUser2.vendorId) {
    vendorUser2.vendorId = vendors['VND-0002']._id;
    await vendorUser2.save();
  }

  // ─── ARTWORKS (vendor-submitted, second pass) ─────────
  const vendorArtworksData = [
    { artworkId: 'ART-PRT-002', name: 'Abstract Geo Print', type: 'Print', dimensions: 'Placement 30x30cm', placement: 'Centre front chest', status: 'pending', tags: ['print', 'placement', 'geometric'],
      season: seasons['AW26']._id, collection: 'Premium',
      vendor: vendors['VND-0001']._id, submittedByVendor: true,
      colours: [
        { name: 'Black', hexCode: '#1A1A1A', pantoneRef: '19-4007 TCX' },
        { name: 'Forest Green', hexCode: '#355E3B', pantoneRef: '19-6050 TCX' },
        { name: 'Camel', hexCode: '#C19A6B', pantoneRef: '16-1334 TCX' },
      ] },
    { artworkId: 'ART-EMB-002', name: 'Floral Shoulder Embroidery', type: 'Embroidery', dimensions: '80x50mm', placement: 'Right shoulder', status: 'pending', tags: ['embroidery', 'floral'],
      season: seasons['AW26']._id, collection: 'Mainline',
      vendor: vendors['VND-0002']._id, submittedByVendor: true,
      colours: [
        { name: 'Dusty Rose', hexCode: '#D4A5A5', pantoneRef: '15-1614 TCX' },
        { name: 'Cream', hexCode: '#FFFDD0', pantoneRef: '11-0110 TCX' },
        { name: 'Olive', hexCode: '#6B7B3A', pantoneRef: '18-0430 TCX' },
      ] },
  ];
  for (const a of vendorArtworksData) {
    artworks[a.artworkId] = await upsert(Artwork, 'artworkId', { ...a, approvedBy: a.status === 'approved' ? admin._id : null });
  }

  // ─── STYLES (with colours) ────────────────────────────
  console.log('\n👗 Styles');
  const stylesData = [
    { styleNo: 'L10SS26-TSHRT-001', description: 'Classic Crew Tee', brand: 'LTD', label: 'LTD London', designNo: 'D-2026-001', category: 'Tops', subCategory: 'Tees', type: 'T-Shirt', subType: 'Crew Neck', gender: 'Unisex', department: 'PRODUCTION', season: seasons['SS26']._id, collection: 'Mainline', designer: 'Katy Beeson', sizeScaleName: 'Adult', sizes: ['XS','S','M','L','XL','XXL'], sellPrice: 25, retailPrice: 45, costCenter: 'CC-100', tariff: '6109.10', status: 'approved',
      colours: [
        { name: 'White', hexCode: '#FFFFFF', pantoneRef: '11-0601 TCX', labDipStatus: 'approved' },
        { name: 'Black', hexCode: '#1A1A1A', pantoneRef: '19-4007 TCX', labDipStatus: 'approved' },
        { name: 'Navy', hexCode: '#1B2A4A', pantoneRef: '19-3933 TCX', labDipStatus: 'approved' },
        { name: 'Sage Green', hexCode: '#8BA888', pantoneRef: '16-6116 TCX', labDipStatus: 'submitted' },
      ] },
    { styleNo: 'L10SS26-DRESS-001', description: 'Floral Midi Dress', brand: 'LTD', label: 'LTD London', designNo: 'D-2026-015', category: 'Dresses', subCategory: 'Midi', type: 'Dress', subType: 'A-Line', gender: 'Womens', department: 'DESIGN & INNOVATION', season: seasons['SS26']._id, collection: 'Mainline', designer: 'Katy Beeson', sizeScaleName: 'Womens UK', sizes: ['6','8','10','12','14','16'], sellPrice: 55, retailPrice: 99, costCenter: 'CC-200', tariff: '6204.44', status: 'design_review',
      colours: [
        { name: 'Blush Pink', hexCode: '#F4C2C2', pantoneRef: '13-1520 TCX', labDipStatus: 'approved' },
        { name: 'Sky Blue', hexCode: '#87CEEB', pantoneRef: '14-4318 TCX', labDipStatus: 'pending' },
      ] },
    { styleNo: 'L10SS26-SHORT-001', description: 'Chino Short', brand: 'LTD', label: 'LTD London', designNo: 'D-2026-022', category: 'Bottoms', subCategory: 'Shorts', type: 'Short', subType: 'Chino', gender: 'Mens', department: 'PRODUCTION', season: seasons['SS26']._id, collection: 'Diffusion', designer: 'Katy Beeson', sizeScaleName: 'Mens Waist', sizes: ['28','30','32','34','36','38'], sellPrice: 35, retailPrice: 59, costCenter: 'CC-100', tariff: '6203.42', status: 'draft',
      colours: [
        { name: 'Stone', hexCode: '#D2C6B2', pantoneRef: '14-1118 TCX', labDipStatus: 'pending' },
        { name: 'Navy', hexCode: '#1B2A4A', pantoneRef: '19-3933 TCX', labDipStatus: 'pending' },
        { name: 'Olive', hexCode: '#6B7B3A', pantoneRef: '18-0430 TCX', labDipStatus: 'pending' },
      ] },
    { styleNo: 'L10SS26-HOODIE-001', description: 'Relaxed Hoodie', brand: 'LTD', label: 'LTD London', designNo: 'D-2026-008', category: 'Tops', subCategory: 'Sweatshirts', type: 'Hoodie', subType: 'Pullover', gender: 'Unisex', department: 'NPD', season: seasons['SS26']._id, collection: 'Collab', designer: 'Katy Beeson', sizeScaleName: 'Adult', sizes: ['S','M','L','XL'], sellPrice: 48, retailPrice: 85, costCenter: 'CC-300', tariff: '6110.20', status: 'production_review',
      colours: [
        { name: 'Heather Grey', hexCode: '#B0B0B0', pantoneRef: '15-4305 TCX', labDipStatus: 'pending' },
        { name: 'Ecru', hexCode: '#F5F0E1', pantoneRef: '11-0107 TCX', labDipStatus: 'pending' },
        { name: 'Dusty Rose', hexCode: '#D4A5A5', pantoneRef: '15-1614 TCX', labDipStatus: 'pending' },
      ] },
    { styleNo: 'L10AW26-JACK-001', description: 'Quilted Puffer Jacket', brand: 'LTD', label: 'LTD Premium', designNo: 'D-2026-040', category: 'Outerwear', subCategory: 'Jackets', type: 'Jacket', subType: 'Puffer', gender: 'Mens', department: 'PRODUCTION', season: seasons['AW26']._id, collection: 'Premium', designer: 'Katy Beeson', sizeScaleName: 'Mens', sizes: ['S','M','L','XL','XXL'], sellPrice: 85, retailPrice: 149, costCenter: 'CC-400', tariff: '6201.93', status: 'final_approval',
      colours: [
        { name: 'Black', hexCode: '#1A1A1A', pantoneRef: '19-4007 TCX', labDipStatus: 'pending' },
        { name: 'Forest Green', hexCode: '#355E3B', pantoneRef: '19-6050 TCX', labDipStatus: 'pending' },
      ] },
    { styleNo: 'L10AW26-KNIT-001', description: 'Cable Knit Jumper', brand: 'LTD', label: 'LTD Premium', designNo: 'D-2026-045', category: 'Knitwear', subCategory: 'Jumpers', type: 'Jumper', subType: 'Cable Knit', gender: 'Womens', department: 'DESIGN & INNOVATION', season: seasons['AW26']._id, collection: 'Mainline', designer: 'Katy Beeson', sizeScaleName: 'Womens', sizes: ['XS','S','M','L','XL'], sellPrice: 60, retailPrice: 110, costCenter: 'CC-200', status: 'draft',
      colours: [
        { name: 'Cream', hexCode: '#FFFDD0', pantoneRef: '11-0110 TCX', labDipStatus: 'pending' },
        { name: 'Camel', hexCode: '#C19A6B', pantoneRef: '16-1334 TCX', labDipStatus: 'pending' },
      ] },
    { styleNo: 'L10SS26-BLAZE-001', description: 'Linen Blend Blazer', brand: 'LTD', label: 'LTD London', designNo: 'D-2026-030', category: 'Outerwear', subCategory: 'Blazers', type: 'Blazer', subType: 'Single-Breasted', gender: 'Womens', department: 'DESIGN & INNOVATION', season: seasons['SS26']._id, collection: 'Mainline', designer: 'Katy Beeson', sizeScaleName: 'Womens UK', sizes: ['6','8','10','12','14','16'], sellPrice: 70, retailPrice: 125, costCenter: 'CC-200', tariff: '6204.33', status: 'rejected',
      colours: [
        { name: 'Sand', hexCode: '#D2B48C', pantoneRef: '15-1225 TCX', labDipStatus: 'submitted' },
        { name: 'Ivory', hexCode: '#FFFFF0', pantoneRef: '11-0507 TCX', labDipStatus: 'pending' },
      ] },
  ];

  const styles = {};
  for (const s of stylesData) {
    let existing = await Style.findOne({ styleNo: s.styleNo });
    if (!existing) {
      existing = await Style.create({ ...s, createdBy: designer._id, updatedBy: designer._id });
      log(`Style: ${s.styleNo} - ${s.description}`);
    }
    styles[s.styleNo] = existing;
  }

  // ─── SPECIFICATIONS (measurements) ────────────────────
  console.log('\n📐 Specifications');
  const teeStyle = styles['L10SS26-TSHRT-001'];
  const teeSizes = ['XS','S','M','L','XL','XXL'];
  let teeSpec = await Specification.findOne({ styleId: teeStyle._id });
  if (!teeSpec) {
    teeSpec = await Specification.create({ styleId: teeStyle._id, measurements: [], sketches: [], createdBy: designer._id });
  }
  if (teeSpec.measurements.length === 0) {
    teeSpec.measurements = [
      { pom: 'Chest Width (1" below armhole)', description: 'Measured flat across chest', tolerancePlus: 1, toleranceMinus: 1,
        values: teeSizes.map((s, i) => ({ size: s, value: 47 + i * 3 })) },
      { pom: 'Body Length (from HPS)', description: 'High point shoulder to hem', tolerancePlus: 1.5, toleranceMinus: 1,
        values: teeSizes.map((s, i) => ({ size: s, value: 68 + i * 2 })) },
      { pom: 'Sleeve Length (from CB neck)', description: 'Centre back neck to cuff', tolerancePlus: 1, toleranceMinus: 1,
        values: teeSizes.map((s, i) => ({ size: s, value: 31 + i * 1.5 })) },
      { pom: 'Across Shoulder', description: 'Seam to seam at shoulder', tolerancePlus: 0.5, toleranceMinus: 0.5,
        values: teeSizes.map((s, i) => ({ size: s, value: 42 + i * 2 })) },
      { pom: 'Armhole (straight)', description: 'From shoulder seam down', tolerancePlus: 0.5, toleranceMinus: 0.5,
        values: teeSizes.map((s, i) => ({ size: s, value: 22 + i * 1 })) },
      { pom: 'Neck Opening Width', description: 'Rib to rib across neck', tolerancePlus: 0.5, toleranceMinus: 0.5,
        values: teeSizes.map((s, i) => ({ size: s, value: 16 + i * 0.5 })) },
      { pom: 'Hem Width', description: 'Flat across bottom hem', tolerancePlus: 1, toleranceMinus: 1,
        values: teeSizes.map((s, i) => ({ size: s, value: 47 + i * 3 })) },
    ];
    await teeSpec.save();
    log('Spec measurements: L10SS26-TSHRT-001 (7 POMs × 6 sizes)');
  }

  // ─── Spec: Floral Midi Dress ─────────────────────────
  const dressStyleSpec = styles['L10SS26-DRESS-001'];
  const dressSizes = ['6','8','10','12','14','16'];
  let dressSpec = await Specification.findOne({ styleId: dressStyleSpec._id });
  if (!dressSpec) {
    dressSpec = await Specification.create({ styleId: dressStyleSpec._id, measurements: [], sketches: [], createdBy: designer._id });
  }
  if (dressSpec.measurements.length === 0) {
    dressSpec.measurements = [
      { pom: 'Bust Width', description: 'Measured flat across bust at fullest point', tolerancePlus: 1, toleranceMinus: 1,
        values: dressSizes.map((s, i) => ({ size: s, value: 42 + i * 2 })) },
      { pom: 'Waist Width', description: 'Measured flat at natural waist', tolerancePlus: 1, toleranceMinus: 1,
        values: dressSizes.map((s, i) => ({ size: s, value: 34 + i * 2 })) },
      { pom: 'Hip Width', description: 'Measured flat at widest hip', tolerancePlus: 1, toleranceMinus: 1,
        values: dressSizes.map((s, i) => ({ size: s, value: 46 + i * 2 })) },
      { pom: 'Body Length (from HPS)', description: 'High point shoulder to hem', tolerancePlus: 1.5, toleranceMinus: 1,
        values: dressSizes.map((s, i) => ({ size: s, value: 112 + i * 1.5 })) },
      { pom: 'Sleeve Length (from shoulder)', description: 'Shoulder seam to cuff edge', tolerancePlus: 1, toleranceMinus: 0.5,
        values: dressSizes.map((s, i) => ({ size: s, value: 24 + i * 0.5 })) },
      { pom: 'Across Shoulder', description: 'Seam to seam at shoulder', tolerancePlus: 0.5, toleranceMinus: 0.5,
        values: dressSizes.map((s, i) => ({ size: s, value: 36 + i * 1.5 })) },
      { pom: 'Skirt Length (from waist)', description: 'Waist seam to hem', tolerancePlus: 1, toleranceMinus: 1,
        values: dressSizes.map((s, i) => ({ size: s, value: 72 + i * 1 })) },
    ];
    await dressSpec.save();
    log('Spec measurements: L10SS26-DRESS-001 (7 POMs × 6 sizes)');
  }

  // ─── Spec: Relaxed Hoodie ─────────────────────────────
  const hoodieStyleSpec = styles['L10SS26-HOODIE-001'];
  const hoodieSizes = ['S','M','L','XL'];
  let hoodieSpec = await Specification.findOne({ styleId: hoodieStyleSpec._id });
  if (!hoodieSpec) {
    hoodieSpec = await Specification.create({ styleId: hoodieStyleSpec._id, measurements: [], sketches: [], createdBy: designer._id });
  }
  if (hoodieSpec.measurements.length === 0) {
    hoodieSpec.measurements = [
      { pom: 'Chest Width (1" below armhole)', description: 'Measured flat across chest', tolerancePlus: 1.5, toleranceMinus: 1,
        values: hoodieSizes.map((s, i) => ({ size: s, value: 55 + i * 3 })) },
      { pom: 'Body Length (from HPS)', description: 'High point shoulder to hem rib', tolerancePlus: 1.5, toleranceMinus: 1,
        values: hoodieSizes.map((s, i) => ({ size: s, value: 68 + i * 2 })) },
      { pom: 'Sleeve Length (from CB neck)', description: 'Centre back neck to cuff rib', tolerancePlus: 1, toleranceMinus: 1,
        values: hoodieSizes.map((s, i) => ({ size: s, value: 82 + i * 2 })) },
      { pom: 'Hood Height', description: 'Neckline seam to hood crown', tolerancePlus: 1, toleranceMinus: 0.5,
        values: hoodieSizes.map((s, i) => ({ size: s, value: 34 + i * 0.5 })) },
      { pom: 'Hood Opening Width', description: 'Left to right at face opening', tolerancePlus: 0.5, toleranceMinus: 0.5,
        values: hoodieSizes.map((s, i) => ({ size: s, value: 26 + i * 0.5 })) },
      { pom: 'Hem Rib Width (relaxed)', description: 'Waistband rib unstretched', tolerancePlus: 1, toleranceMinus: 1,
        values: hoodieSizes.map((s, i) => ({ size: s, value: 42 + i * 3 })) },
    ];
    await hoodieSpec.save();
    log('Spec measurements: L10SS26-HOODIE-001 (6 POMs × 4 sizes)');
  }

  // ─── Spec: Chino Short ────────────────────────────────
  const shortStyleSpec = styles['L10SS26-SHORT-001'];
  const shortSizes = ['28','30','32','34','36','38'];
  let shortSpec = await Specification.findOne({ styleId: shortStyleSpec._id });
  if (!shortSpec) {
    shortSpec = await Specification.create({ styleId: shortStyleSpec._id, measurements: [], sketches: [], createdBy: designer._id });
  }
  if (shortSpec.measurements.length === 0) {
    shortSpec.measurements = [
      { pom: 'Waist Width', description: 'Measured flat at waistband top', tolerancePlus: 1, toleranceMinus: 1,
        values: shortSizes.map((s, i) => ({ size: s, value: 37 + i * 2.5 })) },
      { pom: 'Hip Width (seated)', description: 'Measured flat 10cm below waist', tolerancePlus: 1, toleranceMinus: 1,
        values: shortSizes.map((s, i) => ({ size: s, value: 48 + i * 2 })) },
      { pom: 'Outseam', description: 'Waistband top to hem', tolerancePlus: 1, toleranceMinus: 1,
        values: shortSizes.map((s, i) => ({ size: s, value: 48 + i * 0.5 })) },
      { pom: 'Inseam', description: 'Crotch seam to hem', tolerancePlus: 0.5, toleranceMinus: 0.5,
        values: shortSizes.map((s, i) => ({ size: s, value: 23 + i * 0.5 })) },
      { pom: 'Thigh Width', description: 'Measured flat 2.5cm below crotch', tolerancePlus: 1, toleranceMinus: 0.5,
        values: shortSizes.map((s, i) => ({ size: s, value: 29 + i * 1.5 })) },
      { pom: 'Leg Opening', description: 'Measured flat across hem', tolerancePlus: 0.5, toleranceMinus: 0.5,
        values: shortSizes.map((s, i) => ({ size: s, value: 25 + i * 1 })) },
    ];
    await shortSpec.save();
    log('Spec measurements: L10SS26-SHORT-001 (6 POMs × 6 sizes)');
  }

  // Ensure remaining styles have a Spec record
  for (const [key, style] of Object.entries(styles)) {
    const specExists = await Specification.findOne({ styleId: style._id });
    if (!specExists) {
      await Specification.create({ styleId: style._id, measurements: [], sketches: [], createdBy: designer._id });
    }
  }

  // ─── BOMs (with library refs + colorway values) ───────
  console.log('\n📦 BOMs');
  let teeBom = await BOM.findOne({ styleId: teeStyle._id });
  if (!teeBom) {
    teeBom = await BOM.create({ styleId: teeStyle._id, sections: [], makeNotes: [], createdBy: designer._id });
  }
  if (teeBom.sections.length === 0) {
    const teeColours = teeStyle.colours;
    teeBom.sections = [
      { sectionName: 'Fabric', items: [
        { itemNo: 1, fabricRef: fabrics['FAB-KNT-001']._id, description: 'Single Jersey 160gsm - Body', placement: 'Body front & back', qty: 1.2, unit: 'metres',
          colorwayValues: teeColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name })) },
        { itemNo: 2, fabricRef: fabrics['FAB-KNT-003']._id, description: 'Rib 1x1 200gsm - Neckband', placement: 'Crew neck rib', qty: 0.15, unit: 'metres',
          colorwayValues: teeColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name + ' self' })) },
      ]},
      { sectionName: 'Trim', items: [
        { itemNo: 1, trimRef: trims['TRM-THR-001']._id, description: 'Sewing Thread - Matched', placement: 'All seams', qty: 1, unit: 'cone',
          colorwayValues: teeColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name + ' match' })) },
      ]},
      { sectionName: 'Labels', items: [
        { itemNo: 1, trimRef: trims['TRM-LBL-001']._id, description: 'Woven Main Label', placement: 'Centre back neck', qty: 1, unit: 'pcs',
          colorwayValues: teeColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 2, trimRef: trims['TRM-LBL-002']._id, description: 'Printed Care Label', placement: 'Left side seam', qty: 1, unit: 'pcs',
          colorwayValues: teeColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 3, trimRef: trims['TRM-LBL-003']._id, description: 'Size Tab', placement: 'Centre back neck (below main)', qty: 1, unit: 'pcs',
          colorwayValues: teeColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'White ground' })) },
      ]},
      { sectionName: 'Branding', items: [
        { itemNo: 1, artworkRef: artworks['ART-EMB-001']._id, description: 'LTD Logo Embroidery', placement: 'Left chest, 8cm from CF', qty: 1, unit: 'pcs',
          colorwayValues: teeColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name === 'White' ? 'Navy thread' : 'White thread' })) },
      ]},
      { sectionName: 'Packaging', items: [
        { itemNo: 1, artworkRef: artworks['ART-HNG-001']._id, description: 'Recycled Card Hangtag', placement: 'Left side seam loop', qty: 1, unit: 'pcs',
          colorwayValues: teeColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 2, artworkRef: artworks['ART-PKG-001']._id, description: 'Polybag + Header Card', placement: 'Final pack', qty: 1, unit: 'pcs',
          colorwayValues: teeColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
      ]},
      { sectionName: 'Make', items: [
        { itemNo: 1, description: 'Single Needle Hem', placement: 'Bottom hem & sleeves', qty: 1, unit: 'process' },
        { itemNo: 2, description: 'Coverstitch Neckband', placement: 'Neck rib attachment', qty: 1, unit: 'process' },
      ]},
    ];
    teeBom.makeNotes = ['Single needle topstitch at 1/4" from edge on hems', 'Shoulder tape to be applied for stability'];
    await teeBom.save();
    log('BOM: L10SS26-TSHRT-001 (6 sections, 11 items)');
  }

  // ─── BOM: Floral Midi Dress ─────────────────────────
  const dressStyle = styles['L10SS26-DRESS-001'];
  let dressBom = await BOM.findOne({ styleId: dressStyle._id });
  if (!dressBom) {
    dressBom = await BOM.create({ styleId: dressStyle._id, sections: [], makeNotes: [], createdBy: designer._id });
  }
  if (dressBom.sections.length === 0) {
    const dressColours = dressStyle.colours;
    dressBom.sections = [
      { sectionName: 'Fabric', items: [
        { itemNo: 1, fabricRef: fabrics['FAB-WVN-003']._id, description: 'Viscose Crepe 140gsm - Body', placement: 'Body, sleeves, skirt panels', qty: 2.5, unit: 'metres',
          colorwayValues: dressColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name })) },
      ]},
      { sectionName: 'Trim', items: [
        { itemNo: 1, trimRef: trims['TRM-THR-001']._id, description: 'Sewing Thread - Matched', placement: 'All seams', qty: 1, unit: 'cone',
          colorwayValues: dressColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name + ' match' })) },
        { itemNo: 2, trimRef: trims['TRM-ZIP-001']._id, description: 'Invisible Zip 55cm', placement: 'Centre back', qty: 1, unit: 'pcs',
          colorwayValues: dressColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name + ' match' })) },
      ]},
      { sectionName: 'Labels', items: [
        { itemNo: 1, trimRef: trims['TRM-LBL-001']._id, description: 'Woven Main Label', placement: 'Centre back neck', qty: 1, unit: 'pcs',
          colorwayValues: dressColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 2, trimRef: trims['TRM-LBL-002']._id, description: 'Printed Care Label', placement: 'Left side seam', qty: 1, unit: 'pcs',
          colorwayValues: dressColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 3, trimRef: trims['TRM-LBL-003']._id, description: 'Size Tab', placement: 'Centre back neck (below main)', qty: 1, unit: 'pcs',
          colorwayValues: dressColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'White ground' })) },
      ]},
      { sectionName: 'Branding', items: [
        { itemNo: 1, artworkRef: artworks['ART-PRT-001']._id, description: 'Tropical Leaf AOP', placement: 'Full garment all-over print', qty: 1, unit: 'pcs',
          colorwayValues: dressColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name === 'Blush Pink' ? 'Pink ground / green leaf' : 'Blue ground / white leaf' })) },
      ]},
      { sectionName: 'Packaging', items: [
        { itemNo: 1, artworkRef: artworks['ART-HNG-001']._id, description: 'Recycled Card Hangtag', placement: 'Left side seam loop', qty: 1, unit: 'pcs',
          colorwayValues: dressColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 2, artworkRef: artworks['ART-PKG-001']._id, description: 'Polybag + Header Card', placement: 'Final pack', qty: 1, unit: 'pcs',
          colorwayValues: dressColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
      ]},
      { sectionName: 'Make', items: [
        { itemNo: 1, description: 'French Seam Finish', placement: 'Side seams and shoulder seams', qty: 1, unit: 'process' },
        { itemNo: 2, description: 'Rolled Hem', placement: 'Bottom hem 3mm roll', qty: 1, unit: 'process' },
      ]},
    ];
    dressBom.makeNotes = ['French seams throughout for clean finish on sheer fabric', 'Self-fabric belt with D-ring closure'];
    await dressBom.save();
    log('BOM: L10SS26-DRESS-001 (6 sections, 10 items)');
  }

  // ─── BOM: Relaxed Hoodie ──────────────────────────────
  const hoodieStyle = styles['L10SS26-HOODIE-001'];
  let hoodieBom = await BOM.findOne({ styleId: hoodieStyle._id });
  if (!hoodieBom) {
    hoodieBom = await BOM.create({ styleId: hoodieStyle._id, sections: [], makeNotes: [], createdBy: designer._id });
  }
  if (hoodieBom.sections.length === 0) {
    const hoodieColours = hoodieStyle.colours;
    hoodieBom.sections = [
      { sectionName: 'Fabric', items: [
        { itemNo: 1, fabricRef: fabrics['FAB-KNT-002']._id, description: 'French Terry 280gsm - Body', placement: 'Body, sleeves, hood', qty: 1.8, unit: 'metres',
          colorwayValues: hoodieColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name })) },
        { itemNo: 2, fabricRef: fabrics['FAB-KNT-003']._id, description: 'Rib 1x1 200gsm - Cuffs & Hem', placement: 'Cuffs, waistband', qty: 0.3, unit: 'metres',
          colorwayValues: hoodieColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name + ' self' })) },
      ]},
      { sectionName: 'Trim', items: [
        { itemNo: 1, trimRef: trims['TRM-THR-001']._id, description: 'Sewing Thread - Matched', placement: 'All seams', qty: 2, unit: 'cone',
          colorwayValues: hoodieColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name + ' match' })) },
        { itemNo: 2, trimRef: trims['TRM-ELA-001']._id, description: 'Drawcord Elastic', placement: 'Hood opening', qty: 1, unit: 'pcs',
          colorwayValues: hoodieColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Tone-on-tone' })) },
      ]},
      { sectionName: 'Labels', items: [
        { itemNo: 1, trimRef: trims['TRM-LBL-001']._id, description: 'Woven Main Label', placement: 'Centre back neck', qty: 1, unit: 'pcs',
          colorwayValues: hoodieColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 2, trimRef: trims['TRM-LBL-002']._id, description: 'Printed Care Label', placement: 'Left side seam', qty: 1, unit: 'pcs',
          colorwayValues: hoodieColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 3, trimRef: trims['TRM-LBL-003']._id, description: 'Size Tab', placement: 'Centre back neck (below main)', qty: 1, unit: 'pcs',
          colorwayValues: hoodieColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'White ground' })) },
      ]},
      { sectionName: 'Branding', items: [
        { itemNo: 1, artworkRef: artworks['ART-EMB-001']._id, description: 'LTD Logo Embroidery', placement: 'Left chest, 8cm from CF', qty: 1, unit: 'pcs',
          colorwayValues: hoodieColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name === 'Ecru' ? 'Navy thread' : 'White thread' })) },
      ]},
      { sectionName: 'Packaging', items: [
        { itemNo: 1, artworkRef: artworks['ART-HNG-001']._id, description: 'Recycled Card Hangtag', placement: 'Left side seam loop', qty: 1, unit: 'pcs',
          colorwayValues: hoodieColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 2, artworkRef: artworks['ART-PKG-001']._id, description: 'Polybag + Header Card', placement: 'Final pack', qty: 1, unit: 'pcs',
          colorwayValues: hoodieColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
      ]},
      { sectionName: 'Make', items: [
        { itemNo: 1, description: 'Flatlock Side Seams', placement: 'Side seams', qty: 1, unit: 'process' },
        { itemNo: 2, description: 'Coverstitch Hem & Cuffs', placement: 'Waistband and cuff attach', qty: 1, unit: 'process' },
        { itemNo: 3, description: 'Kangaroo Pocket Assembly', placement: 'Centre front pouch pocket', qty: 1, unit: 'process' },
      ]},
    ];
    hoodieBom.makeNotes = ['Kangaroo pocket with bartack reinforcement at openings', 'Brushed fleece inside, smooth jersey outside'];
    await hoodieBom.save();
    log('BOM: L10SS26-HOODIE-001 (6 sections, 13 items)');
  }

  // ─── BOM: Chino Short ─────────────────────────────────
  const shortStyle = styles['L10SS26-SHORT-001'];
  let shortBom = await BOM.findOne({ styleId: shortStyle._id });
  if (!shortBom) {
    shortBom = await BOM.create({ styleId: shortStyle._id, sections: [], makeNotes: [], createdBy: designer._id });
  }
  if (shortBom.sections.length === 0) {
    const shortColours = shortStyle.colours;
    shortBom.sections = [
      { sectionName: 'Fabric', items: [
        { itemNo: 1, fabricRef: fabrics['FAB-WVN-002']._id, description: 'Twill Chino 230gsm - Body', placement: 'Body panels, waistband, pockets', qty: 1.4, unit: 'metres',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name })) },
        { itemNo: 2, fabricRef: fabrics['FAB-WVN-001']._id, description: 'Poplin 120gsm - Pocket Lining', placement: 'Front & back pocket bags', qty: 0.4, unit: 'metres',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'White' })) },
      ]},
      { sectionName: 'Trim', items: [
        { itemNo: 1, trimRef: trims['TRM-THR-001']._id, description: 'Sewing Thread - Matched', placement: 'All seams', qty: 1, unit: 'cone',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name + ' match' })) },
        { itemNo: 2, trimRef: trims['TRM-BTN-001']._id, description: 'Corozo 4-Hole Button', placement: 'Waistband closure', qty: 1, unit: 'pcs',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name === 'Stone' ? 'Natural' : 'Dark' })) },
        { itemNo: 3, trimRef: trims['TRM-ELA-001']._id, description: 'Woven Waist Elastic (internal)', placement: 'Inside waistband back half', qty: 1, unit: 'pcs',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Black' })) },
        { itemNo: 4, trimRef: trims['TRM-ZIP-001']._id, description: 'Zip Fly 15cm', placement: 'Centre front fly', qty: 1, unit: 'pcs',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name + ' match' })) },
      ]},
      { sectionName: 'Labels', items: [
        { itemNo: 1, trimRef: trims['TRM-LBL-001']._id, description: 'Woven Main Label', placement: 'Centre back waistband', qty: 1, unit: 'pcs',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 2, trimRef: trims['TRM-LBL-002']._id, description: 'Printed Care Label', placement: 'Left side seam', qty: 1, unit: 'pcs',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 3, trimRef: trims['TRM-LBL-003']._id, description: 'Size Tab', placement: 'Centre back waistband (below main)', qty: 1, unit: 'pcs',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'White ground' })) },
      ]},
      { sectionName: 'Branding', items: [
        { itemNo: 1, artworkRef: artworks['ART-LBL-001']._id, description: 'LTD Brand Label (leather patch)', placement: 'Centre back waistband external', qty: 1, unit: 'pcs',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Embossed tan' })) },
      ]},
      { sectionName: 'Packaging', items: [
        { itemNo: 1, artworkRef: artworks['ART-HNG-001']._id, description: 'Recycled Card Hangtag', placement: 'Belt loop', qty: 1, unit: 'pcs',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 2, artworkRef: artworks['ART-PKG-001']._id, description: 'Polybag + Header Card', placement: 'Final pack', qty: 1, unit: 'pcs',
          colorwayValues: shortColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
      ]},
      { sectionName: 'Make', items: [
        { itemNo: 1, description: 'Flat-felled Inseam', placement: 'Inseam and outseam', qty: 1, unit: 'process' },
        { itemNo: 2, description: 'Bartack Reinforcement', placement: 'Pocket corners, fly base, belt loops', qty: 1, unit: 'process' },
      ]},
    ];
    shortBom.makeNotes = ['Garment dyed after sewing', '7 belt loops evenly spaced on waistband'];
    await shortBom.save();
    log('BOM: L10SS26-SHORT-001 (6 sections, 14 items)');
  }

  // ─── BOM: Quilted Puffer Jacket ────────────────────────
  const jacketStyle = styles['L10AW26-JACK-001'];
  let jacketBom = await BOM.findOne({ styleId: jacketStyle._id });
  if (!jacketBom) {
    jacketBom = await BOM.create({ styleId: jacketStyle._id, sections: [], makeNotes: [], createdBy: designer._id });
  }
  if (jacketBom.sections.length === 0) {
    const jacketColours = jacketStyle.colours;
    jacketBom.sections = [
      { sectionName: 'Fabric', items: [
        { itemNo: 1, description: 'Nylon Ripstop 70gsm - Outer Shell', placement: 'Outer body, sleeves, hood', qty: 2.8, unit: 'metres',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name })) },
        { itemNo: 2, fabricRef: fabrics['FAB-NWN-001']._id, description: 'Recycled Poly Wadding 80gsm', placement: 'Between shell and lining', qty: 2.5, unit: 'metres',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'White' })) },
        { itemNo: 3, description: 'Poly Taffeta Lining 50gsm', placement: 'Full body & sleeve lining', qty: 2.5, unit: 'metres',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name === 'Black' ? 'Black' : 'Olive' })) },
      ]},
      { sectionName: 'Trim', items: [
        { itemNo: 1, trimRef: trims['TRM-THR-001']._id, description: 'Sewing Thread - Matched', placement: 'All seams', qty: 3, unit: 'cone',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name + ' match' })) },
        { itemNo: 2, trimRef: trims['TRM-ZIP-001']._id, description: 'YKK Vislon Zip #5 - Front', placement: 'Centre front opening', qty: 1, unit: 'pcs',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name + ' match' })) },
        { itemNo: 3, trimRef: trims['TRM-SNP-001']._id, description: 'Snap Button 15mm - Storm Flap', placement: 'Front storm flap (5 per garment)', qty: 5, unit: 'pcs',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Matte ' + c.name })) },
        { itemNo: 4, trimRef: trims['TRM-ELA-001']._id, description: 'Internal Drawcord - Hem', placement: 'Bottom hem channel', qty: 1, unit: 'pcs',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: c.name + ' match' })) },
      ]},
      { sectionName: 'Labels', items: [
        { itemNo: 1, trimRef: trims['TRM-LBL-001']._id, description: 'Woven Main Label', placement: 'Centre back neck', qty: 1, unit: 'pcs',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 2, trimRef: trims['TRM-LBL-002']._id, description: 'Printed Care Label', placement: 'Left internal pocket', qty: 1, unit: 'pcs',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 3, trimRef: trims['TRM-LBL-003']._id, description: 'Size Tab', placement: 'Centre back neck (below main)', qty: 1, unit: 'pcs',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'White ground' })) },
      ]},
      { sectionName: 'Branding', items: [
        { itemNo: 1, artworkRef: artworks['ART-EMB-001']._id, description: 'LTD Logo Embroidery', placement: 'Left chest, 8cm from CF', qty: 1, unit: 'pcs',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'White thread' })) },
      ]},
      { sectionName: 'Packaging', items: [
        { itemNo: 1, artworkRef: artworks['ART-HNG-001']._id, description: 'Recycled Card Hangtag', placement: 'Front zip pull', qty: 1, unit: 'pcs',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
        { itemNo: 2, artworkRef: artworks['ART-PKG-001']._id, description: 'Polybag + Header Card', placement: 'Final pack', qty: 1, unit: 'pcs',
          colorwayValues: jacketColours.map(c => ({ colourId: c._id, colourName: c.name, value: 'Standard' })) },
      ]},
      { sectionName: 'Make', items: [
        { itemNo: 1, description: 'Horizontal Quilt Stitching', placement: '10cm spacing across body & sleeves', qty: 1, unit: 'process' },
        { itemNo: 2, description: 'Bound Seam Finish (internal)', placement: 'All internal seam edges', qty: 1, unit: 'process' },
        { itemNo: 3, description: 'Welt Pocket Assembly', placement: '2 front welt pockets with zip', qty: 1, unit: 'process' },
      ]},
    ];
    jacketBom.makeNotes = ['Down-proof stitch density on quilt lines', 'Internal chest pocket with zip', 'Detachable hood with snap buttons'];
    await jacketBom.save();
    log('BOM: L10AW26-JACK-001 (6 sections, 17 items)');
  }

  // Ensure remaining styles (Cable Knit, Blazer) have a BOM record
  for (const [key, style] of Object.entries(styles)) {
    const bomExists = await BOM.findOne({ styleId: style._id });
    if (!bomExists) {
      await BOM.create({ styleId: style._id, sections: [], makeNotes: [], createdBy: designer._id });
    }
  }

  // ─── VENDOR ALLOCATIONS ───────────────────────────────
  console.log('\n🤝 Vendor Allocations');
  const ss26Styles = Object.values(styles).filter(s => s.season?.toString() === seasons['SS26']._id.toString());
  const aw26Styles = Object.values(styles).filter(s => s.season?.toString() === seasons['AW26']._id.toString());

  const allocData = [
    { vendor: vendors['VND-0001']._id, season: seasons['SS26']._id, collection: 'Mainline', allocatedStyles: ss26Styles.filter(s => s.collection === 'Mainline').map(s => s._id), status: 'confirmed', allocatedBy: merch._id },
    { vendor: vendors['VND-0002']._id, season: seasons['SS26']._id, collection: 'Diffusion', allocatedStyles: ss26Styles.filter(s => s.collection === 'Diffusion').map(s => s._id), status: 'confirmed', allocatedBy: merch._id },
    { vendor: vendors['VND-0001']._id, season: seasons['SS26']._id, collection: 'Collab', allocatedStyles: ss26Styles.filter(s => s.collection === 'Collab').map(s => s._id), status: 'confirmed', allocatedBy: merch._id },
    { vendor: vendors['VND-0001']._id, season: seasons['AW26']._id, collection: 'Premium', allocatedStyles: aw26Styles.filter(s => s.collection === 'Premium').map(s => s._id), status: 'proposed', allocatedBy: merch._id },
    { vendor: vendors['VND-0003']._id, season: seasons['AW26']._id, collection: 'Mainline', allocatedStyles: aw26Styles.filter(s => s.collection === 'Mainline').map(s => s._id), status: 'proposed', allocatedBy: merch._id },
  ];
  const existingAllocCount = await VendorAllocation.countDocuments();
  if (existingAllocCount === 0) {
    for (const a of allocData) {
      await VendorAllocation.create(a);
    }
    log(`Vendor allocations: ${allocData.length} created`);
  }

  // ─── SAMPLES ──────────────────────────────────────────
  console.log('\n🧪 Samples');
  const samplesData = [
    { style: teeStyle._id, vendor: vendors['VND-0001']._id, sampleType: 'fit', round: 1, status: 'approved', overallNotes: 'Fit approved with minor comments on shoulder drop. See fit comments.', reviewedBy: designer._id, reviewedDate: new Date('2026-02-15'), receivedDate: new Date('2026-02-10') },
    { style: teeStyle._id, vendor: vendors['VND-0001']._id, sampleType: 'fit', round: 2, status: 'approved', overallNotes: 'Corrections applied. Fit now approved for size set.', reviewedBy: designer._id, reviewedDate: new Date('2026-03-01'), receivedDate: new Date('2026-02-25') },
    { style: teeStyle._id, vendor: vendors['VND-0001']._id, sampleType: 'size_set', round: 1, status: 'in_review', overallNotes: 'Full size set received. Measuring in progress.', receivedDate: new Date('2026-03-20') },
    { style: teeStyle._id, vendor: vendors['VND-0001']._id, sampleType: 'pp', round: 1, status: 'requested', overallNotes: 'PP sample needed in White and Navy colorways. Production fabric to be used.' },
    { style: styles['L10SS26-DRESS-001']._id, vendor: vendors['VND-0002']._id, sampleType: 'fit', round: 1, status: 'submitted', overallNotes: 'First fit sample shipped. ETA 5 days.' },
    { style: styles['L10AW26-JACK-001']._id, vendor: vendors['VND-0001']._id, sampleType: 'fit', round: 1, status: 'requested', overallNotes: 'Initial fit sample requested for Black colorway.' },
  ];
  const sampleDocs = {};
  let createdSampleCount = 0;
  for (const s of samplesData) {
    let sample = await Sample.findOne({ style: s.style, sampleType: s.sampleType, round: s.round });
    if (!sample) {
      sample = await Sample.create(s);
      createdSampleCount += 1;
    }
    sampleDocs[`${String(s.style)}:${s.sampleType}:${s.round}`] = sample;
  }
  if (createdSampleCount > 0) {
    log(`Samples: ${createdSampleCount} created across 3 styles`);
  }

  // ─── FIT COMMENTS ─────────────────────────────────────
  console.log('\n💬 Fit Comments');
  const existingFitCommentCount = await FitComment.countDocuments();
  if (existingFitCommentCount === 0) {
    const fitSample1 = sampleDocs[`${String(teeStyle._id)}:fit:1`];
    const fitSample2 = sampleDocs[`${String(teeStyle._id)}:fit:2`];
    const fitCommentsData = [
      { style: teeStyle._id, sample: fitSample1._id, round: 1, commentType: 'fit', area: 'Shoulder', comment: 'Shoulder drop is 1cm too wide on size M. Reduce across shoulder by 1cm for all sizes.', createdBy: designer._id },
      { style: teeStyle._id, sample: fitSample1._id, round: 1, commentType: 'construction', area: 'Hem', comment: 'Hem curl visible after washing. Apply steam press or consider twin-needle coverstitch instead of single needle.', createdBy: production._id },
      { style: teeStyle._id, sample: fitSample1._id, round: 1, commentType: 'fit', area: 'Body Length', comment: 'Body length is within tolerance. Approved.', createdBy: designer._id, isResolved: true, resolvedBy: designer._id, resolvedAt: new Date('2026-02-16') },
      { style: teeStyle._id, sample: fitSample1._id, round: 1, commentType: 'grading', area: 'Grade Rule', comment: 'Grade between XS-S seems too tight (only 2cm). Increase chest grade to 3cm for all size breaks.', createdBy: designer._id },
      { style: teeStyle._id, sample: fitSample2._id, round: 2, commentType: 'fit', area: 'Shoulder', comment: 'Shoulder correction applied correctly. Fit now approved.', createdBy: designer._id, isResolved: true, resolvedBy: designer._id, resolvedAt: new Date('2026-03-01') },
      { style: teeStyle._id, sample: fitSample2._id, round: 2, commentType: 'construction', area: 'Hem', comment: 'Coverstitch applied. No more curl. Approved.', createdBy: production._id, isResolved: true, resolvedBy: production._id, resolvedAt: new Date('2026-03-01') },
      { style: styles['L10SS26-DRESS-001']._id, sample: null, round: 1, commentType: 'pattern', area: 'Bodice', comment: 'Bust dart angle to be adjusted 5 degrees for better drape. Pattern update required before first sample.', createdBy: designer._id },
    ];
    for (const c of fitCommentsData) { await FitComment.create(c); }
    log(`Fit comments: ${fitCommentsData.length} across 2 styles`);
  }

  // ─── PP COMMENTS ──────────────────────────────────────
  console.log('\n🎨 PP Comments');
  const existingPPCommentCount = await PPComment.countDocuments();
  if (existingPPCommentCount === 0) {
    const ppCommentsData = [
      { style: teeStyle._id, colourId: teeStyle.colours[0]._id, round: 1, commentType: 'color_match', component: 'Body Fabric', comment: 'White body fabric matches Pantone 11-0601 TCX. Approved.', createdBy: designer._id, isResolved: true },
      { style: teeStyle._id, colourId: teeStyle.colours[2]._id, round: 1, commentType: 'color_match', component: 'Body Fabric', comment: 'Navy shade is slightly too purple. Need to re-dip closer to 19-3933 TCX. Send updated lab dip.', createdBy: designer._id },
      { style: teeStyle._id, colourId: teeStyle.colours[3]._id, round: 1, commentType: 'fabric', component: 'Body Fabric', comment: 'Sage Green lab dip pending. Cannot proceed to PP until approved.', createdBy: merch._id },
      { style: teeStyle._id, colourId: teeStyle.colours[1]._id, round: 1, commentType: 'trim', component: 'Embroidery Thread', comment: 'White embroidery thread on Black body approved. Good contrast.', createdBy: designer._id, isResolved: true },
    ];
    for (const c of ppCommentsData) { await PPComment.create(c); }
    log(`PP comments: ${ppCommentsData.length} for Tee colorways`);
  }

  // ─── COSTING SCENARIOS ────────────────────────────────
  console.log('\n💰 Costing Scenarios');
  const existingCostingCount = await CostingScenario.countDocuments();
  if (existingCostingCount === 0) {
    const teeBomFresh = await BOM.findOne({ styleId: teeStyle._id });
    const teeLineItems = [];
    for (const section of teeBomFresh.sections) {
      for (const item of section.items) {
        teeLineItems.push({
          bomItemId: item._id,
          bomSection: section.sectionName,
          description: item.description,
          fabricRef: item.fabricRef,
          trimRef: item.trimRef,
        });
      }
    }

    const costingData = [
      { style: teeStyle._id, vendor: vendors['VND-0001']._id, version: 1, status: 'submitted',
        lineItems: teeLineItems.map(li => ({
          ...li,
          options: [{ optionName: 'Standard', unitCost: li.bomSection === 'Fabric' ? 2.80 : li.bomSection === 'Trim' ? 0.15 : li.bomSection === 'Labels' ? 0.08 : li.bomSection === 'Branding' ? 0.45 : li.bomSection === 'Packaging' ? 0.12 : 0.50, currency: 'USD', moq: 500, leadTimeDays: 45 }],
        })),
        laborCost: 2.50, overheadPercent: 8, freightCost: 0.80, dutyPercent: 12,
        totalFOB: 9.93, totalLanded: 12.50, margin: 50.0,
        submittedBy: vendorUser1._id, submittedDate: new Date('2026-02-01'),
        notes: 'Standard pricing. MOQ 500 pcs/colour. Can do 1000+ for 5% discount.' },
      { style: teeStyle._id, vendor: vendors['VND-0002']._id, version: 1, status: 'submitted',
        lineItems: teeLineItems.map(li => ({
          ...li,
          options: [{ optionName: 'Standard', unitCost: li.bomSection === 'Fabric' ? 2.50 : li.bomSection === 'Trim' ? 0.12 : li.bomSection === 'Labels' ? 0.07 : li.bomSection === 'Branding' ? 0.40 : li.bomSection === 'Packaging' ? 0.10 : 0.45, currency: 'USD', moq: 1000, leadTimeDays: 50 }],
        })),
        laborCost: 2.20, overheadPercent: 10, freightCost: 1.10, dutyPercent: 12,
        totalFOB: 8.84, totalLanded: 11.70, margin: 53.2,
        submittedBy: vendorUser2._id, submittedDate: new Date('2026-02-05'),
        notes: 'Competitive pricing but higher MOQ. Lead time 50 days.' },
      { style: styles['L10AW26-JACK-001']._id, vendor: vendors['VND-0001']._id, version: 1, status: 'draft',
        lineItems: [
          { bomSection: 'Fabric', description: 'Outer Shell - Nylon Ripstop', options: [{ optionName: 'Standard', unitCost: 5.50, currency: 'USD' }] },
          { bomSection: 'Fabric', description: 'Lining - Poly Taffeta', options: [{ optionName: 'Standard', unitCost: 1.80, currency: 'USD' }] },
          { bomSection: 'Fabric', description: 'Wadding - Recycled Poly', options: [{ optionName: 'Standard', unitCost: 2.20, currency: 'USD' }] },
          { bomSection: 'Trim', description: 'YKK Vislon Zip #5', options: [{ optionName: 'YKK', unitCost: 1.50, currency: 'USD' }, { optionName: 'SBS Generic', unitCost: 0.85, currency: 'USD' }] },
        ],
        laborCost: 8.50, overheadPercent: 10, freightCost: 2.00, dutyPercent: 12,
        totalFOB: 28.00, totalLanded: 35.84, margin: 57.8,
        notes: 'Draft — awaiting final BOM confirmation before submitting.' },
    ];
    for (const c of costingData) { await CostingScenario.create(c); }
    log(`Costing scenarios: ${costingData.length} (2 competing quotes for Tee, 1 draft for Jacket)`);
  }

  // ─── APPROVAL RECORDS ──────────────────────────────────
  console.log('\n✅ Approval Records');
  const existingApprovalCount = await Approval.countDocuments();
  if (existingApprovalCount === 0) {
    const approvalsData = [
      // Tee (approved) — full history through all stages
      { styleId: teeStyle._id, approvalType: 'style', currentStage: 'completed', submittedBy: designer._id,
        history: [
          { stage: 'design_review', action: 'submitted', by: designer._id, comment: 'Ready for design review. BOM and spec complete.', date: new Date('2026-01-20') },
          { stage: 'design_review', action: 'approved', by: designer._id, comment: 'Design approved. Colours and BOM look good.', date: new Date('2026-01-22') },
          { stage: 'production_review', action: 'approved', by: production._id, comment: 'BOM feasible. Fabric and trims available. Proceed.', date: new Date('2026-01-25') },
          { stage: 'final_approval', action: 'approved', by: merch._id, comment: 'Pricing approved. Margin target met. Go to production.', date: new Date('2026-01-28') },
        ] },
      // Dress (design_review) — just submitted
      { styleId: styles['L10SS26-DRESS-001']._id, approvalType: 'style', currentStage: 'design_review', submittedBy: designer._id,
        history: [
          { stage: 'design_review', action: 'submitted', by: designer._id, comment: 'Submitting for design review. AOP print colourways pending final selection.', date: new Date('2026-03-10') },
        ] },
      // Hoodie (production_review) — passed design review
      { styleId: styles['L10SS26-HOODIE-001']._id, approvalType: 'style', currentStage: 'production_review', submittedBy: designer._id,
        history: [
          { stage: 'design_review', action: 'submitted', by: designer._id, comment: 'Collab hoodie ready for review. Artist print concept approved externally.', date: new Date('2026-02-15') },
          { stage: 'design_review', action: 'approved', by: admin._id, comment: 'Design approved. Proceed to production review for BOM verification.', date: new Date('2026-02-18') },
        ] },
      // Jacket (final_approval) — passed design + production review
      { styleId: styles['L10AW26-JACK-001']._id, approvalType: 'style', currentStage: 'final_approval', submittedBy: designer._id,
        history: [
          { stage: 'design_review', action: 'submitted', by: designer._id, comment: 'AW26 puffer jacket ready for review. Premium range key style.', date: new Date('2026-03-01') },
          { stage: 'design_review', action: 'approved', by: designer._id, comment: 'Design approved. Quilting pattern and colourways confirmed.', date: new Date('2026-03-03') },
          { stage: 'production_review', action: 'approved', by: production._id, comment: 'BOM reviewed. Nylon ripstop sourcing confirmed with Goldtex. Lead time 50 days.', date: new Date('2026-03-07') },
        ] },
      // Blazer (rejected) — rejected at design review
      { styleId: styles['L10SS26-BLAZE-001']._id, approvalType: 'style', currentStage: 'design_review', submittedBy: designer._id,
        history: [
          { stage: 'design_review', action: 'submitted', by: designer._id, comment: 'Linen blazer for SS26 Mainline. Relaxed fit.', date: new Date('2026-03-05') },
          { stage: 'design_review', action: 'rejected', by: admin._id, comment: 'Pattern proportions need revision. Shoulder line too structured for the relaxed aesthetic. Lapel width should be narrower. Please revise and resubmit.', date: new Date('2026-03-08') },
        ] },
      // Tee — costing approval (submitted for cost_review)
      { styleId: teeStyle._id, approvalType: 'costing', currentStage: 'cost_review', submittedBy: merch._id,
        history: [
          { stage: 'cost_review', action: 'submitted', by: merch._id, comment: 'Two vendor quotes received for Classic Crew Tee. Ready for cost comparison and selection.', date: new Date('2026-02-10') },
        ] },
      // Tee — sample approval (submitted for sample_review)
      { styleId: teeStyle._id, approvalType: 'sample', currentStage: 'sample_review', submittedBy: designer._id,
        history: [
          { stage: 'sample_review', action: 'submitted', by: designer._id, comment: 'Size set sample received and measuring complete. Requesting formal sign-off.', date: new Date('2026-03-22') },
        ] },
      // Artwork — vendor-submitted print (pending design_review)
      { artworkId: artworks['ART-PRT-002']._id, approvalType: 'artwork', currentStage: 'design_review', submittedBy: vendorUser1._id,
        history: [
          { stage: 'design_review', action: 'submitted', by: vendorUser1._id, comment: 'Vendor-submitted abstract geometric print for AW26 Premium range.', date: new Date('2026-04-01') },
        ] },
      // Artwork — vendor-submitted embroidery (pending design_review)
      { artworkId: artworks['ART-EMB-002']._id, approvalType: 'artwork', currentStage: 'design_review', submittedBy: vendorUser2._id,
        history: [
          { stage: 'design_review', action: 'submitted', by: vendorUser2._id, comment: 'Floral embroidery design for shoulder placement on AW26 knitwear.', date: new Date('2026-04-05') },
        ] },
    ];
    for (const a of approvalsData) { await Approval.create(a); }
    log(`Approval records: ${approvalsData.length} (5 style + 1 costing + 1 sample + 2 artwork)`);
  }

  // ─── ADDITIONAL COSTING SCENARIOS ─────────────────────
  console.log('\n💰 Additional Costing');
  const existingDressCostingCount = await CostingScenario.countDocuments({ style: styles['L10SS26-DRESS-001']._id });
  if (existingDressCostingCount === 0) {
    await CostingScenario.create({
      style: styles['L10SS26-DRESS-001']._id, vendor: vendors['VND-0002']._id, version: 1, status: 'submitted',
      lineItems: [
        { bomSection: 'Fabric', description: 'Viscose Crepe 140gsm - Body', options: [{ optionName: 'Standard', unitCost: 3.20, currency: 'USD', moq: 500, leadTimeDays: 50 }] },
        { bomSection: 'Trim', description: 'Sewing Thread + Invisible Zip', options: [{ optionName: 'Standard', unitCost: 0.65, currency: 'USD', moq: 500, leadTimeDays: 50 }] },
        { bomSection: 'Labels', description: 'Main + Care + Size (set)', options: [{ optionName: 'Standard', unitCost: 0.22, currency: 'USD', moq: 500, leadTimeDays: 50 }] },
        { bomSection: 'Branding', description: 'AOP Tropical Print', options: [{ optionName: 'Rotary', unitCost: 1.80, currency: 'USD', moq: 300, leadTimeDays: 55 }, { optionName: 'Digital', unitCost: 2.40, currency: 'USD', moq: 100, leadTimeDays: 45 }] },
        { bomSection: 'Packaging', description: 'Hangtag + Polybag', options: [{ optionName: 'Standard', unitCost: 0.20, currency: 'USD', moq: 500, leadTimeDays: 50 }] },
      ],
      laborCost: 4.50, overheadPercent: 10, freightCost: 1.20, dutyPercent: 12,
      totalFOB: 13.57, totalLanded: 17.40, margin: 68.4,
      submittedBy: vendorUser2._id, submittedDate: new Date('2026-03-15'),
      notes: 'Viscose crepe needs careful handling. Rotary print option is more cost-effective at 500+ MOQ.'
    });
    log('Costing: L10SS26-DRESS-001 (1 scenario from Pacific Apparel)');
  }

  const existingHoodieCostingCount = await CostingScenario.countDocuments({ style: styles['L10SS26-HOODIE-001']._id });
  if (existingHoodieCostingCount === 0) {
    await CostingScenario.create({
      style: styles['L10SS26-HOODIE-001']._id, vendor: vendors['VND-0001']._id, version: 1, status: 'draft',
      lineItems: [
        { bomSection: 'Fabric', description: 'French Terry 280gsm - Body', options: [{ optionName: 'Standard', unitCost: 4.20, currency: 'USD', moq: 500, leadTimeDays: 45 }] },
        { bomSection: 'Fabric', description: 'Rib 1x1 200gsm - Cuffs & Hem', options: [{ optionName: 'Standard', unitCost: 0.90, currency: 'USD', moq: 500, leadTimeDays: 45 }] },
        { bomSection: 'Trim', description: 'Thread + Drawcord', options: [{ optionName: 'Standard', unitCost: 0.35, currency: 'USD', moq: 500, leadTimeDays: 45 }] },
        { bomSection: 'Labels', description: 'Main + Care + Size (set)', options: [{ optionName: 'Standard', unitCost: 0.22, currency: 'USD', moq: 500, leadTimeDays: 45 }] },
        { bomSection: 'Branding', description: 'Logo Embroidery', options: [{ optionName: 'Standard', unitCost: 0.45, currency: 'USD', moq: 500, leadTimeDays: 45 }] },
        { bomSection: 'Packaging', description: 'Hangtag + Polybag', options: [{ optionName: 'Standard', unitCost: 0.20, currency: 'USD', moq: 500, leadTimeDays: 45 }] },
      ],
      laborCost: 3.80, overheadPercent: 8, freightCost: 0.90, dutyPercent: 12,
      totalFOB: 13.02, totalLanded: 16.50, margin: 65.6,
      notes: 'Draft costing. Awaiting Collab print cost from artist partnership agreement.'
    });
    log('Costing: L10SS26-HOODIE-001 (1 draft scenario from Goldtex)');
  }

  // ─── SUMMARY ──────────────────────────────────────────
  console.log('\n' + '═'.repeat(55));
  console.log('  SEED COMPLETE — Test Login Credentials:');
  console.log('═'.repeat(55));
  console.log('  admin@ltdplm.com      / admin123       (Admin)');
  console.log('  designer@ltdplm.com   / designer123    (Designer)');
  console.log('  merch@ltdplm.com      / merch123       (Merchandiser)');
  console.log('  production@ltdplm.com / production123   (Production)');
  console.log('  viewer@ltdplm.com     / viewer123      (Viewer)');
  console.log('  vendor1@ltdplm.com    / vendor123      (Vendor: Goldtex)');
  console.log('  vendor2@ltdplm.com    / vendor123      (Vendor: Pacific)');
  console.log('═'.repeat(55));
  console.log(`  Seasons:    ${await Season.countDocuments()}`);
  console.log(`  Mills:      ${await Mill.countDocuments()}`);
  console.log(`  Fabrics:    ${await Fabric.countDocuments()}`);
  console.log(`  Fab-Mills:  ${await FabricMillSource.countDocuments()}`);
  console.log(`  Trims:      ${await Trim.countDocuments()}`);
  console.log(`  Artworks:   ${await Artwork.countDocuments()}`);
  console.log(`  Colors:     ${await Color.countDocuments()}`);
  console.log(`  Vendors:    ${await Vendor.countDocuments()}`);
  console.log(`  Styles:     ${await Style.countDocuments()}`);
  console.log(`  BOMs:       ${await BOM.countDocuments()}`);
  console.log(`  Specs:      ${await Specification.countDocuments()}`);
  console.log(`  Allocs:     ${await VendorAllocation.countDocuments()}`);
  console.log(`  Samples:    ${await Sample.countDocuments()}`);
  console.log(`  Fit Cmts:   ${await FitComment.countDocuments()}`);
  console.log(`  PP Cmts:    ${await PPComment.countDocuments()}`);
  console.log(`  Costing:    ${await CostingScenario.countDocuments()}`);
  console.log(`  Approvals:  ${await Approval.countDocuments()}`);
  console.log('═'.repeat(55) + '\n');

  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
