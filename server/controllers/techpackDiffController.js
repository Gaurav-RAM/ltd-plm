const TechPackVersion = require('../models/TechPackVersion');

const GENERAL_FIELDS = [
  'description', 'category', 'gender', 'type', 'brand', 'designer',
  'collection', 'status', 'sellPrice', 'retailPrice',
];

function normalizeVal(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'object' && v instanceof Date) return v.toISOString();
  return v;
}

function diffScalar(from, to) {
  const f = normalizeVal(from);
  const t = normalizeVal(to);
  if (JSON.stringify(f) === JSON.stringify(t)) return null;
  if (f == null && t != null) return 'added';
  if (f != null && t == null) return 'removed';
  return 'changed';
}

function diffGeneral(a, b) {
  const rows = [];
  for (const field of GENERAL_FIELDS) {
    const kind = diffScalar(a?.style?.[field], b?.style?.[field]);
    if (kind) {
      rows.push({
        key: `general.${field}`,
        field,
        kind,
        from: normalizeVal(a?.style?.[field]),
        to: normalizeVal(b?.style?.[field]),
      });
    }
  }
  return rows;
}

function diffColorways(a, b) {
  const aMap = new Map((a?.style?.colours || []).map(c => [String(c._id || c.name), c]));
  const bMap = new Map((b?.style?.colours || []).map(c => [String(c._id || c.name), c]));
  const keys = new Set([...aMap.keys(), ...bMap.keys()]);
  const rows = [];
  for (const key of keys) {
    const av = aMap.get(key);
    const bv = bMap.get(key);
    if (!av) {
      rows.push({ key: `color.${key}`, field: bv.name, kind: 'added', from: null, to: `${bv.hexCode || ''} ${bv.pantoneRef || ''}`.trim() });
      continue;
    }
    if (!bv) {
      rows.push({ key: `color.${key}`, field: av.name, kind: 'removed', from: `${av.hexCode || ''} ${av.pantoneRef || ''}`.trim(), to: null });
      continue;
    }
    ['hexCode', 'pantoneRef', 'labDipStatus'].forEach(fld => {
      const kind = diffScalar(av[fld], bv[fld]);
      if (kind) {
        rows.push({
          key: `color.${key}.${fld}`,
          field: `${av.name || bv.name} · ${fld}`,
          kind,
          from: normalizeVal(av[fld]),
          to: normalizeVal(bv[fld]),
        });
      }
    });
  }
  return rows;
}

function flattenBOMItems(snapshot) {
  const out = new Map();
  const bom = snapshot?.bom;
  if (!bom?.sections) return out;
  for (const section of bom.sections) {
    for (const item of section.items || []) {
      const id = item._id || `${section.sectionName}:${item.itemNo}:${item.description}`;
      out.set(String(id), {
        section: section.sectionName,
        itemNo: item.itemNo,
        description: item.description,
        placement: item.placement,
        qty: item.qty,
      });
    }
  }
  return out;
}

function diffBOM(a, b) {
  const aMap = flattenBOMItems(a);
  const bMap = flattenBOMItems(b);
  const keys = new Set([...aMap.keys(), ...bMap.keys()]);
  const rows = [];
  for (const key of keys) {
    const av = aMap.get(key);
    const bv = bMap.get(key);
    if (!av) {
      rows.push({
        key: `bom.${key}`,
        section: bv.section,
        label: `#${bv.itemNo} ${bv.description || ''}`,
        kind: 'added',
        from: null,
        to: `${bv.qty ?? ''} ${bv.placement ? `@ ${bv.placement}` : ''}`.trim(),
      });
      continue;
    }
    if (!bv) {
      rows.push({
        key: `bom.${key}`,
        section: av.section,
        label: `#${av.itemNo} ${av.description || ''}`,
        kind: 'removed',
        from: `${av.qty ?? ''} ${av.placement ? `@ ${av.placement}` : ''}`.trim(),
        to: null,
      });
      continue;
    }
    ['description', 'placement', 'qty'].forEach(fld => {
      const kind = diffScalar(av[fld], bv[fld]);
      if (kind) {
        rows.push({
          key: `bom.${key}.${fld}`,
          section: bv.section,
          label: `#${bv.itemNo} · ${fld}`,
          kind,
          from: normalizeVal(av[fld]),
          to: normalizeVal(bv[fld]),
        });
      }
    });
  }
  return rows;
}

function diffMeasurements(a, b) {
  const rows = [];
  const aMap = new Map((a?.specification?.measurements || []).map(m => [m.pom, m]));
  const bMap = new Map((b?.specification?.measurements || []).map(m => [m.pom, m]));
  const keys = new Set([...aMap.keys(), ...bMap.keys()]);
  for (const pom of keys) {
    const av = aMap.get(pom);
    const bv = bMap.get(pom);
    if (!av) {
      rows.push({ key: `pom.${pom}.added`, pom, size: '*', kind: 'added', from: null, to: 'new POM' });
      continue;
    }
    if (!bv) {
      rows.push({ key: `pom.${pom}.removed`, pom, size: '*', kind: 'removed', from: 'removed', to: null });
      continue;
    }
    const aSizes = new Map((av.values || []).map(v => [v.size, v.value]));
    const bSizes = new Map((bv.values || []).map(v => [v.size, v.value]));
    const sizes = new Set([...aSizes.keys(), ...bSizes.keys()]);
    for (const size of sizes) {
      const kind = diffScalar(aSizes.get(size), bSizes.get(size));
      if (kind) {
        rows.push({
          key: `pom.${pom}.${size}`,
          pom,
          size,
          kind,
          from: normalizeVal(aSizes.get(size)),
          to: normalizeVal(bSizes.get(size)),
        });
      }
    }
  }
  return rows;
}

function diffSamples(a, b) {
  const aMap = new Map((a?.samples || []).map(s => [`${s.sampleType}-${s.round}`, s]));
  const bMap = new Map((b?.samples || []).map(s => [`${s.sampleType}-${s.round}`, s]));
  const keys = new Set([...aMap.keys(), ...bMap.keys()]);
  const rows = [];
  for (const key of keys) {
    const av = aMap.get(key);
    const bv = bMap.get(key);
    if (!av) {
      rows.push({ key: `sample.${key}`, field: key, kind: 'added', from: null, to: bv.status || 'new' });
      continue;
    }
    if (!bv) {
      rows.push({ key: `sample.${key}`, field: key, kind: 'removed', from: av.status || 'removed', to: null });
      continue;
    }
    const kind = diffScalar(av.status, bv.status);
    if (kind) {
      rows.push({
        key: `sample.${key}.status`,
        field: `${key} · status`,
        kind,
        from: av.status,
        to: bv.status,
      });
    }
  }
  return rows;
}

exports.diff = async (req, res) => {
  try {
    const styleId = req.params.id;
    const from = parseInt(req.query.from, 10);
    const to = parseInt(req.query.to, 10);
    if (!Number.isFinite(from) || !Number.isFinite(to)) {
      return res.status(400).json({ message: 'from and to version numbers are required' });
    }

    const [fromDoc, toDoc] = await Promise.all([
      TechPackVersion.findOne({ style: styleId, version: from }).lean(),
      TechPackVersion.findOne({ style: styleId, version: to }).lean(),
    ]);
    if (!fromDoc || !toDoc) {
      return res.status(404).json({ message: 'One or both versions not found' });
    }

    const a = fromDoc.snapshot || {};
    const b = toDoc.snapshot || {};

    res.json({
      from: { version: fromDoc.version, label: fromDoc.label, contentHash: fromDoc.contentHash },
      to: { version: toDoc.version, label: toDoc.label, contentHash: toDoc.contentHash },
      identical: fromDoc.contentHash === toDoc.contentHash,
      general: diffGeneral(a, b),
      colorways: diffColorways(a, b),
      bom: diffBOM(a, b),
      measurements: diffMeasurements(a, b),
      samples: diffSamples(a, b),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
