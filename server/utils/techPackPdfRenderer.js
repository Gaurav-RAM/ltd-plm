const PDFDocument = require('pdfkit');
const {
  MARGIN, CONTENT_WIDTH, BRAND_COLOR, BRAND_COLOR_DARK,
  TEXT_DARK, TEXT_MUTED,
  loadLogo, resolveImageBuffer,
  drawBrandedHeader, drawSectionTitle, drawSubSectionTitle,
  checkPageBreak, drawPageFooters, drawTable, drawFieldGrid,
  drawWatermark,
} = require('./pdfHelpers');

function findItemImageRef(item, resolvedFabrics, resolvedTrims) {
  if (item.fabricRef) {
    const id = item.fabricRef._id || item.fabricRef;
    const fabric = resolvedFabrics.find(f => String(f._id) === String(id));
    if (fabric) return { code: fabric.fabricId, referenceImage: fabric.referenceImage };
  }
  if (item.trimRef) {
    const id = item.trimRef._id || item.trimRef;
    const trim = resolvedTrims.find(t => String(t._id) === String(id));
    if (trim) return { code: trim.trimId, referenceImage: trim.referenceImage };
  }
  return null;
}

function itemCode(item, resolvedFabrics, resolvedTrims, resolvedArtworks) {
  if (item.fabricRef) {
    const id = item.fabricRef._id || item.fabricRef;
    const fabric = resolvedFabrics.find(f => String(f._id) === String(id));
    if (fabric) return fabric.fabricId || '';
  }
  if (item.trimRef) {
    const id = item.trimRef._id || item.trimRef;
    const trim = resolvedTrims.find(t => String(t._id) === String(id));
    if (trim) return trim.trimId || '';
  }
  if (item.artworkRef) {
    const id = item.artworkRef._id || item.artworkRef;
    const artwork = resolvedArtworks.find(a => String(a._id) === String(id));
    if (artwork) return artwork.artworkId || '';
  }
  return '';
}

async function renderTechPackPDF(doc, snapshot, options = {}) {
  const {
    round = null,
    includeComments = true,
    watermark = null,
    versionLabel = null,
  } = options;

  const style = snapshot.style || {};
  const bom = snapshot.bom || null;
  const spec = snapshot.specification || null;
  const samples = snapshot.samples || [];
  const fitComments = includeComments ? (snapshot.fitComments || []) : [];
  const ppComments = includeComments ? (snapshot.ppComments || []) : [];
  const resolvedFabrics = snapshot.resolvedFabrics || [];
  const resolvedTrims = snapshot.resolvedTrims || [];
  const resolvedArtworks = snapshot.resolvedArtworks || [];
  const season = snapshot.season || style.season || null;

  const logoBuf = await loadLogo();
  const sizes = style.sizes || [];
  const colours = style.colours || [];

  const roundSuffix = round ? ` — Round ${round}` : '';
  const versionSuffix = versionLabel ? ` — ${versionLabel}` : '';

  drawBrandedHeader(doc, style.styleNo, logoBuf);
  let y = drawSectionTitle(doc, `TECH PACK${versionSuffix}${roundSuffix}`);

  const fields = [
    ['Description', style.description || '-'],
    ['Season', season?.code ? `${season.code} - ${season.name || ''}` : '-'],
    ['Collection', style.collection || '-'],
    ['Brand', style.brand || '-'],
    ['Category', style.category || '-'],
    ['Type', style.type || '-'],
    ['Gender', style.gender || '-'],
    ['Designer', style.designer || '-'],
    ['Status', style.status || '-'],
    ['Sell Price', style.sellPrice ? `$${style.sellPrice}` : '-'],
    ['Retail Price', style.retailPrice ? `$${style.retailPrice}` : '-'],
  ];

  const fieldStartY = y + 2;
  const fieldEndY = drawFieldGrid(doc, fields, fieldStartY);

  let hasImage = false;
  const primaryImg = style.images?.find(img => img.isPrimary) || style.images?.[0];
  if (primaryImg) {
    const imgBuf = await resolveImageBuffer(primaryImg.url);
    if (imgBuf) {
      try {
        doc.image(imgBuf, 350, fieldStartY, { fit: [190, 160] });
        hasImage = true;
      } catch {}
    }
  }

  y = hasImage ? Math.max(fieldEndY + 10, fieldStartY + 165) : fieldEndY + 10;
  doc.y = y;

  if (colours.length > 0) {
    y = checkPageBreak(doc, y, 60, style.styleNo, logoBuf);
    doc.y = y;
    y = drawSectionTitle(doc, 'COLORWAYS');
    const swatchSize = 24;
    const swatchGap = 10;
    const labelW = swatchSize + 36;
    const maxPerRow = Math.floor(CONTENT_WIDTH / (labelW + swatchGap));
    const swatchStartY = y;

    colours.forEach((c, i) => {
      const col = i % maxPerRow;
      const row = Math.floor(i / maxPerRow);
      const sx = MARGIN + col * (labelW + swatchGap);
      const sy = swatchStartY + row * (swatchSize + 18);
      doc.save();
      doc.rect(sx, sy, swatchSize, swatchSize).fill(c.hexCode || '#cccccc');
      doc.restore();
      doc.font('Helvetica').fontSize(6.5).fillColor(TEXT_DARK)
        .text(c.name, sx, sy + swatchSize + 2, { width: labelW, lineBreak: false, ellipsis: true });
    });

    const totalRows = Math.ceil(colours.length / maxPerRow);
    y = swatchStartY + totalRows * (swatchSize + 18) + 6;
    doc.y = y;
  }

  if (spec?.sketches?.length > 0) {
    y = checkPageBreak(doc, y, 120, style.styleNo, logoBuf);
    doc.y = y;
    y = drawSectionTitle(doc, 'SKETCHES & TECHNICAL DRAWINGS');

    for (const sketch of spec.sketches) {
      y = checkPageBreak(doc, y, 160, style.styleNo, logoBuf);
      const imgBuf = await resolveImageBuffer(sketch.url);
      if (imgBuf) {
        try {
          doc.image(imgBuf, MARGIN, y, { fit: [CONTENT_WIDTH, 150] });
          y += 155;
        } catch { y += 5; }
      }
      if (sketch.label) {
        doc.font('Helvetica-Oblique').fontSize(7).fillColor(TEXT_MUTED)
          .text(sketch.label, MARGIN, y, { width: CONTENT_WIDTH, lineBreak: false });
        y = doc.y + 3;
      }
      y += 4;
    }
  }

  if (spec?.measurements?.length > 0) {
    y = checkPageBreak(doc, y, 50, style.styleNo, logoBuf);
    doc.y = y;
    y = drawSectionTitle(doc, 'MEASUREMENT SPECIFICATIONS');

    const pomW = 110;
    const descW = 90;
    const tolW = 30;
    const remainingW = CONTENT_WIDTH - pomW - descW - tolW * 2;
    const sizeW = sizes.length > 0 ? Math.min(50, remainingW / sizes.length) : 0;

    const measColumns = [
      { label: 'POM', width: pomW },
      { label: 'Description', width: descW },
      { label: 'Tol +', width: tolW, align: 'center' },
      { label: 'Tol -', width: tolW, align: 'center' },
      ...sizes.map(s => ({ label: s, width: sizeW, align: 'center' })),
    ];

    const measRows = spec.measurements.map(m => {
      const row = [
        m.pom || '',
        m.description || '',
        m.tolerancePlus ? `+${m.tolerancePlus}` : '0',
        m.toleranceMinus ? `-${m.toleranceMinus}` : '0',
      ];
      sizes.forEach(s => {
        const val = (m.values || []).find(v => v.size === s);
        row.push(val?.value != null ? String(val.value) : '');
      });
      return row;
    });

    y = drawTable(doc, measColumns, measRows, y, style.styleNo, {
      fontSize: 7, rowHeight: 16, logoBuf,
    });
    y += 6;
  }

  if (bom?.sections?.length > 0) {
    y = checkPageBreak(doc, y, 50, style.styleNo, logoBuf);
    doc.y = y;
    y = drawSectionTitle(doc, 'BILL OF MATERIALS');

    for (const section of bom.sections) {
      if (section.sectionName === 'Make') continue;
      if (!section.items?.length) continue;

      y = checkPageBreak(doc, y, 40, style.styleNo, logoBuf);
      doc.y = y;
      y = drawSubSectionTitle(doc, section.sectionName);

      const colW = colours.length > 0
        ? Math.min(60, (CONTENT_WIDTH - 300) / colours.length) : 0;

      const bomCols = [
        { label: '#', width: 25, align: 'center' },
        { label: 'Code', width: 70 },
        { label: 'Description', width: 100 },
        { label: 'Placement', width: 70 },
        { label: 'Qty', width: 30, align: 'center' },
        ...colours.map(c => ({ label: c.name, width: colW })),
      ];

      const bomRows = section.items.map(item => {
        const code = itemCode(item, resolvedFabrics, resolvedTrims, resolvedArtworks);
        const row = [
          item.itemNo?.toString() || '',
          code,
          item.description || '',
          item.placement || '',
          item.qty?.toString() || '',
        ];
        colours.forEach(c => {
          const cv = (item.colorwayValues || []).find(
            v => String(v.colourId) === String(c._id)
          );
          row.push(cv?.value || '-');
        });
        return row;
      });

      y = drawTable(doc, bomCols, bomRows, y, style.styleNo, {
        fontSize: 6.5, rowHeight: 16, logoBuf,
      });

      const refImages = [];
      const seenRefs = new Set();
      section.items.forEach(item => {
        const ref = findItemImageRef(item, resolvedFabrics, resolvedTrims);
        if (ref?.referenceImage && !seenRefs.has(ref.code)) {
          seenRefs.add(ref.code);
          refImages.push({ id: ref.code, url: ref.referenceImage });
        }
      });

      if (refImages.length > 0) {
        y += 4;
        let imgX = MARGIN;
        const imgRowH = 62;
        for (const ref of refImages) {
          if (imgX + 75 > MARGIN + CONTENT_WIDTH) { imgX = MARGIN; y += imgRowH + 14; }
          y = checkPageBreak(doc, y, imgRowH + 14, style.styleNo, logoBuf);
          const imgBuf = await resolveImageBuffer(ref.url);
          if (imgBuf) {
            try {
              doc.image(imgBuf, imgX, y, { fit: [60, imgRowH] });
              doc.fontSize(5.5).font('Helvetica').fillColor(TEXT_MUTED)
                .text(ref.id, imgX, y + imgRowH + 2, { width: 60, align: 'center', lineBreak: false, ellipsis: true });
            } catch {}
            imgX += 72;
          }
        }
        y += imgRowH + 14;
      }

      y += 6;
    }
  }

  const makeSection = bom?.sections?.find(s => s.sectionName === 'Make');
  const makeNotes = Array.isArray(bom?.makeNotes)
    ? bom.makeNotes.filter(n => n && String(n).trim().length > 0)
    : [];
  const hasMakeItems = !!(makeSection && makeSection.items?.length > 0);

  if (hasMakeItems || makeNotes.length > 0) {
    y = checkPageBreak(doc, y, 60, style.styleNo, logoBuf);
    doc.y = y;
    y = drawSectionTitle(doc, 'MAKE / CONSTRUCTION');

    if (hasMakeItems) {
      const descW = 260;
      const placementW = 160;
      const makeCols = [
        { label: '#', width: 25, align: 'center' },
        { label: 'Description', width: descW },
        { label: 'Placement', width: placementW },
      ];

      const makeRows = makeSection.items.map(item => [
        item.itemNo?.toString() || '',
        item.description || '',
        item.placement || '',
      ]);

      y = drawTable(doc, makeCols, makeRows, y, style.styleNo, {
        fontSize: 7, rowHeight: 16, logoBuf,
      });
      y += 6;
    }

    if (makeNotes.length > 0) {
      y = checkPageBreak(doc, y, 30, style.styleNo, logoBuf);
      doc.y = y;
      y = drawSubSectionTitle(doc, 'Construction Notes');

      makeNotes.forEach((note, idx) => {
        y = checkPageBreak(doc, y, 20, style.styleNo, logoBuf);
        const numText = `${idx + 1}.`;
        doc.font('Helvetica-Bold').fontSize(7.5).fillColor(TEXT_DARK)
          .text(numText, MARGIN, y, { width: 18, lineBreak: false });
        doc.font('Helvetica').fontSize(7.5).fillColor(TEXT_DARK)
          .text(String(note), MARGIN + 18, y, { width: CONTENT_WIDTH - 18 });
        y = doc.y + 4;
      });

      y += 4;
    }
  }

  if (bom?.sections?.length > 0 && resolvedArtworks.length > 0) {
    const seen = new Set();
    const usedArtworks = [];
    bom.sections.forEach(section => {
      section.items.forEach(item => {
        if (!item.artworkRef) return;
        const id = item.artworkRef._id || item.artworkRef;
        const artwork = resolvedArtworks.find(a => String(a._id) === String(id));
        if (artwork && !seen.has(String(artwork._id))) {
          seen.add(String(artwork._id));
          usedArtworks.push(artwork);
        }
      });
    });

    if (usedArtworks.length > 0) {
      y = checkPageBreak(doc, y, 60, style.styleNo, logoBuf);
      doc.y = y;
      y = drawSectionTitle(doc, 'ARTWORK PLACEMENT');

      for (const artwork of usedArtworks) {
        y = checkPageBreak(doc, y, 60, style.styleNo, logoBuf);

        doc.fontSize(9).font('Helvetica-Bold').fillColor(BRAND_COLOR_DARK)
          .text(`${artwork.artworkId || ''} - ${artwork.name || ''}`, MARGIN, y, { width: CONTENT_WIDTH, lineBreak: false, ellipsis: true });
        y = doc.y + 2;

        const meta = [
          artwork.type ? `Type: ${artwork.type}` : null,
          artwork.dimensions ? `Dimensions: ${artwork.dimensions}` : null,
          artwork.placement ? `Placement: ${artwork.placement}` : null,
        ].filter(Boolean).join('    ');
        if (meta) {
          doc.fontSize(7).font('Helvetica').fillColor(TEXT_MUTED)
            .text(meta, MARGIN, y, { width: CONTENT_WIDTH, lineBreak: false, ellipsis: true });
          y = doc.y + 4;
        }

        const imgFile = (artwork.files || []).find(f => f.format?.includes('image'));
        if (imgFile) {
          y = checkPageBreak(doc, y, 110, style.styleNo, logoBuf);
          const imgBuf = await resolveImageBuffer(imgFile.url);
          if (imgBuf) {
            try {
              doc.image(imgBuf, MARGIN, y, { fit: [180, 100] });
              y += 105;
            } catch {}
          }
        }
        y += 6;
      }
    }
  }

  if (samples.length > 0) {
    y = checkPageBreak(doc, y, 50, style.styleNo, logoBuf);
    doc.y = y;
    y = drawSectionTitle(doc, round ? `SAMPLES — ROUND ${round}` : 'SAMPLES');

    const sampleCols = [
      { label: 'Type', width: 100 },
      { label: 'Round', width: 50, align: 'center' },
      { label: 'Status', width: 80 },
      { label: 'Vendor', width: 100 },
      { label: 'Requested', width: 80 },
      { label: 'Received', width: 80 },
    ];
    const sampleRows = samples.map(s => [
      (s.sampleType || '').replace(/_/g, ' '),
      s.round?.toString() || '1',
      (s.status || '').replace(/_/g, ' '),
      s.vendor?.companyName || s.vendor?.name || '-',
      s.requestedDate ? new Date(s.requestedDate).toLocaleDateString() : '-',
      s.receivedDate ? new Date(s.receivedDate).toLocaleDateString() : '-',
    ]);

    y = drawTable(doc, sampleCols, sampleRows, y, style.styleNo, {
      fontSize: 7, rowHeight: 16, logoBuf,
    });
    y += 6;
  }

  if (includeComments && (fitComments.length > 0 || ppComments.length > 0)) {
    y = checkPageBreak(doc, y, 50, style.styleNo, logoBuf);
    doc.y = y;
    y = drawSectionTitle(doc, round ? `COMMENTS — ROUND ${round}` : 'COMMENTS');

    if (fitComments.length > 0) {
      doc.y = y;
      y = drawSubSectionTitle(doc, 'Fit Comments');

      for (const c of fitComments) {
        y = checkPageBreak(doc, y, 30, style.styleNo, logoBuf);
        doc.fontSize(7.5).font('Helvetica-Bold').fillColor(TEXT_DARK)
          .text(`[${c.commentType || ''}] ${c.area || ''}`, MARGIN, y, { width: CONTENT_WIDTH });
        y = doc.y + 1;

        y = checkPageBreak(doc, y, 14, style.styleNo, logoBuf);
        doc.font('Helvetica').fontSize(7.5).fillColor(TEXT_DARK)
          .text(c.comment || '', MARGIN, y, { width: CONTENT_WIDTH });
        y = doc.y + 1;

        y = checkPageBreak(doc, y, 12, style.styleNo, logoBuf);
        doc.fontSize(6.5).fillColor(TEXT_MUTED)
          .text(`${c.createdBy?.name || ''} — Round ${c.round || 1} — ${c.isResolved ? 'Resolved' : 'Open'}`, MARGIN, y, { width: CONTENT_WIDTH });
        y = doc.y + 8;
      }
    }

    if (ppComments.length > 0) {
      y = checkPageBreak(doc, y, 30, style.styleNo, logoBuf);
      doc.y = y;
      y = drawSubSectionTitle(doc, 'PP Comments (by Colorway)');

      const grouped = {};
      ppComments.forEach(c => {
        const colName = colours.find(
          col => String(col._id) === String(c.colourId)
        )?.name || 'General';
        if (!grouped[colName]) grouped[colName] = [];
        grouped[colName].push(c);
      });

      for (const [colName, comments] of Object.entries(grouped)) {
        y = checkPageBreak(doc, y, 20, style.styleNo, logoBuf);
        doc.fontSize(8).font('Helvetica-Bold').fillColor(BRAND_COLOR)
          .text(colName, MARGIN, y, { width: CONTENT_WIDTH });
        y = doc.y + 3;

        for (const c of comments) {
          y = checkPageBreak(doc, y, 30, style.styleNo, logoBuf);
          doc.fontSize(7.5).font('Helvetica-Bold').fillColor(TEXT_DARK)
            .text(`[${c.commentType || ''}] ${c.component || ''}`, MARGIN + 6, y, { width: CONTENT_WIDTH - 12 });
          y = doc.y + 1;

          y = checkPageBreak(doc, y, 14, style.styleNo, logoBuf);
          doc.font('Helvetica').fontSize(7.5).fillColor(TEXT_DARK)
            .text(c.comment || '', MARGIN + 6, y, { width: CONTENT_WIDTH - 12 });
          y = doc.y + 1;

          y = checkPageBreak(doc, y, 12, style.styleNo, logoBuf);
          doc.fontSize(6.5).fillColor(TEXT_MUTED)
            .text(`${c.createdBy?.name || ''} — Round ${c.round || 1} — ${c.isResolved ? 'Resolved' : 'Open'}`, MARGIN + 6, y, { width: CONTENT_WIDTH - 12 });
          y = doc.y + 8;
        }
      }
    }
  }

  drawPageFooters(doc);
  if (watermark) {
    drawWatermark(doc, watermark);
  }
}

async function streamTechPackPDF(res, snapshot, options = {}) {
  const style = snapshot.style || {};
  const filename = options.filename
    || `${style.styleNo || 'techpack'}-techpack${options.versionLabel ? `-${options.versionLabel}` : ''}.pdf`;

  const doc = new PDFDocument({ size: 'A4', margin: MARGIN, bufferPages: true });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${options.inline ? 'inline' : 'attachment'}; filename="${filename}"`
  );
  doc.pipe(res);
  await renderTechPackPDF(doc, snapshot, options);
  doc.end();
}

async function renderTechPackPDFToBuffer(snapshot, options = {}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: MARGIN, bufferPages: true });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    renderTechPackPDF(doc, snapshot, options)
      .then(() => doc.end())
      .catch((err) => {
        try { doc.end(); } catch {}
        reject(err);
      });
  });
}

module.exports = {
  renderTechPackPDF,
  streamTechPackPDF,
  renderTechPackPDFToBuffer,
};
