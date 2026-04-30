const PDFDocument = require('pdfkit');
const XLSX = require('xlsx');
const CostingScenario = require('../models/CostingScenario');
const Style = require('../models/Style');
const Season = require('../models/Season');
const {
  MARGIN, CONTENT_WIDTH,
  loadLogo, drawBrandedHeader, drawSectionTitle, drawSubSectionTitle,
  drawTable, drawFieldGrid, drawPageFooters, checkPageBreak, assertColumnsFit,
} = require('../utils/pdfHelpers');
const {
  SECTION_ORDER,
  selectedUnitCost,
  lineSubtotal,
  pickScenario,
  sectionBreakdown,
  componentAggregation,
} = require('../utils/costingAggregation');

function fmt(n) { return n != null ? `$${Number(n).toFixed(2)}` : '-'; }
function pct(n) { return n != null ? `${Number(n).toFixed(1)}%` : '-'; }

// ── Scenario XLSX Export ────────────────────────────────────────────────────

exports.exportScenarioXlsx = async (req, res) => {
  try {
    const scenario = await CostingScenario.findById(req.params.id)
      .populate('vendor', 'vendorCode companyName')
      .populate('lineItems.fabricRef', 'fabricId name')
      .populate('lineItems.trimRef', 'trimId name');
    if (!scenario) return res.status(404).json({ message: 'Scenario not found' });
    const style = await Style.findById(scenario.style, 'styleNo description sellPrice retailPrice colours');
    const colours = style?.colours || [];

    const wb = XLSX.utils.book_new();

    const summaryData = [
      ['Costing Scenario Export'],
      [],
      ['Style No', style?.styleNo || ''],
      ['Description', style?.description || ''],
      ['Vendor', scenario.vendor?.companyName || ''],
      ['Version', scenario.version],
      ['Status', scenario.status],
      [],
      ['Labour Cost', scenario.laborCost || 0],
      ['Overhead %', scenario.overheadPercent || 0],
      ['Freight Cost', scenario.freightCost || 0],
      ['Duty %', scenario.dutyPercent || 0],
      ['Total FOB', scenario.totalFOB || 0],
      ['Total Landed', scenario.totalLanded || 0],
      ['Margin %', scenario.margin || 0],
      [],
      ['Notes', scenario.notes || ''],
    ];
    const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');

    const colourHeaders = colours.map(c => `CW: ${c.name}`);
    const lineRows = [['Section', 'Description', 'Qty', 'Unit', 'Unit Cost', 'Subtotal', ...colourHeaders]];
    for (const item of scenario.lineItems) {
      const uc = selectedUnitCost(item);
      const overrideMap = new Map((item.colorwayOverrides || []).map(o => [String(o.colourId), o]));
      const colourCells = colours.map(c => {
        const ov = overrideMap.get(String(c._id));
        return ov?.unitCost != null ? ov.unitCost : '';
      });
      lineRows.push([
        item.bomSection || '',
        item.description || '',
        item.qty || 1,
        item.unit || '',
        uc,
        lineSubtotal(item),
        ...colourCells,
      ]);
    }
    const lineWs = XLSX.utils.aoa_to_sheet(lineRows);
    XLSX.utils.book_append_sheet(wb, lineWs, 'Line Items');

    const optionsRows = [['Section', 'Line Item', 'Option', 'Unit Cost', 'Currency', 'MOQ', 'Lead Days', 'Selected', 'Notes']];
    for (const item of scenario.lineItems) {
      const opts = Array.isArray(item.options) ? item.options : [];
      opts.forEach((opt, idx) => {
        optionsRows.push([
          item.bomSection || '',
          item.description || '',
          opt.optionName || `Option ${idx + 1}`,
          opt.unitCost || 0,
          opt.currency || 'USD',
          opt.moq || 0,
          opt.leadTimeDays || 0,
          idx === (item.selectedOption || 0) ? 'Yes' : '',
          opt.notes || '',
        ]);
      });
    }
    if (optionsRows.length > 1) {
      const optionsWs = XLSX.utils.aoa_to_sheet(optionsRows);
      XLSX.utils.book_append_sheet(wb, optionsWs, 'Options');
    }

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const filename = `costing_${style?.styleNo || 'export'}_v${scenario.version}.xlsx`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ── Scenario PDF Export ─────────────────────────────────────────────────────

exports.exportScenarioPdf = async (req, res) => {
  try {
    const scenario = await CostingScenario.findById(req.params.id)
      .populate('vendor', 'vendorCode companyName')
      .populate('lineItems.fabricRef', 'fabricId name')
      .populate('lineItems.trimRef', 'trimId name');
    if (!scenario) return res.status(404).json({ message: 'Scenario not found' });
    const style = await Style.findById(scenario.style, 'styleNo description sellPrice retailPrice');
    const logoBuf = await loadLogo();

    const doc = new PDFDocument({ size: 'A4', bufferPages: true, margin: MARGIN });
    res.setHeader('Content-Type', 'application/pdf');
    const filename = `costing_${style?.styleNo || 'export'}_v${scenario.version}.pdf`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    doc.pipe(res);

    drawBrandedHeader(doc, style?.styleNo || '', logoBuf);

    drawSectionTitle(doc, 'Costing Scenario');
    const fields = [
      ['Description', style?.description || ''],
      ['Vendor', scenario.vendor?.companyName || '-'],
      ['Version', String(scenario.version)],
      ['Status', scenario.status || '-'],
      ['Sell Price', fmt(style?.sellPrice)],
    ];
    let y = drawFieldGrid(doc, fields, doc.y);
    y += 8;

    y = drawSectionTitle(doc, 'Line Items', y);
    const cols = assertColumnsFit([
      { label: 'Section', width: 70 },
      { label: 'Description', width: CONTENT_WIDTH - 70 - 40 - 65 - 80 },
      { label: 'Qty', width: 40, align: 'right' },
      { label: 'Unit Cost', width: 65, align: 'right' },
      { label: 'Subtotal', width: 80, align: 'right' },
    ], CONTENT_WIDTH, 'scenario PDF Line Items');
    const rows = scenario.lineItems.map(item => [
      item.bomSection || '',
      item.description || '',
      item.qty || 1,
      fmt(selectedUnitCost(item)),
      fmt(lineSubtotal(item)),
    ]);
    y = drawTable(doc, cols, rows, doc.y, style?.styleNo, { logoBuf });
    y += 12;

    const itemsWithChoices = scenario.lineItems.filter(it => Array.isArray(it.options) && it.options.length > 1);
    if (itemsWithChoices.length > 0) {
      y = checkPageBreak(doc, y, 80, style?.styleNo, logoBuf);
      y = drawSectionTitle(doc, 'Quote Options', y);

      const optCols = assertColumnsFit([
        { label: 'Line Item', width: 160 },
        { label: 'Option', width: CONTENT_WIDTH - 160 - 70 - 50 - 50 - 40 },
        { label: 'Unit Cost', width: 70, align: 'right' },
        { label: 'MOQ', width: 50, align: 'right' },
        { label: 'Lead (d)', width: 50, align: 'right' },
        { label: 'Sel.', width: 40, align: 'center' },
      ], CONTENT_WIDTH, 'scenario PDF Options');

      const optRows = [];
      for (const item of itemsWithChoices) {
        item.options.forEach((opt, idx) => {
          const sel = idx === (item.selectedOption || 0);
          optRows.push([
            idx === 0 ? (item.description || '') : '',
            opt.optionName || `Option ${idx + 1}`,
            fmt(opt.unitCost),
            opt.moq || 0,
            opt.leadTimeDays || 0,
            sel ? 'YES' : '',
          ]);
        });
      }
      y = drawTable(doc, optCols, optRows, doc.y, style?.styleNo, { logoBuf });
      y += 12;
    }

    y = checkPageBreak(doc, y, 120, style?.styleNo, logoBuf);
    y = drawSectionTitle(doc, 'Cost Summary', y);
    const summaryFields = [
      ['Material Cost', fmt(scenario.lineItems.reduce((s, i) => s + lineSubtotal(i), 0))],
      ['Labour Cost', fmt(scenario.laborCost)],
      ['Overhead', `${scenario.overheadPercent || 0}%`],
      ['Freight Cost', fmt(scenario.freightCost)],
      ['Duty', `${scenario.dutyPercent || 0}%`],
      ['Total FOB', fmt(scenario.totalFOB)],
      ['Total Landed', fmt(scenario.totalLanded)],
      ['Margin', pct(scenario.margin)],
    ];
    drawFieldGrid(doc, summaryFields, y);

    drawPageFooters(doc);
    doc.end();
  } catch (error) {
    if (!res.headersSent) res.status(500).json({ message: error.message });
  }
};

// ── Season Rollup XLSX Export ───────────────────────────────────────────────

exports.exportSeasonRollupXlsx = async (req, res) => {
  try {
    const season = await Season.findById(req.params.id);
    if (!season) return res.status(404).json({ message: 'Season not found' });

    const styles = await Style.find({ season: season._id }, 'styleNo description sellPrice retailPrice status');
    const styleIds = styles.map(s => s._id);
    const allScenarios = await CostingScenario.find({ style: { $in: styleIds } })
      .populate('vendor', 'vendorCode companyName')
      .populate('lineItems.fabricRef', 'fabricId name')
      .populate('lineItems.trimRef', 'trimId name')
      .lean();

    const styleMap = new Map(styles.map(s => [String(s._id), s]));
    const byStyle = new Map();
    for (const sc of allScenarios) {
      const list = byStyle.get(String(sc.style)) || [];
      list.push(sc);
      byStyle.set(String(sc.style), list);
    }

    const pickedScenarios = [];
    for (const style of styles) {
      const picked = pickScenario(byStyle.get(String(style._id)) || []);
      if (picked) {
        pickedScenarios.push({ ...picked, style: { _id: style._id, styleNo: style.styleNo } });
      }
    }

    const wb = XLSX.utils.book_new();

    // Sheet 1: Summary (per-style row, unchanged shape for back-compat)
    const summaryHeader = ['Style No', 'Description', 'Status', 'Sell Price', 'Vendor',
      'Total FOB', 'Total Landed', 'Margin %', ...SECTION_ORDER];
    const summaryRows = [summaryHeader];

    for (const style of styles) {
      const picked = pickScenario(byStyle.get(String(style._id)) || []);
      const sb = sectionBreakdown(picked);
      summaryRows.push([
        style.styleNo,
        style.description,
        style.status,
        style.sellPrice || 0,
        picked?.vendor?.companyName || '-',
        picked?.totalFOB || 0,
        picked?.totalLanded || 0,
        picked?.margin || 0,
        ...SECTION_ORDER.map(n => sb[n] || 0),
      ]);
    }
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Summary');

    // Sheet 2: Line Items (every line of every picked scenario)
    const lineHeader = ['Style No', 'Description', 'Vendor', 'Section', 'Item Description',
      'Qty', 'Unit', 'Unit Cost', 'Subtotal', 'Selected Option', 'Currency'];
    const lineRows = [lineHeader];
    for (const sc of pickedScenarios) {
      const styleDoc = styleMap.get(String(sc.style?._id || sc.style));
      for (const item of sc.lineItems || []) {
        const opt = item.options?.[item.selectedOption || 0] || item.options?.[0];
        lineRows.push([
          styleDoc?.styleNo || '',
          styleDoc?.description || '',
          sc.vendor?.companyName || '-',
          item.bomSection || '',
          item.description || '',
          item.qty || 0,
          item.unit || '',
          selectedUnitCost(item),
          lineSubtotal(item),
          opt?.optionName || '',
          opt?.currency || 'USD',
        ]);
      }
    }
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(lineRows), 'Line Items');

    // Sheets 3-5: component aggregations
    const agg = componentAggregation(pickedScenarios, { byFabric: true, byTrim: true, byVendor: true });

    const fabricHeader = ['Fabric Code', 'Fabric Name', 'Styles Using', 'Total Qty', 'Total Spend', 'Avg Unit Cost'];
    const fabricRows = [fabricHeader,
      ...agg.byFabric.map(f => [f.code, f.name, f.styleCount, f.totalQty, f.totalSpend, f.avgUnitCost]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(fabricRows), 'By Fabric');

    const trimHeader = ['Trim Code', 'Trim Name', 'Styles Using', 'Total Qty', 'Total Spend', 'Avg Unit Cost'];
    const trimRows = [trimHeader,
      ...agg.byTrim.map(t => [t.code, t.name, t.styleCount, t.totalQty, t.totalSpend, t.avgUnitCost]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(trimRows), 'By Trim');

    const vendorHeader = ['Vendor', 'Style Count', 'Total FOB', 'Total Landed', 'Avg Margin %', '% of Season Spend'];
    const vendorRows = [vendorHeader,
      ...agg.byVendor.map(v => [v.vendorName, v.styleCount, v.totalFOB, v.totalLanded, v.avgMargin, v.pctOfSeasonSpend]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(vendorRows), 'By Vendor');

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const filename = `costing_rollup_${season.code}.xlsx`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ── Season Rollup PDF Export ────────────────────────────────────────────────

exports.exportSeasonRollupPdf = async (req, res) => {
  try {
    const season = await Season.findById(req.params.id);
    if (!season) return res.status(404).json({ message: 'Season not found' });

    const styles = await Style.find({ season: season._id }, 'styleNo description sellPrice retailPrice status');
    const styleIds = styles.map(s => s._id);
    const allScenarios = await CostingScenario.find({ style: { $in: styleIds } })
      .populate('vendor', 'vendorCode companyName')
      .populate('lineItems.fabricRef', 'fabricId name')
      .populate('lineItems.trimRef', 'trimId name')
      .lean();

    const byStyle = new Map();
    for (const sc of allScenarios) {
      const list = byStyle.get(String(sc.style)) || [];
      list.push(sc);
      byStyle.set(String(sc.style), list);
    }

    const pickedScenarios = [];
    for (const style of styles) {
      const picked = pickScenario(byStyle.get(String(style._id)) || []);
      if (picked) {
        pickedScenarios.push({ ...picked, style: { _id: style._id, styleNo: style.styleNo } });
      }
    }
    const agg = componentAggregation(pickedScenarios, { byFabric: true, byTrim: true, byVendor: true });

    const logoBuf = await loadLogo();
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', bufferPages: true, margin: MARGIN });
    res.setHeader('Content-Type', 'application/pdf');
    const filename = `costing_rollup_${season.code}.pdf`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    doc.pipe(res);

    drawBrandedHeader(doc, season.code, logoBuf);
    drawSectionTitle(doc, `Costing Rollup — ${season.name}`);

    const landscapeWidth = 841.89 - 2 * MARGIN;
    const sectionColW = 50;
    const fixedW = 70 + 90 + 50 + 55 + 45 + 50 + sectionColW * SECTION_ORDER.length;
    const cols = assertColumnsFit([
      { label: 'Style No', width: 70 },
      { label: 'Description', width: landscapeWidth - fixedW },
      { label: 'Vendor', width: 90 },
      { label: 'FOB', width: 50, align: 'right' },
      { label: 'Landed', width: 55, align: 'right' },
      { label: 'Margin', width: 45, align: 'right' },
      { label: 'Sell', width: 50, align: 'right' },
      ...SECTION_ORDER.map(name => ({ label: name, width: sectionColW, align: 'right' })),
    ], landscapeWidth, 'season PDF rollup');

    const rows = styles.map(style => {
      const picked = pickScenario(byStyle.get(String(style._id)) || []);
      const sb = sectionBreakdown(picked);
      return [
        style.styleNo,
        style.description,
        picked?.vendor?.companyName || '-',
        fmt(picked?.totalFOB),
        fmt(picked?.totalLanded),
        pct(picked?.margin),
        fmt(style.sellPrice),
        ...SECTION_ORDER.map(n => sb[n] ? fmt(sb[n]) : '-'),
      ];
    });

    drawTable(doc, cols, rows, doc.y, season.code, { logoBuf });

    // Appendix page: top fabric / trim spend
    if (agg.byFabric.length > 0 || agg.byTrim.length > 0) {
      doc.addPage({ size: 'A4', layout: 'landscape', margin: MARGIN });
      drawBrandedHeader(doc, season.code, logoBuf);
      drawSectionTitle(doc, 'Top Component Spend');

      const halfWidth = (landscapeWidth - 20) / 2;

      if (agg.byFabric.length > 0) {
        drawSubSectionTitle(doc, 'Top 10 Fabrics by Spend');
        const fabricCols = assertColumnsFit([
          { label: 'Code', width: 60 },
          { label: 'Name', width: halfWidth - 60 - 50 - 70 - 70 },
          { label: 'Styles', width: 50, align: 'right' },
          { label: 'Total Qty', width: 70, align: 'right' },
          { label: 'Total Spend', width: 70, align: 'right' },
        ], halfWidth, 'season PDF top fabrics');
        const fabricRows = agg.byFabric.slice(0, 10).map(f => [
          f.code || '-', f.name || '-', f.styleCount, f.totalQty, fmt(f.totalSpend),
        ]);
        drawTable(doc, fabricCols, fabricRows, doc.y, season.code, { logoBuf, fontSize: 7 });
      }

      if (agg.byTrim.length > 0) {
        doc.y += 10;
        drawSubSectionTitle(doc, 'Top 10 Trims by Spend');
        const trimCols = assertColumnsFit([
          { label: 'Code', width: 60 },
          { label: 'Name', width: halfWidth - 60 - 50 - 70 - 70 },
          { label: 'Styles', width: 50, align: 'right' },
          { label: 'Total Qty', width: 70, align: 'right' },
          { label: 'Total Spend', width: 70, align: 'right' },
        ], halfWidth, 'season PDF top trims');
        const trimRows = agg.byTrim.slice(0, 10).map(t => [
          t.code || '-', t.name || '-', t.styleCount, t.totalQty, fmt(t.totalSpend),
        ]);
        drawTable(doc, trimCols, trimRows, doc.y, season.code, { logoBuf, fontSize: 7 });
      }
    }

    // Appendix page: vendor spend distribution
    if (agg.byVendor.length > 0) {
      doc.addPage({ size: 'A4', layout: 'landscape', margin: MARGIN });
      drawBrandedHeader(doc, season.code, logoBuf);
      drawSectionTitle(doc, 'Vendor Spend Distribution');

      const vendorCols = assertColumnsFit([
        { label: 'Vendor', width: landscapeWidth - 80 - 90 - 100 - 90 - 110 },
        { label: 'Styles', width: 80, align: 'right' },
        { label: 'Total FOB', width: 90, align: 'right' },
        { label: 'Total Landed', width: 100, align: 'right' },
        { label: 'Avg Margin %', width: 90, align: 'right' },
        { label: '% of Season Spend', width: 110, align: 'right' },
      ], landscapeWidth, 'season PDF by vendor');
      const vendorRows = agg.byVendor.map(v => [
        v.vendorName,
        v.styleCount,
        fmt(v.totalFOB),
        fmt(v.totalLanded),
        pct(v.avgMargin),
        pct(v.pctOfSeasonSpend),
      ]);
      drawTable(doc, vendorCols, vendorRows, doc.y, season.code, { logoBuf, fontSize: 8 });
    }

    drawPageFooters(doc);
    doc.end();
  } catch (error) {
    if (!res.headersSent) res.status(500).json({ message: error.message });
  }
};

// ── Vendor Comparison XLSX Export ───────────────────────────────────────────

exports.exportCompareXlsx = async (req, res) => {
  try {
    const styleId = req.params.styleId;
    const scenarios = await CostingScenario.find({ style: styleId })
      .populate('vendor', 'vendorCode companyName')
      .sort('totalLanded')
      .lean();
    const style = await Style.findById(styleId, 'styleNo description sellPrice retailPrice');

    if (!scenarios.length) {
      return res.status(404).json({ message: 'No scenarios to compare' });
    }

    const wb = XLSX.utils.book_new();

    const header = ['Metric', ...scenarios.map(s => `${s.vendor?.companyName || 'Unassigned'} v${s.version} (${s.status})`)];
    const rows = [header];

    const sectionVals = (sc) => {
      const out = Object.fromEntries(SECTION_ORDER.map(n => [n, 0]));
      for (const item of sc.lineItems || []) {
        const sub = lineSubtotal(item);
        const key = SECTION_ORDER.includes(item.bomSection) ? item.bomSection : 'Other';
        out[key] = (out[key] || 0) + sub;
      }
      return out;
    };

    const breakdowns = scenarios.map(sectionVals);

    SECTION_ORDER.forEach((name) => {
      rows.push([name, ...breakdowns.map(b => b[name] || 0)]);
    });

    rows.push(['Material Subtotal', ...breakdowns.map(b => Object.values(b).reduce((s, v) => s + v, 0))]);
    rows.push(['Labour', ...scenarios.map(s => s.laborCost || 0)]);
    rows.push(['Overhead %', ...scenarios.map(s => s.overheadPercent || 0)]);
    rows.push(['Overhead Value', ...scenarios.map(s => (s.totalFOB || 0) * ((s.overheadPercent || 0) / 100))]);
    rows.push(['Freight', ...scenarios.map(s => s.freightCost || 0)]);
    rows.push(['Duty %', ...scenarios.map(s => s.dutyPercent || 0)]);
    rows.push(['Duty Value', ...scenarios.map(s => (s.totalFOB || 0) * ((s.dutyPercent || 0) / 100))]);
    rows.push(['Total FOB', ...scenarios.map(s => s.totalFOB || 0)]);
    rows.push(['Total Landed', ...scenarios.map(s => s.totalLanded || 0)]);
    rows.push(['Margin %', ...scenarios.map(s => s.margin || 0)]);
    rows.push(['Sell Price', ...scenarios.map(() => style?.sellPrice || 0)]);
    rows.push(['Notes', ...scenarios.map(s => s.notes || '')]);

    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Comparison');

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const filename = `costing_comparison_${style?.styleNo || styleId}.xlsx`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
