const PDFDocument = require('pdfkit');
const Style = require('../models/Style');
const BOM = require('../models/BOM');
const Specification = require('../models/Specification');
const {
  MARGIN, CONTENT_WIDTH, BRAND_COLOR_DARK,
  TEXT_DARK, TEXT_MUTED,
  loadLogo, resolveImageBuffer,
  drawBrandedHeader, drawSectionTitle, drawSubSectionTitle,
  checkPageBreak, drawPageFooters, drawTable, drawFieldGrid,
} = require('../utils/pdfHelpers');

exports.generateSummarySheet = async (req, res) => {
  try {
    const style = await Style.findById(req.params.id)
      .populate('season', 'code name')
      .populate('createdBy', 'name');
    if (!style) return res.status(404).json({ message: 'Style not found' });

    const bom = await BOM.findOne({ styleId: style._id })
      .populate('sections.items.fabricRef', 'fabricId name fiberContent referenceImage')
      .populate('sections.items.trimRef', 'trimId name referenceImage')
      .populate('sections.items.artworkRef', 'artworkId name type dimensions placement files');
    const spec = await Specification.findOne({ styleId: style._id });

    const logoBuf = await loadLogo();

    const doc = new PDFDocument({ size: 'A4', margin: MARGIN, bufferPages: true });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${style.styleNo}-summary.pdf"`);
    doc.pipe(res);

    const sizes = style.sizes || [];
    const colours = style.colours || [];

    // ===== COVER: Style Overview + Colorways =====
    drawBrandedHeader(doc, style.styleNo, logoBuf);
    let y = drawSectionTitle(doc, 'STYLE SUMMARY');

    const fields = [
      ['Description', style.description || '-'],
      ['Season', style.season?.code ? `${style.season.code} - ${style.season.name}` : '-'],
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

    // Colorways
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

    // ===== SKETCHES & TECHNICAL DRAWINGS =====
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
          } catch {
            y += 5;
          }
        }
        if (sketch.label) {
          doc.font('Helvetica-Oblique').fontSize(7).fillColor(TEXT_MUTED)
            .text(sketch.label, MARGIN, y, { width: CONTENT_WIDTH, lineBreak: false });
          y = doc.y + 3;
        }
        y += 4;
      }
    }

    // ===== BILL OF MATERIALS =====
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
          let code = item.fabricRef?.fabricId
            || item.trimRef?.trimId
            || item.artworkRef?.artworkId || '';
          const row = [
            item.itemNo?.toString() || '',
            code,
            item.description || '',
            item.placement || '',
            item.qty?.toString() || '',
          ];
          colours.forEach(c => {
            const cv = (item.colorwayValues || []).find(
              v => v.colourId?.toString() === c._id?.toString()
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
          if (item.fabricRef?.referenceImage && !seenRefs.has(item.fabricRef.fabricId)) {
            seenRefs.add(item.fabricRef.fabricId);
            refImages.push({ id: item.fabricRef.fabricId, url: item.fabricRef.referenceImage });
          }
          if (item.trimRef?.referenceImage && !seenRefs.has(item.trimRef.trimId)) {
            seenRefs.add(item.trimRef.trimId);
            refImages.push({ id: item.trimRef.trimId, url: item.trimRef.referenceImage });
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

    // ===== ARTWORK PLACEMENT =====
    if (bom?.sections?.length > 0) {
      const seen = new Set();
      const artworks = [];
      bom.sections.forEach(section => {
        section.items.forEach(item => {
          if (item.artworkRef?.artworkId && !seen.has(item.artworkRef.artworkId)) {
            seen.add(item.artworkRef.artworkId);
            artworks.push(item.artworkRef);
          }
        });
      });

      if (artworks.length > 0) {
        y = checkPageBreak(doc, y, 60, style.styleNo, logoBuf);
        doc.y = y;
        y = drawSectionTitle(doc, 'ARTWORK PLACEMENT');

        for (const artwork of artworks) {
          y = checkPageBreak(doc, y, 60, style.styleNo, logoBuf);

          doc.fontSize(9).font('Helvetica-Bold').fillColor(BRAND_COLOR_DARK)
            .text(`${artwork.artworkId} - ${artwork.name}`, MARGIN, y, { width: CONTENT_WIDTH, lineBreak: false, ellipsis: true });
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

    drawPageFooters(doc);
    doc.end();
  } catch (error) {
    console.error('Summary sheet generation error:', error);
    if (!res.headersSent) {
      res.status(500).json({ message: 'Failed to generate summary sheet' });
    }
  }
};
