/**
 * AwsmResume — Native Vector A4 PDF Generator (jsPDF)
 * ------------------------------------------------------------------
 * Produces TRUE text-selectable, searchable, ATS-readable A4 PDFs
 * with REAL clickable hyperlink annotations (mailto, tel, LinkedIn,
 * GitHub, Portfolio, Project links & Credential verification URLs).
 *
 * Supports:
 *  - All 8 templates (4 With Photo + 4 ATS No-Photo)
 *  - Dynamic sectionOrder & custom sectionTitles
 *  - Categorized ATS Skills ("Frontend: React, TypeScript") & Flat Skills
 *  - Language progress bars (Photo templates) & badges (ATS templates)
 *  - Uploaded Base64 profile photo or vector initials avatar
 *  - 1-Page Auto-Fit (adaptive dry-run scale) & Multi-Page (2–3+ pages)
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  const PAGE_W = 210; // A4 mm
  const PAGE_H = 297; // A4 mm

  function hexToRgb(hex) {
    const h = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : '16a34a';
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function mixWithWhite(rgb, factor) {
    return [
      Math.round(rgb[0] + (255 - rgb[0]) * factor),
      Math.round(rgb[1] + (255 - rgb[1]) * factor),
      Math.round(rgb[2] + (255 - rgb[2]) * factor)
    ];
  }

  /**
   * Standard PDF fonts (helvetica/times) use WinAnsi encoding.
   * Normalize smart punctuation & non-WinAnsi chars so zero garbled glyphs appear.
   */
  function pdfText(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/[\u2018\u2019\u201A]/g, "'")
      .replace(/[\u201C\u201D\u201E]/g, '"')
      .replace(/[\u2013\u2014\u2212]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/\u00A0/g, ' ')
      .replace(/\u20B9/g, 'Rs. ')
      .replace(/\u2022/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeLinkUrl(raw) {
    const u = global.RC.utils;
    const s = u.sanitizeUrl(raw);
    return s || '';
  }

  function getFontName(fontId) {
    return (fontId === 'merriweather' || fontId === 'playfair') ? 'times' : 'helvetica';
  }

  function getJsPDFConstructor() {
    if (global.jspdf && typeof global.jspdf.jsPDF === 'function') {
      return global.jspdf.jsPDF;
    }
    if (typeof global.jsPDF === 'function') {
      return global.jsPDF;
    }
    return null;
  }

  function getDensityMetrics(density, scale) {
    const base = density === 'compact'
      ? { body: 8.6, lh: 3.7, secGap: 4.5, entryGap: 2.8, padX: 12, padY: 11 }
      : density === 'spacious'
        ? { body: 9.8, lh: 4.5, secGap: 6.5, entryGap: 3.8, padX: 15, padY: 14 }
        : { body: 9.1, lh: 4.1, secGap: 5.5, entryGap: 3.3, padX: 13.5, padY: 12.5 };
    const s = scale || 1;
    return {
      body: Math.max(6.8, base.body * s),
      lh: Math.max(2.9, base.lh * s),
      secGap: Math.max(2.6, base.secGap * s),
      entryGap: Math.max(1.6, base.entryGap * s),
      padX: Math.max(9.5, base.padX * (0.65 + 0.35 * s)),
      padY: Math.max(8.5, base.padY * (0.65 + 0.35 * s)),
      scale: s
    };
  }

  function buildContactList(p) {
    const u = global.RC.utils;
    const out = [];
    if (p.email) {
      out.push({ label: pdfText(p.email), url: 'mailto:' + String(p.email).trim(), kind: 'email' });
    }
    if (p.phone) {
      const tel = String(p.phone).replace(/[^\d+]/g, '');
      out.push({ label: pdfText(p.phone), url: tel ? ('tel:' + tel) : '', kind: 'phone' });
    }
    if (p.location) {
      out.push({ label: pdfText(p.location), url: '', kind: 'loc' });
    }
    if (p.linkedin) {
      out.push({ label: pdfText(u.displayUrl(p.linkedin)), url: normalizeLinkUrl(p.linkedin), kind: 'li' });
    }
    if (p.github) {
      out.push({ label: pdfText(u.displayUrl(p.github)), url: normalizeLinkUrl(p.github), kind: 'gh' });
    }
    if (p.portfolio) {
      out.push({ label: pdfText(u.displayUrl(p.portfolio)), url: normalizeLinkUrl(p.portfolio), kind: 'web' });
    }
    return out;
  }

  /**
   * Draws a text string and attaches a clickable PDF hyperlink annotation if `url` is given.
   */
  function drawTextWithLink(doc, text, x, y, url, opts) {
    const clean = pdfText(text);
    if (!clean) return 0;
    const o = opts || {};
    if (o.align) doc.text(clean, x, y, { align: o.align });
    else doc.text(clean, x, y);
    const w = doc.getTextWidth(clean);
    if (url) {
      let lx = x;
      if (o.align === 'center') lx = x - w / 2;
      else if (o.align === 'right') lx = x - w;
      const fsPt = doc.getFontSize();
      const hMm = Math.max(3.2, fsPt * 0.42);
      try {
        doc.link(lx, y - hMm * 0.78, w, hMm, { url: url });
      } catch (e) {}
    }
    return w;
  }

  function drawAvatar(doc, p, x, y, size, accentRgb, onDark) {
    if (p.photoVisible === false) return;
    const u = global.RC.utils;
    const cx = x + size / 2;
    const cy = y + size / 2;

    if (p.photo && /^data:image\/(png|jpeg|jpg);base64,/i.test(p.photo)) {
      const fmt = /image\/png/i.test(p.photo) ? 'PNG' : 'JPEG';
      try {
        doc.addImage(p.photo, fmt, x, y, size, size);
        doc.setDrawColor(onDark ? 255 : accentRgb[0], onDark ? 255 : accentRgb[1], onDark ? 255 : accentRgb[2]);
        doc.setLineWidth(0.7);
        if (p.photoShape === 'rounded') {
          doc.roundedRect(x, y, size, size, 3, 3, 'S');
        } else {
          doc.rect(x, y, size, size, 'S');
        }
        return;
      } catch (err) {}
    }

    // Fallback: crisp vector initials badge
    if (onDark) {
      doc.setFillColor(255, 255, 255);
      doc.circle(cx, cy, size / 2, 'F');
      doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    } else {
      doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      if (p.photoShape === 'square') doc.rect(x, y, size, size, 'F');
      else if (p.photoShape === 'rounded') doc.roundedRect(x, y, size, size, 3, 3, 'F');
      else doc.circle(cx, cy, size / 2, 'F');
      doc.setTextColor(255, 255, 255);
    }
    doc.setFont(doc.getFont().fontName, 'bold');
    doc.setFontSize(size * 1.15);
    doc.text(u.getInitials(p.fullName), cx, cy + size * 0.12, { align: 'center' });
  }

  function buildPdfDocument(templateId, resume, design, scale) {
    const JsPDF = getJsPDFConstructor();
    if (!JsPDF) {
      throw new Error('jsPDF library failed to load. Please check your internet connection.');
    }

    const doc = new JsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    const u = global.RC.utils;
    const dept = global.RC.departments.getById(resume.department);
    const labels = Object.assign({}, dept.labels, resume.sectionTitles || {});
    const accentHex = /^#[0-9a-fA-F]{6}$/.test(design.accent) ? design.accent : '#16a34a';
    const accent = hexToRgb(accentHex);
    const accentSoft = mixWithWhite(accent, 0.88);
    const font = getFontName(design.font);
    const m = getDensityMetrics(design.density || 'standard', scale || 1);
    const p = resume.personal || {};
    const vis = resume.visibility || {};
    const contacts = buildContactList(p);
    const allKeys = global.RC.templates.getOrderedSectionKeys(resume);

    const isTwoColLeft = templateId === 'modern-split';
    const isTwoColRight = templateId === 'corporate-right' || templateId === 'creative-banner';
    const isVisual = ['modern-split', 'creative-banner', 'corporate-right', 'elegant-portrait'].indexOf(templateId) !== -1;

    const sideBg = templateId === 'modern-split' ? [220, 252, 231] : [241, 245, 249]; // light green / soft slate
    const sideBorder = templateId === 'modern-split' ? [187, 247, 208] : [203, 213, 225];
    const sideW = 64;
    const headerH = templateId === 'creative-banner' ? (35 * (0.75 + 0.25 * m.scale)) : 0;

    function paintPageChrome(pageNum) {
      if (isTwoColLeft) {
        doc.setFillColor(sideBg[0], sideBg[1], sideBg[2]);
        doc.rect(0, 0, sideW, PAGE_H, 'F');
        doc.setDrawColor(sideBorder[0], sideBorder[1], sideBorder[2]);
        doc.setLineWidth(0.3);
        doc.line(sideW, 0, sideW, PAGE_H);
      } else if (templateId === 'corporate-right') {
        const sx = PAGE_W - sideW;
        doc.setFillColor(sideBg[0], sideBg[1], sideBg[2]);
        doc.rect(sx, 0, sideW, PAGE_H, 'F');
        doc.setDrawColor(sideBorder[0], sideBorder[1], sideBorder[2]);
        doc.setLineWidth(0.3);
        doc.line(sx, 0, sx, PAGE_H);
      } else if (templateId === 'creative-banner') {
        if (pageNum === 1) {
          doc.setFillColor(accent[0], accent[1], accent[2]);
          doc.rect(0, 0, PAGE_W, headerH, 'F');
        }
        const sx = PAGE_W - sideW;
        const startY = pageNum === 1 ? headerH : 0;
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.3);
        doc.line(sx, startY + 6, sx, PAGE_H - 8);
      }
    }

    paintPageChrome(1);

    function ensurePage(pageNum) {
      while (doc.getNumberOfPages() < pageNum) {
        doc.addPage();
        paintPageChrome(doc.getNumberOfPages());
      }
      doc.setPage(pageNum);
    }

    // Track independent cursor for main column & sidebar column
    const colState = {
      main: { page: 1, y: m.padY },
      side: { page: 1, y: m.padY }
    };

    function getColBox(colName) {
      if (isTwoColLeft) {
        return colName === 'side'
          ? { x: 6.5, w: sideW - 13, minY: m.padY, maxY: PAGE_H - 10 }
          : { x: sideW + 9, w: PAGE_W - sideW - 18, minY: m.padY, maxY: PAGE_H - 10 };
      }
      if (isTwoColRight) {
        return colName === 'side'
          ? { x: PAGE_W - sideW + 6.5, w: sideW - 13, minY: m.padY, maxY: PAGE_H - 10 }
          : { x: 10, w: PAGE_W - sideW - 16, minY: m.padY, maxY: PAGE_H - 10 };
      }
      return { x: m.padX, w: PAGE_W - m.padX * 2, minY: m.padY, maxY: PAGE_H - 10 };
    }

    function checkBreak(colName, neededMm) {
      const box = getColBox(colName);
      const st = colState[colName];
      if (st.y + neededMm > box.maxY) {
        st.page += 1;
        ensurePage(st.page);
        st.y = box.minY;
      } else {
        ensurePage(st.page);
      }
    }

    // ---------- Section Heading ----------
    function drawSectionTitle(colName, title) {
      const box = getColBox(colName);
      const st = colState[colName];
      checkBreak(colName, m.lh * 2.4); // keep heading with at least 1 line below!

      const clean = pdfText(title).toUpperCase();
      doc.setFont(font, 'bold');
      doc.setFontSize(m.body + 0.2);

      if (templateId === 'classic-ats') {
        doc.setTextColor(15, 23, 42);
        doc.text(clean, box.x, st.y);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.35);
        doc.line(box.x, st.y + 1.4, box.x + box.w, st.y + 1.4);
        st.y += m.lh + 1.5;
      } else if (templateId === 'executive-serif') {
        doc.setTextColor(accent[0], accent[1], accent[2]);
        doc.text(clean, box.x + box.w / 2, st.y, { align: 'center' });
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.line(box.x, st.y + 1.4, box.x + box.w, st.y + 1.4);
        st.y += m.lh + 1.5;
      } else if (templateId === 'minimalist-clean') {
        doc.setFillColor(accent[0], accent[1], accent[2]);
        doc.rect(box.x, st.y - 3, 1.1, 3.8, 'F');
        doc.setTextColor(15, 23, 42);
        doc.text(clean, box.x + 2.8, st.y);
        st.y += m.lh + 0.6;
      } else {
        doc.setTextColor(colName === 'side' && templateId === 'modern-split' ? 20 : accent[0], colName === 'side' && templateId === 'modern-split' ? 83 : accent[1], colName === 'side' && templateId === 'modern-split' ? 45 : accent[2]);
        doc.text(clean, box.x, st.y);
        doc.setDrawColor(colName === 'side' && templateId === 'modern-split' ? 134 : 226, colName === 'side' && templateId === 'modern-split' ? 239 : 232, colName === 'side' && templateId === 'modern-split' ? 172 : 240);
        doc.setLineWidth(0.35);
        doc.line(box.x, st.y + 1.3, box.x + box.w, st.y + 1.3);
        st.y += m.lh + 1.3;
      }
    }

    // ---------- Wrapped Paragraph ----------
    function drawWrapped(colName, text, colorRgb, fontStyle, fontSizeOverride, indentX) {
      const box = getColBox(colName);
      const st = colState[colName];
      const fs = fontSizeOverride || m.body;
      const ix = indentX || 0;
      doc.setFont(font, fontStyle || 'normal');
      doc.setFontSize(fs);
      doc.setTextColor(colorRgb[0], colorRgb[1], colorRgb[2]);
      const lines = doc.splitTextToSize(pdfText(text), box.w - ix);
      const step = fs * 0.445;
      lines.forEach(function (line) {
        checkBreak(colName, step);
        doc.setFont(font, fontStyle || 'normal');
        doc.setFontSize(fs);
        doc.setTextColor(colorRgb[0], colorRgb[1], colorRgb[2]);
        doc.text(line, box.x + ix, st.y);
        st.y += step;
      });
    }

    // ---------- Bullets ----------
    function drawBullets(colName, items) {
      const box = getColBox(colName);
      const st = colState[colName];
      const cleanList = (items || []).map(function (b) { return pdfText(b); }).filter(Boolean);
      cleanList.forEach(function (text) {
        doc.setFont(font, 'normal');
        doc.setFontSize(m.body);
        const lines = doc.splitTextToSize(text, box.w - 4.2);
        const blockH = lines.length * m.lh;
        checkBreak(colName, Math.min(blockH, m.lh * 2.5));
        doc.setFillColor(accent[0], accent[1], accent[2]);
        doc.circle(box.x + 1.3, st.y - 1.1, 0.55, 'F');
        doc.setTextColor(51, 65, 85);
        lines.forEach(function (line, li) {
          if (li > 0) checkBreak(colName, m.lh);
          doc.setFont(font, 'normal');
          doc.setFontSize(m.body);
          doc.setTextColor(51, 65, 85);
          doc.text(line, box.x + 4, st.y);
          st.y += m.lh;
        });
        st.y += 0.5;
      });
    }

    // ---------- Contact Helpers ----------
    function drawInlineContacts(colName, centerAlign, textColorRgb) {
      if (!contacts.length) return;
      const box = getColBox(colName);
      const st = colState[colName];
      const fs = Math.max(7.2, m.body - 0.9);
      doc.setFont(font, 'normal');
      doc.setFontSize(fs);
      const sep = '   |   ';
      const sepW = doc.getTextWidth(sep);

      // Group contacts into wrapped rows preserving exact clickable bounding boxes!
      const rows = [];
      let row = [];
      let rowW = 0;
      contacts.forEach(function (c) {
        const w = doc.getTextWidth(c.label);
        const addW = row.length ? (sepW + w) : w;
        if (row.length && rowW + addW > box.w) {
          rows.push({ items: row, width: rowW });
          row = [{ item: c, w: w }];
          rowW = w;
        } else {
          row.push({ item: c, w: w });
          rowW += addW;
        }
      });
      if (row.length) rows.push({ items: row, width: rowW });

      rows.forEach(function (r) {
        checkBreak(colName, m.lh);
        let cx = centerAlign ? (box.x + (box.w - r.width) / 2) : box.x;
        r.items.forEach(function (entry, idx) {
          if (idx > 0) {
            doc.setTextColor(148, 163, 184);
            doc.text(sep, cx, st.y);
            cx += sepW;
          }
          const c = entry.item;
          if (c.url) {
            doc.setTextColor(textColorRgb[0], textColorRgb[1], textColorRgb[2]);
            drawTextWithLink(doc, c.label, cx, st.y, c.url);
          } else {
            doc.setTextColor(textColorRgb[0], textColorRgb[1], textColorRgb[2]);
            doc.text(c.label, cx, st.y);
          }
          cx += entry.w;
        });
        st.y += fs * 0.48;
      });
    }

    function drawStackContacts(colName, title) {
      if (!contacts.length) return;
      drawSectionTitle(colName, title);
      const box = getColBox(colName);
      const st = colState[colName];
      const fs = Math.max(7, m.body - 1.0);
      contacts.forEach(function (c) {
        doc.setFont(font, 'normal');
        doc.setFontSize(fs);
        const lines = doc.splitTextToSize(c.label, box.w);
        lines.forEach(function (ln, li) {
          checkBreak(colName, fs * 0.48);
          doc.setTextColor(c.url ? accent[0] : 51, c.url ? accent[1] : 65, c.url ? accent[2] : 85);
          if (c.url) {
            drawTextWithLink(doc, ln, box.x, st.y, c.url);
          } else {
            doc.text(ln, box.x, st.y);
          }
          st.y += fs * 0.46;
        });
        st.y += 0.7;
      });
      st.y += m.secGap * 0.6;
    }

    // ---------- Section Renderers ----------
    function renderSecSummary(colName) {
      if (vis.summary === false || !resume.summary || !resume.summary.trim()) return;
      drawSectionTitle(colName, labels.summary);
      drawWrapped(colName, resume.summary, [51, 65, 85], 'normal');
      colState[colName].y += m.secGap;
    }

    function renderSecSkills(colName) {
      if (vis.skills === false) return;
      const box = getColBox(colName);
      const st = colState[colName];
      const groups = (resume.skillGroups || []).filter(function (g) {
        return g && g.items && g.items.some(function (x) { return x && String(x).trim(); });
      });

      // Categorized ATS Skills: "Frontend: React, TypeScript, Next.js"
      if (resume.skillMode === 'grouped' && groups.length > 0) {
        drawSectionTitle(colName, labels.skills);
        groups.forEach(function (g) {
          const cat = pdfText(g.category || '');
          const vals = g.items.map(function (it) { return pdfText(it); }).filter(Boolean).join(', ');
          const prefix = cat ? (cat + ': ') : '';
          const full = prefix + vals;
          doc.setFont(font, 'normal');
          doc.setFontSize(m.body - (colName === 'side' ? 0.4 : 0));
          const lines = doc.splitTextToSize(full, box.w);
          lines.forEach(function (line, li) {
            checkBreak(colName, m.lh);
            if (li === 0 && prefix && line.indexOf(prefix) === 0) {
              doc.setFont(font, 'bold');
              doc.setTextColor(15, 23, 42);
              doc.text(prefix, box.x, st.y);
              const pw = doc.getTextWidth(prefix);
              doc.setFont(font, 'normal');
              doc.setTextColor(51, 65, 85);
              doc.text(line.slice(prefix.length), box.x + pw, st.y);
            } else {
              doc.setFont(font, 'normal');
              doc.setTextColor(51, 65, 85);
              doc.text(line, box.x, st.y);
            }
            st.y += m.lh;
          });
          st.y += 0.7;
        });
        st.y += m.secGap * 0.85;
        return;
      }

      if (!resume.skills || !resume.skills.length) return;
      drawSectionTitle(colName, labels.skills);
      if (templateId === 'classic-ats' || templateId === 'executive-serif') {
        drawWrapped(colName, resume.skills.join('  •  '), [51, 65, 85], 'normal');
      } else {
        // Render clean text pills (still 100% selectable text!)
        const fs = Math.max(6.8, m.body - 0.8);
        doc.setFont(font, 'bold');
        doc.setFontSize(fs);
        let cx = box.x;
        const pillH = fs * 0.44 + 2.0;
        resume.skills.forEach(function (sk) {
          const clean = pdfText(sk);
          if (!clean) return;
          const tw = doc.getTextWidth(clean);
          const pw = tw + 3.4;
          if (cx > box.x && cx + pw > box.x + box.w) {
            cx = box.x;
            st.y += pillH + 1.4;
            checkBreak(colName, pillH + 1);
          } else {
            checkBreak(colName, pillH + 1);
          }
          doc.setFillColor(accentSoft[0], accentSoft[1], accentSoft[2]);
          doc.roundedRect(cx, st.y - pillH + 1.4, pw, pillH, 1, 1, 'F');
          doc.setTextColor(accent[0], accent[1], accent[2]);
          doc.text(clean, cx + 1.7, st.y - 0.1);
          cx += pw + 1.5;
        });
        st.y += pillH + 0.4;
      }
      st.y += m.secGap;
    }

    function renderSecExperience(colName) {
      if (vis.experience === false || !resume.experience || !resume.experience.length) return;
      drawSectionTitle(colName, labels.experience);
      const box = getColBox(colName);
      const st = colState[colName];

      resume.experience.forEach(function (e, idx) {
        checkBreak(colName, m.lh * 3.2);
        const dateStr = pdfText([e.startDate, e.endDate].filter(Boolean).join(' - '));
        doc.setFont(font, 'bold');
        doc.setFontSize(m.body + 0.4);
        const dateFs = Math.max(7, m.body - 0.8);
        doc.setFont(font, 'normal');
        doc.setFontSize(dateFs);
        const dateW = dateStr ? doc.getTextWidth(dateStr) + 3 : 0;

        doc.setFont(font, 'bold');
        doc.setFontSize(m.body + 0.4);
        doc.setTextColor(15, 23, 42);
        const titleLines = doc.splitTextToSize(pdfText(e.title || 'Role Title'), box.w - dateW);
        doc.text(titleLines[0] || '', box.x, st.y);
        if (dateStr) {
          doc.setFont(font, 'bold');
          doc.setFontSize(dateFs);
          doc.setTextColor(100, 116, 139);
          doc.text(dateStr, box.x + box.w, st.y, { align: 'right' });
        }
        st.y += m.lh;

        const sub = pdfText([e.company, e.location].filter(Boolean).join('  •  '));
        if (sub) {
          doc.setFont(font, 'italic');
          doc.setFontSize(m.body - 0.3);
          doc.setTextColor(71, 85, 105);
          doc.text(sub, box.x, st.y);
          st.y += m.lh;
        }
        if (e.bullets && e.bullets.length) {
          drawBullets(colName, e.bullets);
        }
        if (idx < resume.experience.length - 1) st.y += m.entryGap;
      });
      st.y += m.secGap;
    }

    function renderSecEducation(colName) {
      if (vis.education === false || !resume.education || !resume.education.length) return;
      drawSectionTitle(colName, labels.education);
      const box = getColBox(colName);
      const st = colState[colName];

      resume.education.forEach(function (ed, idx) {
        checkBreak(colName, m.lh * 2.5);
        if (colName === 'side') {
          drawWrapped(colName, ed.degree || 'Degree', [15, 23, 42], 'bold', m.body - 0.2);
          if (ed.institution) drawWrapped(colName, ed.institution, [71, 85, 105], 'normal', m.body - 0.6);
          const meta = [ed.dateRange, ed.grade].filter(Boolean).join(' • ');
          if (meta) drawWrapped(colName, meta, [100, 116, 139], 'normal', m.body - 0.9);
        } else {
          const dateStr = pdfText(ed.dateRange || '');
          doc.setFont(font, 'normal');
          doc.setFontSize(m.body - 0.7);
          const dateW = dateStr ? doc.getTextWidth(dateStr) + 3 : 0;
          doc.setFont(font, 'bold');
          doc.setFontSize(m.body + 0.3);
          doc.setTextColor(15, 23, 42);
          const degLines = doc.splitTextToSize(pdfText(ed.degree || 'Degree'), box.w - dateW);
          doc.text(degLines[0] || '', box.x, st.y);
          if (dateStr) {
            doc.setFont(font, 'bold');
            doc.setFontSize(m.body - 0.7);
            doc.setTextColor(100, 116, 139);
            doc.text(dateStr, box.x + box.w, st.y, { align: 'right' });
          }
          st.y += m.lh;
          const inst = pdfText([ed.institution, ed.location].filter(Boolean).join('  •  '));
          if (inst) {
            doc.setFont(font, 'normal');
            doc.setFontSize(m.body - 0.2);
            doc.setTextColor(71, 85, 105);
            doc.text(inst, box.x, st.y);
            st.y += m.lh;
          }
          if (ed.grade) {
            doc.setFont(font, 'normal');
            doc.setFontSize(m.body - 0.6);
            doc.setTextColor(100, 116, 139);
            doc.text(pdfText(ed.grade), box.x, st.y);
            st.y += m.lh;
          }
        }
        if (idx < resume.education.length - 1) st.y += m.entryGap * 0.8;
      });
      st.y += m.secGap;
    }

    function renderSecProjects(colName) {
      if (vis.projects === false || !resume.projects || !resume.projects.length) return;
      drawSectionTitle(colName, labels.projects);
      const box = getColBox(colName);
      const st = colState[colName];

      resume.projects.forEach(function (pr, idx) {
        checkBreak(colName, m.lh * 2.6);
        const dateStr = pdfText(pr.date || '');
        const linkUrl = normalizeLinkUrl(pr.link);
        doc.setFont(font, 'bold');
        doc.setFontSize(m.body + 0.3);
        doc.setTextColor(15, 23, 42);
        const titleTxt = pdfText(pr.title || 'Project');
        const tw = drawTextWithLink(doc, titleTxt, box.x, st.y, linkUrl);
        if (linkUrl) {
          doc.setFont(font, 'normal');
          doc.setFontSize(m.body - 1.0);
          doc.setTextColor(accent[0], accent[1], accent[2]);
          drawTextWithLink(doc, '  [Link]', box.x + tw, st.y, linkUrl);
        }
        if (dateStr) {
          doc.setFont(font, 'bold');
          doc.setFontSize(m.body - 0.7);
          doc.setTextColor(100, 116, 139);
          doc.text(dateStr, box.x + box.w, st.y, { align: 'right' });
        }
        st.y += m.lh;
        if (pr.tech) {
          doc.setFont(font, 'bold');
          doc.setFontSize(m.body - 0.6);
          doc.setTextColor(accent[0], accent[1], accent[2]);
          doc.text(pdfText(pr.tech), box.x, st.y);
          st.y += m.lh;
        }
        if (pr.description) {
          drawWrapped(colName, pr.description, [51, 65, 85], 'normal');
        }
        if (idx < resume.projects.length - 1) st.y += m.entryGap * 0.85;
      });
      st.y += m.secGap;
    }

    function renderSecCertifications(colName) {
      if (vis.certifications === false || !resume.certifications || !resume.certifications.length) return;
      drawSectionTitle(colName, labels.certifications);
      const box = getColBox(colName);
      const st = colState[colName];

      resume.certifications.forEach(function (c, idx) {
        checkBreak(colName, m.lh * 2.0);
        const credUrl = normalizeLinkUrl(c.credential);
        if (colName === 'side') {
          doc.setFont(font, 'bold');
          doc.setFontSize(m.body - 0.3);
          doc.setTextColor(15, 23, 42);
          const nmLines = doc.splitTextToSize(pdfText(c.name || 'Certification'), box.w);
          nmLines.forEach(function (ln) {
            checkBreak(colName, m.lh - 0.3);
            if (credUrl) drawTextWithLink(doc, ln, box.x, st.y, credUrl);
            else doc.text(ln, box.x, st.y);
            st.y += m.lh - 0.3;
          });
          const meta = [c.issuer, c.year].filter(Boolean).join(' • ');
          if (meta) drawWrapped(colName, meta, [71, 85, 105], 'normal', m.body - 0.9);
          if (credUrl) {
            doc.setFont(font, 'bold');
            doc.setFontSize(m.body - 1.1);
            doc.setTextColor(accent[0], accent[1], accent[2]);
            drawTextWithLink(doc, 'Verify Credential', box.x, st.y, credUrl);
            st.y += m.lh - 0.5;
          } else if (c.note) {
            drawWrapped(colName, c.note, [100, 116, 139], 'italic', m.body - 1.0);
          }
        } else {
          const rightTxt = pdfText(c.year || '');
          doc.setFont(font, 'bold');
          doc.setFontSize(m.body);
          doc.setTextColor(15, 23, 42);
          const title = pdfText(c.name || 'Certification') + (c.issuer ? (' - ' + pdfText(c.issuer)) : '');
          const rw = rightTxt ? 20 : 0;
          const lines = doc.splitTextToSize(title, box.w - rw);
          if (credUrl) drawTextWithLink(doc, lines[0] || '', box.x, st.y, credUrl);
          else doc.text(lines[0] || '', box.x, st.y);
          if (rightTxt) {
            doc.setFont(font, 'bold');
            doc.setFontSize(m.body - 0.7);
            doc.setTextColor(100, 116, 139);
            doc.text(rightTxt, box.x + box.w, st.y, { align: 'right' });
          }
          st.y += m.lh;
          if (credUrl) {
            doc.setFont(font, 'bold');
            doc.setFontSize(m.body - 0.9);
            doc.setTextColor(accent[0], accent[1], accent[2]);
            drawTextWithLink(doc, 'Verify Credential', box.x, st.y, credUrl);
            st.y += m.lh - 0.4;
          } else if (c.credential || c.note) {
            const extra = [c.credential ? ('ID: ' + c.credential) : '', c.note || ''].filter(Boolean).join(' • ');
            drawWrapped(colName, extra, [100, 116, 139], 'normal', m.body - 0.8);
          }
        }
        if (idx < resume.certifications.length - 1) st.y += m.entryGap * 0.55;
      });
      st.y += m.secGap;
    }

    function renderSecLanguages(colName) {
      if (vis.languages === false || !resume.languages || !resume.languages.length) return;
      drawSectionTitle(colName, labels.languages);
      const box = getColBox(colName);
      const st = colState[colName];

      if (isVisual) {
        resume.languages.forEach(function (l) {
          checkBreak(colName, m.lh + 3);
          const pct = u.getProficiencyPercent(l.level);
          doc.setFont(font, 'bold');
          doc.setFontSize(m.body - 0.4);
          doc.setTextColor(15, 23, 42);
          doc.text(pdfText(l.name), box.x, st.y);
          doc.setFont(font, 'normal');
          doc.setFontSize(m.body - 0.9);
          doc.setTextColor(71, 85, 105);
          doc.text(pdfText(l.level || 'Professional'), box.x + box.w, st.y, { align: 'right' });
          st.y += 1.6;
          // Progress bar track + fill (vector!)
          doc.setFillColor(203, 213, 225);
          doc.roundedRect(box.x, st.y, box.w, 1.4, 0.7, 0.7, 'F');
          doc.setFillColor(accent[0], accent[1], accent[2]);
          doc.roundedRect(box.x, st.y, Math.max(3, box.w * (pct / 100)), 1.4, 0.7, 0.7, 'F');
          st.y += 3.6;
        });
      } else {
        // ATS No-Photo: clean selectable text badges
        const line = resume.languages.map(function (l) {
          return pdfText(l.name) + (l.level ? (' (' + pdfText(l.level) + ')') : '');
        }).join('   •   ');
        drawWrapped(colName, line, [15, 23, 42], 'normal');
      }
      st.y += m.secGap * 0.85;
    }

    function renderSecCustom(colName, csId) {
      const cs = (resume.customSections || []).find(function (x) { return x.id === csId; });
      if (!cs || cs.visible === false) return;
      const items = (cs.items || []).filter(function (i) { return i && String(i).trim(); });
      if (!items.length) return;
      drawSectionTitle(colName, cs.title || 'Additional Information');
      drawBullets(colName, items);
      colState[colName].y += m.secGap;
    }

    function renderByKey(colName, key) {
      switch (key) {
        case 'summary': return renderSecSummary(colName);
        case 'skills': return renderSecSkills(colName);
        case 'experience': return renderSecExperience(colName);
        case 'education': return renderSecEducation(colName);
        case 'projects': return renderSecProjects(colName);
        case 'certifications': return renderSecCertifications(colName);
        case 'languages': return renderSecLanguages(colName);
        default: return renderSecCustom(colName, key);
      }
    }

    // ---------- Template Headers ----------
    const fullName = pdfText(p.fullName || 'Your Full Name');
    const jobTitle = pdfText(p.jobTitle || 'Target Job Title');

    if (templateId === 'modern-split') {
      const sb = getColBox('side');
      const avSize = 26 * (0.85 + 0.15 * m.scale);
      if (p.photoVisible !== false) {
        drawAvatar(doc, p, sb.x + (sb.w - avSize) / 2, colState.side.y, avSize, accent, false);
        colState.side.y += avSize + 5;
      }
      doc.setFont(font, 'bold');
      doc.setFontSize(13 * (0.85 + 0.15 * m.scale));
      doc.setTextColor(5, 46, 22);
      const nameLines = doc.splitTextToSize(fullName, sb.w);
      nameLines.forEach(function (ln) {
        doc.text(ln, sb.x + sb.w / 2, colState.side.y, { align: 'center' });
        colState.side.y += 5;
      });
      doc.setFont(font, 'normal');
      doc.setFontSize(m.body - 0.5);
      doc.setTextColor(22, 101, 52);
      const roleLines = doc.splitTextToSize(jobTitle, sb.w);
      roleLines.forEach(function (ln) {
        doc.text(ln, sb.x + sb.w / 2, colState.side.y, { align: 'center' });
        colState.side.y += 3.8;
      });
      doc.setDrawColor(134, 239, 172);
      doc.line(sb.x, colState.side.y + 1, sb.x + sb.w, colState.side.y + 1);
      colState.side.y += 6;
      drawStackContacts('side', 'Contact');

      const sideSet = new Set(['skills', 'languages', 'certifications']);
      allKeys.filter(function (k) { return sideSet.has(k); }).forEach(function (k) { renderByKey('side', k); });
      allKeys.filter(function (k) { return !sideSet.has(k); }).forEach(function (k) { renderByKey('main', k); });

    } else if (templateId === 'creative-banner') {
      const avSize = 22;
      const hx = 12;
      const textX = p.photoVisible !== false ? hx + avSize + 6 : hx;
      if (p.photoVisible !== false) {
        drawAvatar(doc, p, hx, (headerH - avSize) / 2, avSize, accent, true);
      }
      doc.setFont(font, 'bold');
      doc.setFontSize(19 * (0.85 + 0.15 * m.scale));
      doc.setTextColor(255, 255, 255);
      doc.text(fullName, textX, headerH * 0.44);
      doc.setFont(font, 'normal');
      doc.setFontSize(m.body + 0.6);
      doc.setTextColor(240, 253, 244);
      doc.text(jobTitle, textX, headerH * 0.63);

      // Right-aligned clickable white contacts inside banner
      let cy = 7.5;
      doc.setFontSize(Math.max(6.6, m.body - 1.3));
      doc.setTextColor(255, 255, 255);
      contacts.forEach(function (c) {
        drawTextWithLink(doc, c.label, PAGE_W - 10, cy, c.url, { align: 'right' });
        cy += 4.1;
      });

      colState.main.y = headerH + 8;
      colState.side.y = headerH + 8;
      const sideSet = new Set(['skills', 'education', 'certifications', 'languages']);
      allKeys.filter(function (k) { return !sideSet.has(k); }).forEach(function (k) { renderByKey('main', k); });
      allKeys.filter(function (k) { return sideSet.has(k); }).forEach(function (k) { renderByKey('side', k); });

    } else if (templateId === 'corporate-right') {
      const mb = getColBox('main');
      doc.setFont(font, 'bold');
      doc.setFontSize(19 * (0.85 + 0.15 * m.scale));
      doc.setTextColor(15, 23, 42);
      doc.text(fullName, mb.x, colState.main.y + 4);
      colState.main.y += 9.5;
      doc.setFont(font, 'bold');
      doc.setFontSize(m.body + 1);
      doc.setTextColor(accent[0], accent[1], accent[2]);
      doc.text(jobTitle, mb.x, colState.main.y);
      doc.setDrawColor(accent[0], accent[1], accent[2]);
      doc.setLineWidth(0.9);
      doc.line(mb.x, colState.main.y + 2.5, mb.x + mb.w, colState.main.y + 2.5);
      colState.main.y += 8;

      const sb = getColBox('side');
      if (p.photoVisible !== false) {
        const avSize = 25;
        drawAvatar(doc, p, sb.x + (sb.w - avSize) / 2, colState.side.y, avSize, accent, false);
        colState.side.y += avSize + 6;
      }
      drawStackContacts('side', 'Details');
      const sideSet = new Set(['skills', 'education', 'certifications', 'languages']);
      allKeys.filter(function (k) { return !sideSet.has(k); }).forEach(function (k) { renderByKey('main', k); });
      allKeys.filter(function (k) { return sideSet.has(k); }).forEach(function (k) { renderByKey('side', k); });

    } else if (templateId === 'elegant-portrait') {
      const mb = getColBox('main');
      const avSize = 24;
      if (p.photoVisible !== false) {
        drawAvatar(doc, p, mb.x + mb.w - avSize, colState.main.y - 1, avSize, accent, false);
      }
      doc.setFont(font, 'bold');
      doc.setFontSize(20 * (0.85 + 0.15 * m.scale));
      doc.setTextColor(15, 23, 42);
      doc.text(fullName, mb.x, colState.main.y + 5);
      colState.main.y += 10.5;
      doc.setFont(font, 'bold');
      doc.setFontSize(m.body + 1);
      doc.setTextColor(accent[0], accent[1], accent[2]);
      doc.text(jobTitle, mb.x, colState.main.y);
      colState.main.y += 5;
      drawInlineContacts('main', false, [51, 65, 85]);
      colState.main.y = Math.max(colState.main.y, m.padY + avSize + 3);
      doc.setDrawColor(accent[0], accent[1], accent[2]);
      doc.setLineWidth(0.7);
      doc.line(mb.x, colState.main.y, mb.x + mb.w, colState.main.y);
      colState.main.y += 6;
      allKeys.forEach(function (k) { renderByKey('main', k); });

    } else if (templateId === 'classic-ats') {
      const mb = getColBox('main');
      doc.setFont(font, 'bold');
      doc.setFontSize(19 * (0.85 + 0.15 * m.scale));
      doc.setTextColor(15, 23, 42);
      doc.text(fullName, mb.x + mb.w / 2, colState.main.y + 3, { align: 'center' });
      colState.main.y += 8.2;
      doc.setFont(font, 'bold');
      doc.setFontSize(m.body + 0.5);
      doc.setTextColor(51, 65, 85);
      doc.text(jobTitle, mb.x + mb.w / 2, colState.main.y, { align: 'center' });
      colState.main.y += 4.5;
      drawInlineContacts('main', true, [15, 23, 42]);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.5);
      doc.line(mb.x, colState.main.y + 0.6, mb.x + mb.w, colState.main.y + 0.6);
      colState.main.y += 6;
      allKeys.forEach(function (k) { renderByKey('main', k); });

    } else if (templateId === 'executive-serif') {
      const mb = getColBox('main');
      doc.setFillColor(accent[0], accent[1], accent[2]);
      doc.roundedRect(mb.x + mb.w / 2 - 11, colState.main.y - 2, 22, 1.5, 0.7, 0.7, 'F');
      colState.main.y += 5;
      doc.setFont(font, 'bold');
      doc.setFontSize(19.5 * (0.85 + 0.15 * m.scale));
      doc.setTextColor(15, 23, 42);
      doc.text(fullName, mb.x + mb.w / 2, colState.main.y, { align: 'center' });
      colState.main.y += 5;
      doc.setFont(font, 'bold');
      doc.setFontSize(m.body + 0.1);
      doc.setTextColor(accent[0], accent[1], accent[2]);
      doc.text(jobTitle.toUpperCase(), mb.x + mb.w / 2, colState.main.y, { align: 'center' });
      colState.main.y += 4.5;
      drawInlineContacts('main', true, [51, 65, 85]);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.35);
      doc.line(mb.x, colState.main.y + 0.6, mb.x + mb.w, colState.main.y + 0.6);
      colState.main.y += 6;
      allKeys.forEach(function (k) { renderByKey('main', k); });

    } else if (templateId === 'minimalist-clean') {
      const mb = getColBox('main');
      doc.setFillColor(accent[0], accent[1], accent[2]);
      doc.rect(mb.x, colState.main.y - 1.5, 1.4, 16.5, 'F');
      doc.setFont(font, 'bold');
      doc.setFontSize(20 * (0.85 + 0.15 * m.scale));
      doc.setTextColor(15, 23, 42);
      doc.text(fullName, mb.x + 4.5, colState.main.y + 4);
      colState.main.y += 9;
      doc.setFont(font, 'bold');
      doc.setFontSize(m.body + 0.8);
      doc.setTextColor(accent[0], accent[1], accent[2]);
      doc.text(jobTitle, mb.x + 4.5, colState.main.y);
      colState.main.y += 4.8;
      drawInlineContacts('main', false, [71, 85, 105]);
      colState.main.y += 4;
      allKeys.forEach(function (k) { renderByKey('main', k); });

    } else {
      // tech-compact
      const mb = getColBox('main');
      doc.setFont(font, 'bold');
      doc.setFontSize(17.5 * (0.85 + 0.15 * m.scale));
      doc.setTextColor(15, 23, 42);
      doc.text(fullName, mb.x, colState.main.y + 3);
      doc.setFont(font, 'bold');
      doc.setFontSize(m.body + 0.3);
      doc.setTextColor(accent[0], accent[1], accent[2]);
      doc.text(jobTitle, mb.x, colState.main.y + 7.5);
      // Right-aligned clickable contact stack (all links preserved!)
      let cy = colState.main.y - 0.5;
      doc.setFont(font, 'normal');
      doc.setFontSize(Math.max(6.6, m.body - 1.3));
      doc.setTextColor(51, 65, 85);
      contacts.forEach(function (c) {
        drawTextWithLink(doc, c.label, mb.x + mb.w, cy, c.url, { align: 'right' });
        cy += 3.3;
      });
      colState.main.y = Math.max(colState.main.y + 10.5, cy + 1.5);
      doc.setDrawColor(accent[0], accent[1], accent[2]);
      doc.setLineWidth(0.7);
      doc.line(mb.x, colState.main.y, mb.x + mb.w, colState.main.y);
      colState.main.y += 5;
      allKeys.forEach(function (k) { renderByKey('main', k); });
    }

    return doc;
  }

  function stampBrandedFooter(doc) {
    const totalPages = doc.getNumberOfPages();
    const label = 'Built with AwsmResume  |  awsmresume.vercel.app';
    const url = 'https://awsmresume.vercel.app/';
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(100, 116, 139);
      const w = doc.getTextWidth(label);
      const x = (PAGE_W - w) / 2;
      const y = PAGE_H - 4.2;
      if (typeof doc.textWithLink === 'function') {
        doc.textWithLink(label, x, y, { url: url });
      } else {
        doc.text(label, PAGE_W / 2, y, { align: 'center' });
      }
    }
  }

  function generateAndSave(templateId, resume, design, filename, options) {
    const autoFit = design.autoFitOnePage !== false;
    const opts = options || {};
    let doc = null;

    if (autoFit) {
      // Smart dry-run scale selection to fit cleanly on 1 A4 page while preserving sharpness & selectability
      const candidates = [1.0, 0.94, 0.88, 0.83, 0.78, 0.74];
      for (let i = 0; i < candidates.length; i++) {
        doc = buildPdfDocument(templateId, resume, design, candidates[i]);
        if (doc.getNumberOfPages() === 1) break;
      }
    } else {
      doc = buildPdfDocument(templateId, resume, design, 1.0);
    }

    // Option A: subtle clickable credit line for free branded download; zero branding for paid/token/admin!
    if (opts.brandedFooter) {
      stampBrandedFooter(doc);
    }

    // Add PDF metadata (ATS-friendly document properties)
    const fullName = pdfText((resume.personal || {}).fullName || 'Resume');
    doc.setProperties({
      title: fullName + ' - Resume',
      subject: pdfText((resume.personal || {}).jobTitle || 'Professional Resume'),
      author: fullName,
      creator: 'AwsmResume'
    });

    doc.save(filename || 'Resume.pdf');
    return { pages: doc.getNumberOfPages(), branded: Boolean(opts.brandedFooter) };
  }

  global.RC.pdf = {
    buildPdfDocument: buildPdfDocument,
    generateAndSave: generateAndSave,
    isAvailable: function () { return Boolean(getJsPDFConstructor()); }
  };
})(window);
