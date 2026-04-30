const SECTION_ORDER = ['Fabric', 'Trim', 'Branding', 'Labels', 'Packaging', 'Make'];

function selectedUnitCost(item) {
  const opt = item.options?.[item.selectedOption] || item.options?.[0];
  return opt?.unitCost || 0;
}

function lineSubtotal(item) {
  return selectedUnitCost(item) * (item.qty || 1);
}

function pickScenario(scenarios) {
  if (!scenarios || !scenarios.length) return null;
  const selected = scenarios.find(s => s.status === 'selected');
  if (selected) return selected;
  return scenarios.slice().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0];
}

function sectionBreakdown(scenario) {
  const out = Object.fromEntries(SECTION_ORDER.map(n => [n, 0]));
  if (!scenario) return out;
  for (const item of scenario.lineItems || []) {
    const sub = lineSubtotal(item);
    const key = SECTION_ORDER.includes(item.bomSection) ? item.bomSection : 'Other';
    out[key] = (out[key] || 0) + sub;
  }
  return out;
}

function refIdAndMeta(ref) {
  if (!ref) return null;
  if (typeof ref === 'object') {
    return {
      id: String(ref._id || ref),
      code: ref.fabricId || ref.trimId || '',
      name: ref.name || '',
    };
  }
  return { id: String(ref), code: '', name: '' };
}

/**
 * Aggregate line items across many scenarios by component/vendor.
 * Each scenario should already be the "picked" scenario per style.
 *
 * Pass scenarios as an array of objects shaped like:
 *   { _id, style: { _id, styleNo }, vendor, totalFOB, totalLanded, margin, lineItems: [...] }
 *
 * Options: { byFabric, byTrim, byVendor } — at least one must be true.
 *
 * Returns: { byFabric: [...], byTrim: [...], byVendor: [...] } depending on flags.
 */
function componentAggregation(scenarios, opts = {}) {
  const { byFabric = false, byTrim = false, byVendor = false } = opts;
  const fabricMap = new Map();
  const trimMap = new Map();
  const vendorMap = new Map();
  let seasonSpend = 0;

  for (const sc of scenarios || []) {
    if (!sc) continue;
    seasonSpend += sc.totalLanded || 0;

    if (byVendor) {
      const vid = String(sc.vendor?._id || sc.vendor || 'unassigned');
      const vname = sc.vendor?.companyName || (sc.vendor ? 'Vendor' : 'Unassigned');
      const v = vendorMap.get(vid) || {
        vendorId: vid,
        vendorName: vname,
        styleCount: 0,
        totalFOB: 0,
        totalLanded: 0,
        marginSum: 0,
        marginCount: 0,
      };
      v.styleCount += 1;
      v.totalFOB += sc.totalFOB || 0;
      v.totalLanded += sc.totalLanded || 0;
      if (sc.margin != null) {
        v.marginSum += Number(sc.margin) || 0;
        v.marginCount += 1;
      }
      vendorMap.set(vid, v);
    }

    if (!byFabric && !byTrim) continue;

    for (const item of sc.lineItems || []) {
      const sub = lineSubtotal(item);
      const qty = item.qty || 0;
      const styleId = String(sc.style?._id || sc.style || '');

      if (byFabric && item.fabricRef) {
        const meta = refIdAndMeta(item.fabricRef);
        if (meta) {
          const f = fabricMap.get(meta.id) || {
            fabricId: meta.id,
            code: meta.code,
            name: meta.name,
            styles: new Set(),
            totalQty: 0,
            totalSpend: 0,
            unitCostSum: 0,
            unitCostCount: 0,
          };
          if (styleId) f.styles.add(styleId);
          f.totalQty += qty;
          f.totalSpend += sub;
          const uc = selectedUnitCost(item);
          if (uc > 0) {
            f.unitCostSum += uc;
            f.unitCostCount += 1;
          }
          fabricMap.set(meta.id, f);
        }
      }

      if (byTrim && item.trimRef) {
        const meta = refIdAndMeta(item.trimRef);
        if (meta) {
          const t = trimMap.get(meta.id) || {
            trimId: meta.id,
            code: meta.code,
            name: meta.name,
            styles: new Set(),
            totalQty: 0,
            totalSpend: 0,
            unitCostSum: 0,
            unitCostCount: 0,
          };
          if (styleId) t.styles.add(styleId);
          t.totalQty += qty;
          t.totalSpend += sub;
          const uc = selectedUnitCost(item);
          if (uc > 0) {
            t.unitCostSum += uc;
            t.unitCostCount += 1;
          }
          trimMap.set(meta.id, t);
        }
      }
    }
  }

  const result = {};

  if (byFabric) {
    result.byFabric = Array.from(fabricMap.values())
      .map(f => ({
        fabricId: f.fabricId,
        code: f.code,
        name: f.name,
        styleCount: f.styles.size,
        totalQty: Number(f.totalQty.toFixed(2)),
        totalSpend: Number(f.totalSpend.toFixed(2)),
        avgUnitCost: f.unitCostCount ? Number((f.unitCostSum / f.unitCostCount).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.totalSpend - a.totalSpend);
  }

  if (byTrim) {
    result.byTrim = Array.from(trimMap.values())
      .map(t => ({
        trimId: t.trimId,
        code: t.code,
        name: t.name,
        styleCount: t.styles.size,
        totalQty: Number(t.totalQty.toFixed(2)),
        totalSpend: Number(t.totalSpend.toFixed(2)),
        avgUnitCost: t.unitCostCount ? Number((t.unitCostSum / t.unitCostCount).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.totalSpend - a.totalSpend);
  }

  if (byVendor) {
    result.byVendor = Array.from(vendorMap.values())
      .map(v => ({
        vendorId: v.vendorId,
        vendorName: v.vendorName,
        styleCount: v.styleCount,
        totalFOB: Number(v.totalFOB.toFixed(2)),
        totalLanded: Number(v.totalLanded.toFixed(2)),
        avgMargin: v.marginCount ? Number((v.marginSum / v.marginCount).toFixed(1)) : 0,
        pctOfSeasonSpend: seasonSpend > 0 ? Number(((v.totalLanded / seasonSpend) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.totalLanded - a.totalLanded);
  }

  return result;
}

module.exports = {
  SECTION_ORDER,
  selectedUnitCost,
  lineSubtotal,
  pickScenario,
  sectionBreakdown,
  componentAggregation,
};
