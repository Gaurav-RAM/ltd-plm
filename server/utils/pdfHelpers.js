const fs = require('fs');
const path = require('path');

// ── Theme constants ──────────────────────────────────────────────────────────
const BRAND_COLOR = '#006375';
const BRAND_COLOR_LIGHT = '#e6f2f4';
const BRAND_COLOR_DARK = '#004d5a';
const TEXT_DARK = '#1a1a1a';
const TEXT_MUTED = '#666666';
const GRID_LINE_COLOR = '#e0e0e0';
const BRAND_NAME = 'LOVE TO DREAM';
const BRAND_TAGLINE = 'Product Lifecycle Management';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 40;
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;
const USABLE_BOTTOM = PAGE_HEIGHT - MARGIN;

const LOGO_PATH = path.join(__dirname, '..', '..', 'client', 'public', 'logo.png');

// ── Logo loader ──────────────────────────────────────────────────────────────

let _cachedLogo = undefined;

async function loadLogo() {
  if (_cachedLogo !== undefined) return _cachedLogo;
  try {
    if (fs.existsSync(LOGO_PATH)) {
      _cachedLogo = fs.readFileSync(LOGO_PATH);
    } else {
      _cachedLogo = null;
    }
  } catch {
    _cachedLogo = null;
  }
  return _cachedLogo;
}

// ── Image resolver ───────────────────────────────────────────────────────────

async function resolveImageBuffer(url) {
  if (!url) return null;
  try {
    if (url.startsWith('http')) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const resp = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!resp.ok) return null;
      return Buffer.from(await resp.arrayBuffer());
    }
    const filePath = path.join(__dirname, '..', url.replace(/^\//, ''));
    if (!fs.existsSync(filePath)) return null;
    return fs.readFileSync(filePath);
  } catch {
    return null;
  }
}

// ── Branded header ───────────────────────────────────────────────────────────

function drawBrandedHeader(doc, styleNo, logoBuf) {
  const headerH = 52;
  doc.save();
  doc.rect(0, 0, PAGE_WIDTH, headerH).fill(BRAND_COLOR);

  let textX = MARGIN;

  if (logoBuf) {
    try {
      doc.image(logoBuf, MARGIN, 8, { height: 36 });
      textX = MARGIN + 52;
    } catch {
      // fall through to text-only
    }
  }

  doc.fontSize(13).font('Helvetica-Bold').fillColor('#ffffff')
    .text(BRAND_NAME, textX, 14, { width: 200, lineBreak: false });
  doc.fontSize(7.5).font('Helvetica').fillColor('#b8dce3')
    .text(BRAND_TAGLINE, textX, 31, { width: 200, lineBreak: false });

  doc.fontSize(8).font('Helvetica').fillColor('#b8dce3')
    .text('Style No.', PAGE_WIDTH - MARGIN - 130, 15, { width: 130, align: 'right', lineBreak: false });
  doc.fontSize(14).font('Helvetica-Bold').fillColor('#ffffff')
    .text(styleNo || '', PAGE_WIDTH - MARGIN - 130, 28, { width: 130, align: 'right', lineBreak: false });
  doc.restore();

  doc.fillColor('#000000');
  doc.y = headerH + 8;
  return headerH + 8;
}

// ── Section title ────────────────────────────────────────────────────────────

function drawSectionTitle(doc, title, y) {
  if (y !== undefined) doc.y = y;
  const startY = doc.y;
  doc.fontSize(12).font('Helvetica-Bold').fillColor(TEXT_DARK)
    .text(title, MARGIN, startY, { lineBreak: false });
  const lineY = startY + 16;
  doc.save();
  doc.moveTo(MARGIN, lineY).lineTo(MARGIN + CONTENT_WIDTH, lineY)
    .strokeColor(BRAND_COLOR).lineWidth(1.5).stroke();
  doc.restore();
  doc.y = lineY + 6;
  return lineY + 6;
}

// ── Sub-section title ────────────────────────────────────────────────────────

function drawSubSectionTitle(doc, title) {
  const y = doc.y;
  doc.fontSize(9).font('Helvetica-Bold').fillColor(BRAND_COLOR_DARK)
    .text(title, MARGIN, y, { lineBreak: false });
  doc.y = y + 14;
  return y + 14;
}

// ── Page break ───────────────────────────────────────────────────────────────

function checkPageBreak(doc, currentY, neededHeight, styleNo, logoBuf) {
  if (currentY + neededHeight > USABLE_BOTTOM) {
    doc.addPage();
    drawBrandedHeader(doc, styleNo, logoBuf);
    return doc.y;
  }
  return currentY;
}

// ── Page footer (call before doc.end) ────────────────────────────────────────

function drawPageFooters(doc) {
  const pages = doc.bufferedPageRange();
  const total = pages.count;
  const dateStr = new Date().toLocaleDateString('en-AU', {
    day: '2-digit', month: 'short', year: 'numeric',
  });

  for (let i = 0; i < total; i++) {
    doc.switchToPage(i);
    doc.save();

    const footerY = PAGE_HEIGHT - 28;
    doc.moveTo(MARGIN, footerY).lineTo(MARGIN + CONTENT_WIDTH, footerY)
      .strokeColor(GRID_LINE_COLOR).lineWidth(0.5).stroke();

    doc.fontSize(7).font('Helvetica').fillColor(TEXT_MUTED);
    doc.text(`Page ${i + 1} of ${total}`, MARGIN, footerY + 5, {
      width: CONTENT_WIDTH / 2, align: 'left', lineBreak: false,
    });
    doc.text(dateStr, MARGIN + CONTENT_WIDTH / 2, footerY + 5, {
      width: CONTENT_WIDTH / 2, align: 'right', lineBreak: false,
    });

    doc.restore();
  }
}

// ── Watermark (draft / revoked overlay) ──────────────────────────────────────

function drawWatermark(doc, text) {
  if (!text) return;
  const pages = doc.bufferedPageRange();
  const total = pages.count;
  const centerX = PAGE_WIDTH / 2;
  const centerY = PAGE_HEIGHT / 2;

  for (let i = 0; i < total; i++) {
    doc.switchToPage(i);
    doc.save();
    doc.fillColor('#d92020').opacity(0.12);
    doc.fontSize(96).font('Helvetica-Bold');
    doc.rotate(-30, { origin: [centerX, centerY] });
    doc.text(String(text).toUpperCase(), 0, centerY - 48, {
      width: PAGE_WIDTH,
      align: 'center',
      lineBreak: false,
    });
    doc.restore();
  }
}

// ── Lab dip status color ─────────────────────────────────────────────────────

function getLabDipColor(status) {
  const colors = {
    approved: '#22c55e',
    submitted: '#eab308',
    pending: '#9ca3af',
    rejected: '#ef4444',
  };
  return colors[status] || '#9ca3af';
}

// ── Composition from BOM ─────────────────────────────────────────────────────

function deriveComposition(bom) {
  if (!bom?.sections) return '-';
  const fabricSection = bom.sections.find(s => s.sectionName === 'Fabric');
  if (!fabricSection?.items?.length) return '-';

  const parts = [];
  const seen = new Set();
  for (const item of fabricSection.items) {
    const fab = item.fabricRef;
    if (!fab) continue;
    const key = `${fab.fiberContent || ''}|${fab.weightGSM || ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    let str = fab.fiberContent || '';
    if (fab.weightGSM) str += ` ${fab.weightGSM}gsm`;
    if (str.trim()) parts.push(str.trim());
  }
  return parts.length > 0 ? parts.join('; ') : '-';
}

// ── Table drawing ────────────────────────────────────────────────────────────

function assertColumnsFit(columns, totalWidth, label = 'columns') {
  const sum = columns.reduce((s, c) => s + (c.width || 0), 0);
  if (Math.abs(sum - totalWidth) > 0.5) {
    const detail = columns.map(c => `${c.label}=${c.width}`).join(', ');
    throw new Error(`${label} widths sum to ${sum} but expected ${totalWidth}. (${detail})`);
  }
  return columns;
}

function drawTable(doc, columns, rows, startY, styleNo, options = {}) {
  const {
    fontSize = 7,
    rowHeight = 16,
    headerBg = BRAND_COLOR,
    logoBuf = null,
    showGridLines = true,
  } = options;

  let y = startY;
  const headerH = rowHeight + 4;

  doc.save();
  doc.rect(MARGIN, y, CONTENT_WIDTH, headerH).fill(headerBg);
  doc.fontSize(fontSize).font('Helvetica-Bold').fillColor('#ffffff');
  let x = MARGIN;
  for (const col of columns) {
    doc.text(col.label, x + 4, y + 4, {
      width: col.width - 8,
      height: headerH - 4,
      align: col.align || 'left',
      lineBreak: false,
      ellipsis: true,
    });
    x += col.width;
  }
  doc.restore();
  y += headerH;

  for (let r = 0; r < rows.length; r++) {
    y = checkPageBreak(doc, y, rowHeight + 2, styleNo, logoBuf);

    if (r % 2 === 1) {
      doc.save();
      doc.rect(MARGIN, y, CONTENT_WIDTH, rowHeight).fill('#f8f9fa');
      doc.restore();
    }

    if (showGridLines) {
      doc.save();
      doc.moveTo(MARGIN, y).lineTo(MARGIN + CONTENT_WIDTH, y)
        .strokeColor(GRID_LINE_COLOR).lineWidth(0.3).stroke();
      doc.restore();
    }

    x = MARGIN;
    for (let c = 0; c < columns.length; c++) {
      const val = rows[r][c] != null ? String(rows[r][c]) : '';
      doc.font('Helvetica').fontSize(fontSize).fillColor(TEXT_DARK);
      doc.text(val, x + 4, y + 3, {
        width: columns[c].width - 8,
        height: rowHeight - 4,
        align: columns[c].align || 'left',
        lineBreak: false,
        ellipsis: true,
      });
      x += columns[c].width;
    }
    y += rowHeight;
  }

  if (showGridLines && rows.length > 0) {
    doc.save();
    doc.moveTo(MARGIN, y).lineTo(MARGIN + CONTENT_WIDTH, y)
      .strokeColor(GRID_LINE_COLOR).lineWidth(0.3).stroke();
    doc.restore();
  }

  doc.y = y;
  return y;
}

// ── Field-value grid (2-column label: value layout) ──────────────────────────

function drawFieldGrid(doc, fields, startY, options = {}) {
  const { labelWidth = 95, valueWidth = 200, lineHeight = 16 } = options;
  let y = startY;
  fields.forEach((f, i) => {
    const fy = y + i * lineHeight;
    doc.font('Helvetica-Bold').fontSize(8).fillColor(TEXT_MUTED)
      .text(f[0], MARGIN, fy, { width: labelWidth, lineBreak: false });
    doc.font('Helvetica').fontSize(8).fillColor(TEXT_DARK)
      .text(f[1], MARGIN + labelWidth, fy, { width: valueWidth, lineBreak: false, ellipsis: true });
  });
  return y + fields.length * lineHeight;
}

module.exports = {
  BRAND_COLOR,
  BRAND_COLOR_LIGHT,
  BRAND_COLOR_DARK,
  TEXT_DARK,
  TEXT_MUTED,
  GRID_LINE_COLOR,
  BRAND_NAME,
  BRAND_TAGLINE,
  PAGE_WIDTH,
  PAGE_HEIGHT,
  MARGIN,
  CONTENT_WIDTH,
  USABLE_BOTTOM,
  loadLogo,
  resolveImageBuffer,
  drawBrandedHeader,
  drawSectionTitle,
  drawSubSectionTitle,
  checkPageBreak,
  drawPageFooters,
  drawWatermark,
  getLabDipColor,
  deriveComposition,
  drawTable,
  drawFieldGrid,
  assertColumnsFit,
};
