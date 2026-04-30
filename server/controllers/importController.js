const XLSX = require('xlsx');
const AdmZip = require('adm-zip');
const path = require('path');
const Style = require('../models/Style');
const BOM = require('../models/BOM');
const Specification = require('../models/Specification');
const Fabric = require('../models/Fabric');
const Trim = require('../models/Trim');
const Artwork = require('../models/Artwork');
const Season = require('../models/Season');
const Vendor = require('../models/Vendor');
const Color = require('../models/Color');
const Mill = require('../models/Mill');

let s3Client = null;
let PutObjectCommand = null;
const S3_BUCKET = process.env.S3_BUCKET;

if (S3_BUCKET) {
  const { S3Client, PutObjectCommand: POC } = require('@aws-sdk/client-s3');
  s3Client = new S3Client({ region: process.env.AWS_REGION || 'ap-southeast-2' });
  PutObjectCommand = POC;
}

function parseXlsx(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  return XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
}

function buildTemplate(columns) {
  const ws = XLSX.utils.aoa_to_sheet([columns]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

async function uploadBufferToS3(buffer, key, mimetype) {
  if (!s3Client) return null;
  await s3Client.send(new PutObjectCommand({
    Bucket: S3_BUCKET,
    Key: key,
    Body: buffer,
    ContentType: mimetype,
  }));
  const region = process.env.AWS_REGION || 'ap-southeast-2';
  return `https://${S3_BUCKET}.s3.${region}.amazonaws.com/${key}`;
}

function buildImageMap(zipBuffer) {
  const map = new Map();
  if (!zipBuffer) return map;
  const zip = new AdmZip(zipBuffer);
  for (const entry of zip.getEntries()) {
    if (entry.isDirectory) continue;
    const ext = path.extname(entry.entryName).toLowerCase();
    if (!/^\.(jpeg|jpg|png|gif|webp|svg)$/.test(ext)) continue;
    const basename = path.basename(entry.entryName, ext);
    map.set(basename.trim(), { buffer: entry.getData(), ext, mime: `image/${ext.slice(1).replace('jpg', 'jpeg')}` });
  }
  return map;
}

const STYLE_COLUMNS = [
  'styleNo', 'description', 'label', 'designNo', 'brand', 'story', 'license',
  'department', 'designer', 'category', 'subCategory', 'type', 'subType',
  'gender', 'collection', 'costCenter', 'sellPrice', 'retailPrice',
  'altRetailPrice', 'sizeScaleName', 'sizes', 'tariff',
];

const FABRIC_COLUMNS = [
  'fabricId', 'supplierFabricId', 'name', 'construction', 'fiberContent', 'weightGSM',
  'yarnCount', 'finish', 'stretchPercent', 'cuttableWidth', 'mill',
  'price', 'priceCurrency', 'moq', 'mcq', 'leadTimeDays', 'qualityRating', 'tags',
];

const TRIM_COLUMNS = [
  'trimId', 'name', 'type', 'material', 'size', 'finish', 'supplier', 'tags',
];

const ARTWORK_COLUMNS = [
  'artworkId', 'name', 'type', 'dimensions', 'placement', 'tags',
];

const SEASON_COLUMNS = [
  'code', 'name', 'year', 'seasonType', 'status', 'startDate', 'endDate', 'collections',
];

const COLOR_COLUMNS = [
  'code', 'name', 'hexCode', 'pantoneRef', 'category', 'status',
];

const VENDOR_COLUMNS = [
  'vendorCode', 'companyName', 'contactPerson', 'email', 'phone',
  'street', 'city', 'country', 'capabilities', 'certifications',
  'paymentTerms', 'leadTimeDays', 'rating', 'status',
];

exports.downloadTemplate = async (req, res) => {
  const { type } = req.params;
  let columns;
  switch (type) {
    case 'styles': columns = STYLE_COLUMNS; break;
    case 'fabrics': columns = FABRIC_COLUMNS; break;
    case 'trims': columns = TRIM_COLUMNS; break;
    case 'artworks': columns = ARTWORK_COLUMNS; break;
    case 'seasons': columns = SEASON_COLUMNS; break;
    case 'colors': columns = COLOR_COLUMNS; break;
    case 'vendors': columns = VENDOR_COLUMNS; break;
    default: return res.status(400).json({ message: 'Invalid template type. Use: styles, fabrics, trims, artworks, seasons, colors, vendors' });
  }
  const buffer = buildTemplate(columns);
  res.setHeader('Content-Disposition', `attachment; filename=${type}-template.xlsx`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buffer);
};

exports.importStyles = async (req, res) => {
  try {
    const xlsxFile = req.files?.file?.[0];
    const zipFile = req.files?.images?.[0];
    if (!xlsxFile) return res.status(400).json({ message: 'XLSX file is required' });

    const rows = parseXlsx(xlsxFile.buffer);
    if (!rows.length) return res.status(400).json({ message: 'Spreadsheet is empty' });

    const imageMap = buildImageMap(zipFile?.buffer);

    const results = { created: 0, updated: 0, errors: [] };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      try {
        if (!row.styleNo) {
          results.errors.push({ row: rowNum, message: 'Missing styleNo' });
          continue;
        }

        const styleData = {};
        for (const col of STYLE_COLUMNS) {
          if (row[col] !== undefined && row[col] !== '') {
            if (col === 'sizes' || col === 'tags') {
              styleData[col] = String(row[col]).split(',').map(s => s.trim()).filter(Boolean);
            } else if (['sellPrice', 'retailPrice', 'altRetailPrice'].includes(col)) {
              styleData[col] = Number(row[col]) || 0;
            } else {
              styleData[col] = String(row[col]).trim();
            }
          }
        }

        let existing = await Style.findOne({ styleNo: styleData.styleNo });
        let isNew = false;

        if (existing) {
          Object.assign(existing, styleData, { updatedBy: req.user._id });
          await existing.save();
          results.updated++;
        } else {
          existing = await Style.create({ ...styleData, createdBy: req.user._id, updatedBy: req.user._id });
          await BOM.create({ styleId: existing._id, sections: [], makeNotes: [], createdBy: req.user._id });
          await Specification.create({ styleId: existing._id, measurements: [], sketches: [], createdBy: req.user._id });
          isNew = true;
          results.created++;
        }

        const imgData = imageMap.get(styleData.styleNo);
        if (imgData) {
          const s3Key = `styles/${Date.now()}-${Math.round(Math.random() * 1e9)}${imgData.ext}`;
          const url = await uploadBufferToS3(imgData.buffer, s3Key, imgData.mime);
          if (url) {
            existing.images.push({ url, isPrimary: existing.images.length === 0 });
            await existing.save();
          }
        }
      } catch (err) {
        const msg = err.code === 11000 ? 'Duplicate styleNo' : err.message;
        results.errors.push({ row: rowNum, styleNo: row.styleNo, message: msg });
      }
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.importFabrics = async (req, res) => {
  try {
    const xlsxFile = req.files?.file?.[0];
    if (!xlsxFile) return res.status(400).json({ message: 'XLSX file is required' });

    const rows = parseXlsx(xlsxFile.buffer);
    if (!rows.length) return res.status(400).json({ message: 'Spreadsheet is empty' });

    const NUMBER_COLS = ['weightGSM', 'stretchPercent', 'price', 'moq', 'mcq', 'leadTimeDays'];
    const results = { created: 0, updated: 0, errors: [] };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      try {
        if (!row.fabricId || !row.name) {
          results.errors.push({ row: rowNum, message: 'Missing fabricId or name' });
          continue;
        }

        const data = {};
        for (const col of FABRIC_COLUMNS) {
          if (row[col] !== undefined && row[col] !== '') {
            if (col === 'tags') {
              data[col] = String(row[col]).split(',').map(s => s.trim()).filter(Boolean);
            } else if (NUMBER_COLS.includes(col)) {
              data[col] = Number(row[col]) || 0;
            } else if (col === 'qualityRating') {
              const val = Number(row[col]) || 0;
              data[col] = Math.min(5, Math.max(0, val));
            } else if (col === 'mill') {
              const millRef = String(row[col]).trim();
              if (millRef) {
                const mill = await Mill.findOne({
                  $or: [{ millCode: millRef }, { companyName: { $regex: `^${millRef}$`, $options: 'i' } }],
                });
                if (mill) {
                  data.primaryMill = mill._id;
                } else {
                  results.errors.push({ row: rowNum, fabricId: row.fabricId, message: `Mill "${millRef}" not found` });
                  continue;
                }
              }
            } else {
              data[col] = String(row[col]).trim();
            }
          }
        }

        const existing = await Fabric.findOne({ fabricId: data.fabricId });
        if (existing) {
          Object.assign(existing, data);
          await existing.save();
          results.updated++;
        } else {
          await Fabric.create(data);
          results.created++;
        }
      } catch (err) {
        const msg = err.code === 11000 ? 'Duplicate fabricId' : err.message;
        results.errors.push({ row: rowNum, fabricId: row.fabricId, message: msg });
      }
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.importTrims = async (req, res) => {
  try {
    const xlsxFile = req.files?.file?.[0];
    if (!xlsxFile) return res.status(400).json({ message: 'XLSX file is required' });

    const rows = parseXlsx(xlsxFile.buffer);
    if (!rows.length) return res.status(400).json({ message: 'Spreadsheet is empty' });

    const results = { created: 0, updated: 0, errors: [] };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      try {
        if (!row.trimId || !row.name) {
          results.errors.push({ row: rowNum, message: 'Missing trimId or name' });
          continue;
        }

        const data = {};
        for (const col of TRIM_COLUMNS) {
          if (row[col] !== undefined && row[col] !== '') {
            if (col === 'tags') {
              data[col] = String(row[col]).split(',').map(s => s.trim()).filter(Boolean);
            } else {
              data[col] = String(row[col]).trim();
            }
          }
        }

        const existing = await Trim.findOne({ trimId: data.trimId });
        if (existing) {
          Object.assign(existing, data);
          await existing.save();
          results.updated++;
        } else {
          await Trim.create(data);
          results.created++;
        }
      } catch (err) {
        const msg = err.code === 11000 ? 'Duplicate trimId' : err.message;
        results.errors.push({ row: rowNum, trimId: row.trimId, message: msg });
      }
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.importArtworks = async (req, res) => {
  try {
    const xlsxFile = req.files?.file?.[0];
    if (!xlsxFile) return res.status(400).json({ message: 'XLSX file is required' });

    const rows = parseXlsx(xlsxFile.buffer);
    if (!rows.length) return res.status(400).json({ message: 'Spreadsheet is empty' });

    const VALID_TYPES = ['Label', 'Hangtag', 'Print', 'Embroidery', 'Packaging'];
    const results = { created: 0, updated: 0, errors: [] };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      try {
        if (!row.artworkId) {
          results.errors.push({ row: rowNum, message: 'Missing artworkId' });
          continue;
        }

        const data = {};
        for (const col of ARTWORK_COLUMNS) {
          if (row[col] !== undefined && row[col] !== '') {
            if (col === 'tags') {
              data[col] = String(row[col]).split(',').map(s => s.trim()).filter(Boolean);
            } else if (col === 'type') {
              const val = String(row[col]).trim();
              if (val && !VALID_TYPES.includes(val)) {
                results.errors.push({ row: rowNum, artworkId: row.artworkId, message: `Invalid type "${val}". Use: ${VALID_TYPES.join(', ')}` });
                continue;
              }
              data[col] = val;
            } else {
              data[col] = String(row[col]).trim();
            }
          }
        }

        const existing = await Artwork.findOne({ artworkId: data.artworkId });
        if (existing) {
          Object.assign(existing, data);
          await existing.save();
          results.updated++;
        } else {
          await Artwork.create(data);
          results.created++;
        }
      } catch (err) {
        const msg = err.code === 11000 ? 'Duplicate artworkId' : err.message;
        results.errors.push({ row: rowNum, artworkId: row.artworkId, message: msg });
      }
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.importSeasons = async (req, res) => {
  try {
    const xlsxFile = req.files?.file?.[0];
    if (!xlsxFile) return res.status(400).json({ message: 'XLSX file is required' });

    const rows = parseXlsx(xlsxFile.buffer);
    if (!rows.length) return res.status(400).json({ message: 'Spreadsheet is empty' });

    const VALID_SEASON_TYPES = ['SS', 'AW', 'Resort', 'Pre-Fall', 'Cruise'];
    const VALID_STATUSES = ['planning', 'active', 'archived'];
    const results = { created: 0, updated: 0, errors: [] };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      try {
        if (!row.code) {
          results.errors.push({ row: rowNum, message: 'Missing code' });
          continue;
        }

        const data = {};
        for (const col of SEASON_COLUMNS) {
          if (row[col] !== undefined && row[col] !== '') {
            if (col === 'year') {
              data[col] = Number(row[col]) || 0;
            } else if (col === 'seasonType') {
              const val = String(row[col]).trim();
              if (val && !VALID_SEASON_TYPES.includes(val)) {
                results.errors.push({ row: rowNum, code: row.code, message: `Invalid seasonType "${val}". Use: ${VALID_SEASON_TYPES.join(', ')}` });
                continue;
              }
              data[col] = val;
            } else if (col === 'status') {
              const val = String(row[col]).trim().toLowerCase();
              if (val && !VALID_STATUSES.includes(val)) {
                results.errors.push({ row: rowNum, code: row.code, message: `Invalid status "${val}". Use: ${VALID_STATUSES.join(', ')}` });
                continue;
              }
              data[col] = val;
            } else if (col === 'startDate' || col === 'endDate') {
              const parsed = new Date(row[col]);
              if (!isNaN(parsed.getTime())) data[col] = parsed;
            } else if (col === 'collections') {
              data[col] = String(row[col]).split(',').map(s => s.trim()).filter(Boolean).map(name => ({ name }));
            } else {
              data[col] = String(row[col]).trim();
            }
          }
        }

        const existing = await Season.findOne({ code: data.code });
        if (existing) {
          Object.assign(existing, data);
          await existing.save();
          results.updated++;
        } else {
          await Season.create(data);
          results.created++;
        }
      } catch (err) {
        const msg = err.code === 11000 ? 'Duplicate code' : err.message;
        results.errors.push({ row: rowNum, code: row.code, message: msg });
      }
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.importColors = async (req, res) => {
  try {
    const xlsxFile = req.files?.file?.[0];
    if (!xlsxFile) return res.status(400).json({ message: 'XLSX file is required' });

    const rows = parseXlsx(xlsxFile.buffer);
    if (!rows.length) return res.status(400).json({ message: 'Spreadsheet is empty' });

    const VALID_CATEGORIES = ['Reds', 'Oranges', 'Yellows', 'Greens', 'Blues', 'Purples', 'Neutrals', 'Blacks', 'Whites', 'Metallics'];
    const VALID_STATUSES = ['active', 'archived'];
    const results = { created: 0, updated: 0, errors: [] };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      try {
        if (!row.code) {
          results.errors.push({ row: rowNum, message: 'Missing code' });
          continue;
        }

        const data = {};
        for (const col of COLOR_COLUMNS) {
          if (row[col] !== undefined && row[col] !== '') {
            if (col === 'category') {
              const val = String(row[col]).trim();
              if (val && !VALID_CATEGORIES.includes(val)) {
                results.errors.push({ row: rowNum, code: row.code, message: `Invalid category "${val}". Use: ${VALID_CATEGORIES.join(', ')}` });
                continue;
              }
              data[col] = val;
            } else if (col === 'status') {
              const val = String(row[col]).trim().toLowerCase();
              if (val && !VALID_STATUSES.includes(val)) {
                results.errors.push({ row: rowNum, code: row.code, message: `Invalid status "${val}". Use: ${VALID_STATUSES.join(', ')}` });
                continue;
              }
              data[col] = val;
            } else {
              data[col] = String(row[col]).trim();
            }
          }
        }

        const existing = await Color.findOne({ code: data.code });
        if (existing) {
          Object.assign(existing, data);
          await existing.save();
          results.updated++;
        } else {
          await Color.create(data);
          results.created++;
        }
      } catch (err) {
        const msg = err.code === 11000 ? 'Duplicate code' : err.message;
        results.errors.push({ row: rowNum, code: row.code, message: msg });
      }
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.importVendors = async (req, res) => {
  try {
    const xlsxFile = req.files?.file?.[0];
    if (!xlsxFile) return res.status(400).json({ message: 'XLSX file is required' });

    const rows = parseXlsx(xlsxFile.buffer);
    if (!rows.length) return res.status(400).json({ message: 'Spreadsheet is empty' });

    const VALID_STATUSES = ['active', 'inactive', 'probation'];
    const results = { created: 0, updated: 0, errors: [] };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      try {
        if (!row.vendorCode) {
          results.errors.push({ row: rowNum, message: 'Missing vendorCode' });
          continue;
        }

        const data = {};
        const address = {};
        for (const col of VENDOR_COLUMNS) {
          if (row[col] !== undefined && row[col] !== '') {
            if (col === 'capabilities' || col === 'certifications') {
              data[col] = String(row[col]).split(',').map(s => s.trim()).filter(Boolean);
            } else if (col === 'leadTimeDays') {
              data[col] = Number(row[col]) || 0;
            } else if (col === 'rating') {
              const val = Number(row[col]) || 0;
              data[col] = Math.min(5, Math.max(0, val));
            } else if (col === 'status') {
              const val = String(row[col]).trim().toLowerCase();
              if (val && !VALID_STATUSES.includes(val)) {
                results.errors.push({ row: rowNum, vendorCode: row.vendorCode, message: `Invalid status "${val}". Use: ${VALID_STATUSES.join(', ')}` });
                continue;
              }
              data[col] = val;
            } else if (col === 'street' || col === 'city' || col === 'country') {
              address[col] = String(row[col]).trim();
            } else {
              data[col] = String(row[col]).trim();
            }
          }
        }
        if (Object.keys(address).length) data.address = address;

        const existing = await Vendor.findOne({ vendorCode: data.vendorCode });
        if (existing) {
          Object.assign(existing, data);
          if (data.address) existing.markModified('address');
          await existing.save();
          results.updated++;
        } else {
          await Vendor.create(data);
          results.created++;
        }
      } catch (err) {
        const msg = err.code === 11000 ? 'Duplicate vendorCode' : err.message;
        results.errors.push({ row: rowNum, vendorCode: row.vendorCode, message: msg });
      }
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.importStyleImages = async (req, res) => {
  try {
    const zipFile = req.files?.images?.[0];
    if (!zipFile) return res.status(400).json({ message: 'ZIP file is required' });

    const imageMap = buildImageMap(zipFile.buffer);
    if (!imageMap.size) return res.status(400).json({ message: 'No valid images found in ZIP. Supported formats: jpeg, jpg, png, gif, webp, svg' });

    const results = { updated: 0, errors: [] };

    for (const [styleNo, imgData] of imageMap) {
      try {
        const style = await Style.findOne({ styleNo });
        if (!style) {
          results.errors.push({ styleNo, message: `Style "${styleNo}" not found` });
          continue;
        }

        const s3Key = `styles/${Date.now()}-${Math.round(Math.random() * 1e9)}${imgData.ext}`;
        const url = await uploadBufferToS3(imgData.buffer, s3Key, imgData.mime);
        if (url) {
          style.images.push({ url, isPrimary: style.images.length === 0 });
          style.updatedBy = req.user._id;
          await style.save();
          results.updated++;
        } else {
          results.errors.push({ styleNo, message: 'S3 upload not configured' });
        }
      } catch (err) {
        results.errors.push({ styleNo, message: err.message });
      }
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
