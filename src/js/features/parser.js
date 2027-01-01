/**
 * AwsmResume — Smart Client-Side Old-Resume Auto-Fill Parser
 * ------------------------------------------------------------------
 * Supports .PDF (PDF.js), .DOCX (Mammoth.js), .TXT, and Pasted Text.
 * Implements strict ATS rules:
 *  - Prevents wrapped lowercase words (e.g. "languages.") from triggering section headers
 *  - Parenthesis-aware inline parsing inside ADDITIONAL INFORMATION
 *  - Strict spoken-language validation (blocks programming languages, shifts, availability)
 *  - Multi-format date extraction (2022-2026, 06/2025-08/2025, Jan 2022 – Present)
 *  - Computes unfilled fields/sections for amber highlighting & summary banner
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  // Comprehensive spoken/world languages whitelist (lowercase)
  const SPOKEN_LANGUAGES = new Set([
    'english', 'hindi', 'bengali', 'bangla', 'marathi', 'tamil', 'telugu',
    'kannada', 'malayalam', 'gujarati', 'punjabi', 'urdu', 'odia', 'oriya',
    'assamese', 'sanskrit', 'nepali', 'konkani', 'sindhi', 'kashmiri',
    'maithili', 'dogri', 'santali', 'manipuri', 'bhojpuri', 'rajasthani',
    'tulu', 'haryanvi', 'french', 'german', 'spanish', 'italian', 'portuguese',
    'mandarin', 'chinese', 'cantonese', 'japanese', 'korean', 'arabic',
    'russian', 'dutch', 'polish', 'turkish', 'persian', 'farsi', 'swahili',
    'thai', 'vietnamese', 'indonesian', 'malay', 'hebrew', 'greek', 'czech',
    'swedish', 'norwegian', 'danish', 'finnish', 'hungarian', 'romanian',
    'ukrainian', 'filipino', 'tagalog', 'burmese', 'sinhala', 'pashto', 'tibetan'
  ]);

  const NON_LANGUAGE_TERMS = /\b(shift|shifts|rotational|night|day|morning|evening|weekend|immediate|join|joining|notice|period|availability|available|relocate|relocation|willing|flexible|remote|hybrid|onsite|office|travel|salary|ctc|expected|current|gender|male|female|marital|married|single|unmarried|nationality|indian|passport|visa|license|driving|dob|birth|python|java|javascript|typescript|react|angular|vue|node|html|css|sql|c\+\+|csharp|ruby|php|swift|kotlin|golang|rust|scala|perl|bash|shell|powershell|r\s+programming|matlab|json|xml|yaml|excel|word|powerpoint|voice|chat|email|support|customer|bpo|full[- ]time|part[- ]time|contract|internship|hours)\b/i;

  // Section header definitions (strict matching only)
  const HEADER_MAP = [
    { key: 'summary', re: /^(?:professional\s+summary|executive\s+summary|executive\s+profile|career\s+summary|career\s+profile|profile\s+summary|resume\s+summary|career\s+objective|professional\s+objective|objective|summary|profile|personal\s+profile|personal\s+statement|about\s+me|professional\s+profile|clinical\s+summary|academic\s+profile|growth\s+summary)$/i },
    { key: 'skills', re: /^(?:technical\s+skills|technical\s+expertise|technical\s+knowledge|core\s+skills|key\s+skills|professional\s+skills|soft\s+skills|hard\s+skills|it\s+skills|computer\s+skills|skills\s*(?:&|and)\s*(?:competencies|expertise|abilities)|core\s+competencies|competencies|areas\s+of\s+expertise|expertise|skills|tech\s+stack|tools\s*(?:&|and)\s*technologies|technologies|clinical\s+skills|technical\s+proficiencies|proficiencies|skills\s+summary)$/i },
    { key: 'experience', re: /^(?:work\s+experience|work\s+history|job\s+history|professional\s+experience|employment\s+history|employment|career\s+history|career\s+background|career\s+experience|experience\s+summary|experience|relevant\s+experience|industry\s+experience|practical\s+experience|internships?\s*(?:&|and)\s*experience|internships?|clinical\s+experience(?:\s*(?:&|and)\s*rotations)?|hospital\s+experience|teaching\s+(?:experience|positions)|academic\s+experience|engineering\s+experience)$/i },
    { key: 'education', re: /^(?:education(?:\s*(?:&|and)\s*qualifications?)?|academic\s+qualifications?|academic\s+background|academic\s+history|academic\s+details|educational\s+qualifications?|educational\s+background|scholastic\s+record|academics|qualifications?|medical\s+education(?:\s*(?:&|and)\s*training)?)$/i },
    { key: 'projects', re: /^(?:key\s+projects|major\s+projects?|mini\s+projects?|software\s+projects?|project\s+work|academic\s*(?:&|and)\s*personal\s+projects|personal\s+projects|projects|selected\s+projects|notable\s+projects|research\s+projects|publications\s*(?:&|and)\s*research|campaigns\s*(?:&|and)\s*case\s+studies|industrial\s+projects|case\s+studies)$/i },
    { key: 'certifications', re: /^(?:certifications?\s*(?:&|and)\s*licenses?|licenses?\s*(?:&|and)\s*certifications?|certifications?|certificates?|courses?\s*(?:&|and)\s*certifications?|certificates?\s*(?:&|and)\s*courses?|professional\s+certifications?|medical\s+licenses?|awards?\s*(?:&|and)\s*certifications?|certifications?\s*(?:&|and)\s*awards?|certifications?\s*(?:&|and)\s*courses?|certifications?\s*(?:&|and)\s*training|training\s*(?:&|and)\s*certifications?)$/i },
    { key: 'languages', re: /^(?:languages?\s+known|known\s+languages?|spoken\s+languages?|languages?\s+spoken|language\s+(?:skills?|proficiency)|linguistic\s+skills?|languages?)$/i },
    { key: 'additional', re: /^(?:additional\s+information|additional\s+details|other\s+information|miscellaneous|personal\s+details)$/i }
  ];

  // Distinct multi-page ATS custom sections (kept as their own titled sections!)
  const CUSTOM_HEADER_RE = /^(?:awards?\s*(?:&|and)\s*honors?|honors?\s*(?:&|and)\s*awards?|awards?|achievements?(?:\s*(?:&|and)\s*awards?)?|publications?(?:\s*(?:&|and)\s*papers?)?|research\s+interests?|patents?|conferences?(?:\s*(?:&|and)\s*workshops?)?|seminars?(?:\s*(?:&|and)\s*workshops?)?|workshops?(?:\s*(?:&|and)\s*training)?|training(?:\s*(?:&|and)\s*workshops?)?|volunteer(?:\s+work|\s+experience)?|community\s+involvement|leadership(?:\s+experience|\s*(?:&|and)\s*activities)?|extra[- ]?curricular(?:\s+activities)?|co[- ]?curricular(?:\s+activities)?|activities\s*(?:&|and)\s*achievements?|open\s+source(?:\s+contributions?)?|professional\s+memberships?|memberships?|affiliations?|references?|declaration|interests?\s*(?:&|and)\s*hobbies|hobbies\s*(?:&|and)\s*interests?|hobbies|interests?|strengths?|key\s+achievements?|notable\s+achievements?|speaking\s*(?:&|and)\s*talks?|positions\s+of\s+responsibility)$/i;

  // Unified date range matcher:
  // Supports: 2022-2026 | 2022 – 2026 | 06/2025-08/2025 | Jan 2022 – Present | May 2021 to Dec 2023 | 2023 – Current
  const MONTH = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
  const DATE_TOKEN = '(?:' + MONTH + '\\.?\\s+\\d{4}|\\d{1,2}\\/\\d{4}|\\d{1,2}-\\d{4}|\\d{4})';
  const END_TOKEN = '(?:' + DATE_TOKEN + '|Present|Current|Now|Ongoing|Till\\s+Date|To\\s+Date)';
  const DATE_RANGE_RE = new RegExp('(' + DATE_TOKEN + '\\s*(?:[-–—]|\\bto\\b)\\s*' + END_TOKEN + ')', 'i');
  const SINGLE_YEAR_RE = /\b(19\d{2}|20\d{2})\b/;

  // ---------- File Extraction ----------

  function stripPdfIconNoise(str) {
    return String(str || '')
      .replace(/[\uE000-\uF8FF\uFE0F\u200D\uFFFD]/g, '')
      .replace(/[\u25A0-\u27BF]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function groupItemsIntoLines(items) {
    const linesMap = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const str = stripPdfIconNoise(it.text);
      if (!str) continue;
      let line = linesMap.find(function (l) { return Math.abs(l.y - it.y) <= 3.5; });
      if (!line) {
        line = { y: it.y, parts: [] };
        linesMap.push(line);
      }
      line.parts.push({ x: it.x, w: typeof it.w === 'number' ? it.w : 0, text: str });
    }
    linesMap.sort(function (a, b) { return b.y - a.y; });
    return linesMap.map(function (l) {
      l.parts.sort(function (a, b) { return a.x - b.x; });
      let out = '';
      let prevEnd = null;
      let prevText = '';
      for (let i = 0; i < l.parts.length; i++) {
        const part = l.parts[i];
        if (!out) {
          out = part.text;
        } else {
          const gap = (prevEnd !== null) ? (part.x - prevEnd) : 99;
          const isEmailJoin = (
            (/^[a-zA-Z0-9._%+-]+$/.test(prevText) && /^@/.test(part.text) && gap <= 8) ||
            (/@$/.test(prevText) && /^[a-zA-Z0-9.-]+/.test(part.text) && gap <= 8) ||
            (/^\.[a-zA-Z]{2,}$/.test(part.text) && /@[a-zA-Z0-9.-]+$/.test(prevText) && gap <= 6)
          );
          const isTouching = prevEnd !== null && gap <= 1.8 && !/^[•|]/.test(part.text) && !/[•|]$/.test(prevText);
          out += (isTouching || isEmailJoin) ? part.text : (' ' + part.text);
        }
        prevEnd = part.x + (part.w || 0);
        prevText = part.text;
      }
      return out
        .replace(/([a-zA-Z0-9._%+-]+)\s+@\s*([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '$1@$2')
        .replace(/([a-zA-Z0-9._%+-]+)@\s+([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '$1@$2')
        .replace(/\s+/g, ' ')
        .trim();
    }).filter(Boolean);
  }

  function mergeCloseChunksForGutter(normItems) {
    // Merge touching/same-word PDF spans (gap <= 10px) so a column gutter can never slice inside an email, URL, or phrase
    const rows = [];
    for (let i = 0; i < normItems.length; i++) {
      const it = normItems[i];
      let row = rows.find(function (r) { return Math.abs(r.y - it.y) <= 3.5; });
      if (!row) {
        row = { y: it.y, parts: [] };
        rows.push(row);
      }
      row.parts.push(it);
    }
    const merged = [];
    for (let r = 0; r < rows.length; r++) {
      const parts = rows[r].parts.slice().sort(function (a, b) { return a.x - b.x; });
      let cur = null;
      for (let i = 0; i < parts.length; i++) {
        const it = parts[i];
        const end = it.x + it.w;
        if (!cur) {
          cur = { x: it.x, end: end, y: rows[r].y };
        } else if (it.x - cur.end <= 10) {
          cur.end = Math.max(cur.end, end);
        } else {
          merged.push({ x: cur.x, w: cur.end - cur.x, y: cur.y });
          cur = { x: it.x, end: end, y: rows[r].y };
        }
      }
      if (cur) merged.push({ x: cur.x, w: cur.end - cur.x, y: cur.y });
    }
    return merged;
  }

  function detectTwoColumnSplitX(normItems, pageWidth) {
    if (!normItems || normItems.length < 12 || !pageWidth) return 0;
    const chunks = mergeCloseChunksForGutter(normItems);
    const minX = pageWidth * 0.24;
    const maxX = pageWidth * 0.56;
    const step = Math.max(4, pageWidth / 120);
    let bestX = 0;
    let bestScore = Infinity;

    for (let x = minX; x <= maxX; x += step) {
      let crossings = 0;
      let leftCount = 0;
      let rightCount = 0;
      let nearLeft = 0;
      let nearRight = 0;
      for (let i = 0; i < chunks.length; i++) {
        const it = chunks[i];
        const end = it.x + it.w;
        // True crossing: merged chunk physically spans across the gutter margin
        if (it.x < x - 5 && end > x + 5) {
          crossings++;
        } else if (it.x + it.w * 0.5 < x) {
          leftCount++;
          if (end > x - 18) nearLeft++;
        } else {
          rightCount++;
          if (it.x < x + 18) nearRight++;
        }
      }
      // Valid 2-column sidebar layout needs real content on BOTH sides and almost zero crossings
      if (leftCount < 5 || rightCount < 6) continue;
      if (crossings > 1) continue;
      const score = crossings * 100 + nearLeft * 3 + nearRight * 3;
      if (score < bestScore) {
        bestScore = score;
        bestX = x;
      }
    }
    return bestX;
  }

  // ---------- Lazy Client-Side OCR (Tesseract.js v5) for Scanned PDFs & Images ----------

  let tesseractLoadPromise = null;
  function loadTesseract() {
    if (global.Tesseract && typeof global.Tesseract.recognize === 'function') {
      return Promise.resolve(global.Tesseract);
    }
    if (tesseractLoadPromise) return tesseractLoadPromise;
    tesseractLoadPromise = new Promise(function (resolve, reject) {
      if (typeof document === 'undefined') {
        reject(new Error('OCR requires a browser environment.'));
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      s.async = true;
      s.onload = function () {
        if (global.Tesseract) resolve(global.Tesseract);
        else reject(new Error('Tesseract.js loaded but unavailable.'));
      };
      s.onerror = function () {
        tesseractLoadPromise = null;
        reject(new Error('Could not load OCR engine (check internet connection) or use Paste Resume Text.'));
      };
      document.head.appendChild(s);
    });
    return tesseractLoadPromise;
  }

  function makeSubCanvas(srcCanvas, sx, sy, sw, sh, invertColors) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(sw));
    c.height = Math.max(1, Math.round(sh));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, c.width, c.height);
    try {
      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        let lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (invertColors) lum = 255 - lum;
        // Mild contrast stretch so OCR reads faint/colored text sharply
        lum = lum < 145 ? Math.max(0, (lum - 20) * 0.85) : Math.min(255, lum + (255 - lum) * 0.4);
        d[i] = d[i + 1] = d[i + 2] = lum;
      }
      ctx.putImageData(imgData, 0, 0);
    } catch (e) {}
    return c;
  }

  function detectDarkSidebarSplitPx(canvas) {
    try {
      const w = canvas.width;
      const h = canvas.height;
      const ctx = canvas.getContext('2d');
      const data = ctx.getImageData(0, 0, w, h).data;
      const colBright = new Float32Array(w);
      const yStep = Math.max(2, Math.floor(h / 90));
      let samples = 0;
      for (let y = 0; y < h; y += yStep) {
        samples++;
        const rowOff = y * w * 4;
        for (let x = 0; x < w; x += 2) {
          const i = rowOff + x * 4;
          colBright[x] += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        }
      }
      for (let x = 0; x < w; x += 2) colBright[x] /= Math.max(1, samples);

      const minX = Math.floor(w * 0.24);
      const maxX = Math.floor(w * 0.56);
      let bestX = 0;
      let bestJump = 0;
      for (let x = minX; x < maxX; x += 4) {
        // Compare average brightness 30px left vs 30px right of edge
        let lSum = 0, lCnt = 0, rSum = 0, rCnt = 0;
        for (let dx = 6; dx <= 40; dx += 4) {
          const lx = Math.max(0, (x - dx) & ~1);
          const rx = Math.min(w - 1, (x + dx) & ~1);
          lSum += colBright[lx]; lCnt++;
          rSum += colBright[rx]; rCnt++;
        }
        const lAvg = lSum / lCnt;
        const rAvg = rSum / rCnt;
        if (lAvg < 115 && rAvg > 180 && (rAvg - lAvg) > bestJump) {
          bestJump = rAvg - lAvg;
          bestX = x;
        }
      }
      return bestX;
    } catch (e) {
      return 0;
    }
  }

  async function ocrCanvasSmart(canvas, label, onProgress) {
    const Tesseract = await loadTesseract();
    const notify = function (msg) {
      if (typeof onProgress === 'function') onProgress(msg);
    };
    const splitPx = detectDarkSidebarSplitPx(canvas);

    async function runOne(c, tag) {
      const res = await Tesseract.recognize(c, 'eng', {
        logger: function (m) {
          if (m && m.status === 'recognizing text' && typeof m.progress === 'number') {
            notify(label + (tag ? ' • ' + tag : '') + ': ' + Math.round(m.progress * 100) + '%');
          }
        }
      });
      return String((res && res.data && res.data.text) || '').trim();
    }

    if (splitPx > 0) {
      notify(label + ' — detected dark sidebar, scanning columns cleanly...');
      const leftCanvas = makeSubCanvas(canvas, 0, 0, splitPx, canvas.height, true);
      const rightCanvas = makeSubCanvas(canvas, splitPx, 0, canvas.width - splitPx, canvas.height, false);
      const leftText = await runOne(leftCanvas, 'Sidebar');
      const rightText = await runOne(rightCanvas, 'Main');
      return (leftText + '\n\n' + rightText).trim();
    }

    const cleanCanvas = makeSubCanvas(canvas, 0, 0, canvas.width, canvas.height, false);
    return runOne(cleanCanvas, 'OCR');
  }

  async function extractTextFromImage(file, onProgress) {
    const notify = function (msg) { if (typeof onProgress === 'function') onProgress(msg); };
    notify('Loading image & OCR engine...');
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise(function (resolve, reject) {
        const el = new Image();
        el.onload = function () { resolve(el); };
        el.onerror = function () { reject(new Error('Could not decode image file.')); };
        el.src = url;
      });
      const maxDim = 2000;
      const scale = Math.min(2, maxDim / Math.max(img.width, img.height, 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return await ocrCanvasSmart(canvas, 'Scanning image', onProgress);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function extractTextFromPDF(file, onProgress) {
    if (!global.pdfjsLib) {
      throw new Error('PDF.js library failed to load. Please check your internet connection or paste text manually.');
    }
    global.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await global.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pages = [];
    const maxPages = Math.min(pdf.numPages, 3);

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport ? page.getViewport({ scale: 1 }) : { width: 595 };
      const content = await page.getTextContent();
      const rawItems = content.items || [];

      const normItems = [];
      for (let i = 0; i < rawItems.length; i++) {
        const it = rawItems[i];
        const txt = stripPdfIconNoise(it.str || '');
        if (!txt) continue;
        const x = (it.transform && it.transform[4]) ? it.transform[4] : 0;
        const y = Math.round((it.transform && it.transform[5]) ? it.transform[5] : 0);
        const w = typeof it.width === 'number' && it.width > 0 ? it.width : txt.length * 4.5;
        normItems.push({ x: x, y: y, w: w, text: txt });
      }

      const splitX = detectTwoColumnSplitX(normItems, viewport.width || 595);
      let pageText = '';
      if (splitX > 0) {
        const leftItems = normItems.filter(function (it) { return it.x + it.w * 0.5 < splitX; });
        const rightItems = normItems.filter(function (it) { return it.x + it.w * 0.5 >= splitX; });
        const leftLines = groupItemsIntoLines(leftItems);
        const rightLines = groupItemsIntoLines(rightItems);
        pageText = leftLines.join('\n') + '\n\n' + rightLines.join('\n');
      } else {
        pageText = groupItemsIntoLines(normItems).join('\n');
      }

      // Automatic OCR fallback when PDF page is scanned / image-only (< 40 visible chars)
      if (pageText.replace(/\s+/g, '').length < 40 && typeof document !== 'undefined' && typeof page.render === 'function') {
        if (typeof onProgress === 'function') {
          onProgress('Scanned PDF detected — preparing OCR (page ' + pageNum + '/' + maxPages + ')...');
        }
        const ocrVp = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(ocrVp.width);
        canvas.height = Math.round(ocrVp.height);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: ocrVp }).promise;
        pageText = await ocrCanvasSmart(canvas, 'OCR page ' + pageNum + '/' + maxPages, onProgress);
      }

      // Extract embedded PDF hyperlink annotations on page 1 (catches mailto:/LinkedIn/GitHub even behind icons or broken CMap fonts!)
      if (pageNum === 1 && typeof page.getAnnotations === 'function') {
        try {
          const annots = await page.getAnnotations();
          const extraLinks = [];
          (annots || []).forEach(function (a) {
            const url = String((a && (a.url || a.unsafeUrl)) || '').trim();
            if (!url) return;
            if (/^mailto:/i.test(url)) {
              const mail = url.replace(/^mailto:/i, '').split('?')[0].trim();
              if (mail && pageText.toLowerCase().indexOf(mail.toLowerCase()) === -1) {
                extraLinks.push(mail);
              }
            } else if (/linkedin\.com\/in\/|github\.com\//i.test(url)) {
              const cleanUrl = url.replace(/^https?:\/\/(?:www\.)?/i, '').replace(/\/+$/, '');
              if (cleanUrl && pageText.toLowerCase().indexOf(cleanUrl.toLowerCase()) === -1) {
                extraLinks.push(cleanUrl);
              }
            }
          });
          if (extraLinks.length) {
            pageText = extraLinks.join('\n') + '\n' + pageText;
          }
        } catch (e) {}
      }

      if (pageText.trim()) pages.push(pageText);
    }
    return pages.join('\n\n---PAGE_BREAK---\n\n');
  }

  async function extractTextFromDOCX(file) {
    if (!global.mammoth) {
      throw new Error('Mammoth.js library failed to load. Please check your internet connection or paste text manually.');
    }
    const arrayBuffer = await file.arrayBuffer();
    const result = await global.mammoth.extractRawText({ arrayBuffer: arrayBuffer });
    return result.value || '';
  }

  function extractTextFromTXT(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function (e) { resolve(String(e.target.result || '')); };
      reader.onerror = function () { reject(new Error('Could not read text file.')); };
      reader.readAsText(file);
    });
  }

  async function extractTextFromFile(file, onProgress) {
    const name = String(file.name || '').toLowerCase();
    if (name.endsWith('.pdf') || file.type === 'application/pdf') {
      return extractTextFromPDF(file, onProgress);
    }
    if (name.endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      return extractTextFromDOCX(file);
    }
    if (name.endsWith('.txt') || file.type === 'text/plain') {
      return extractTextFromTXT(file);
    }
    if (/\.(png|jpe?g|webp)$/i.test(name) || /^image\/(png|jpeg|webp)$/i.test(file.type || '')) {
      return extractTextFromImage(file, onProgress);
    }
    throw new Error('Unsupported file format. Please upload .PDF, .DOCX, .TXT, or a JPG/PNG resume image.');
  }

  // ---------- Strict ATS Header Detection ----------

  function detectSectionHeader(rawLine) {
    if (!rawLine) return null;
    const trimmed = stripPdfIconNoise(rawLine);
    if (!trimmed) return null;

    // Reject bullet lines immediately
    if (/^[•●▪▸►\-*–—]\s*/.test(trimmed)) return null;
    // Reject long lines (likely sentences)
    if (trimmed.length > 52) return null;
    // Reject lines ending in period (e.g. wrapped "languages." at end of bullet!)
    if (/\.\s*$/.test(trimmed)) return null;
    // Reject lines ending with comma/semicolon
    if (/[,;]\s*$/.test(trimmed)) return null;
    // Reject lines that start with a lowercase letter (prevents wrapped words from triggering headers!)
    if (/^[a-z]/.test(trimmed)) return null;
    // Reject lines containing digits/dates
    if (/\d/.test(trimmed)) return null;
    // Reject lines containing inline content after a colon (e.g. "Languages: English, Hindi")
    if (/^[A-Za-z &/]+:\s*\S+/.test(trimmed)) return null;

    // Strip optional trailing colon & decorative symbols
    const cleaned = trimmed
      .replace(/[:|]+$/, '')
      .replace(/^[\s_=—–\-~#]+|[\s_=—–\-~#]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned || cleaned.length < 3) return null;
    if (/^[a-z]/.test(cleaned)) return null;

    // Must be ALL CAPS or Title Case (every major word starts uppercase)
    const isAllCaps = cleaned === cleaned.toUpperCase() && /[A-Z]/.test(cleaned);
    const words = cleaned.split(/\s+/);
    const minorWords = new Set(['of', 'and', 'in', 'to', 'for', 'the', 'me', '&']);
    const isTitleCase = words.every(function (w) {
      if (minorWords.has(w.toLowerCase())) return true;
      return /^[A-Z]/.test(w);
    });
    if (!isAllCaps && !isTitleCase) return null;

    for (let i = 0; i < HEADER_MAP.length; i++) {
      if (HEADER_MAP[i].re.test(cleaned)) {
        return { key: HEADER_MAP[i].key, label: cleaned, isCustom: false };
      }
    }
    if (CUSTOM_HEADER_RE.test(cleaned)) {
      const titleLabel = cleaned === cleaned.toUpperCase()
        ? cleaned.toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); })
        : cleaned;
      return { key: 'custom:' + titleLabel.toLowerCase(), label: titleLabel, isCustom: true };
    }
    return null;
  }

  // ---------- Spoken Language Validation ----------

  function normalizeProficiency(rawNote) {
    if (!rawNote) return 'Professional';
    const s = String(rawNote).toLowerCase();
    if (/native|mother\s*tongue|bilingual|first\s+language/.test(s)) return 'Native';
    if (/fluent|c2|c1|advanced|proficient|voice|full/.test(s)) return 'Fluent';
    if (/professional|working|upper|b2/.test(s)) return 'Professional';
    if (/intermediate|conversational|moderate|b1/.test(s)) return 'Intermediate';
    if (/basic|elementary|beginner|a1|a2|read\s+only/.test(s)) return 'Basic';
    return 'Professional';
  }

  function parseLanguagesFromText(text) {
    const u = global.RC.utils;
    const result = [];
    const seen = new Set();
    if (!text) return result;

    // Split on newlines first, then parenthesis-aware commas/semicolons/pipes
    const rawLines = String(text).split(/\r?\n/);
    const tokens = [];
    rawLines.forEach(function (line) {
      const cleaned = line
        .replace(/^[•●▪▸►\-*–—]\s*/, '')
        .replace(/^(?:spoken\s+)?languages?(?:\s+known)?\s*[:\-–]\s*/i, '')
        .trim();
      if (!cleaned) return;
      // Split by | first if used as separator outside parens
      const pipeParts = cleaned.split(/\s*\|\s*/);
      pipeParts.forEach(function (pp) {
        u.splitRespectingParens(pp, ',').forEach(function (tok) {
          if (tok.trim()) tokens.push(tok.trim());
        });
      });
    });

    tokens.forEach(function (tok) {
      // Extract parenthetical note if present e.g. "English (Fluent - Voice, Chat & Email)"
      const parenMatch = tok.match(/^([^(–\-:]+?)\s*(?:\(([^)]+)\)|[-–:]\s*(.+))?$/);
      if (!parenMatch) return;
      const candidateName = (parenMatch[1] || '').trim().replace(/[.;,]+$/, '');
      const rawLevel = (parenMatch[2] || parenMatch[3] || '').trim();
      if (!candidateName) return;

      const lower = candidateName.toLowerCase();
      // Reject non-language noise in candidate name
      if (NON_LANGUAGE_TERMS.test(lower)) return;
      // Candidate must be 1–2 words and match our spoken language whitelist
      const nameWords = lower.split(/\s+/);
      if (nameWords.length > 2) return;
      const matched = nameWords.find(function (w) { return SPOKEN_LANGUAGES.has(w); });
      if (!matched) return;

      const canonical = matched.charAt(0).toUpperCase() + matched.slice(1);
      if (seen.has(canonical.toLowerCase())) return;
      seen.add(canonical.toLowerCase());

      // Check rawLevel carefully: allow "(Fluent - Voice, Chat & Email)" because candidate name is valid spoken language
      result.push({
        id: u.uid('lang'),
        name: canonical,
        level: normalizeProficiency(rawLevel)
      });
    });

    return result;
  }

  // ---------- Certifications Parsing (Parenthesis-Aware) ----------

  function parseCertificationsFromInline(text) {
    const u = global.RC.utils;
    const items = u.splitRespectingParens(text, ',');
    return items.map(function (raw) {
      const s = raw.trim().replace(/^[•●▪▸►\-*]\s*/, '').replace(/[.;]+$/, '');
      if (!s || s.length < 3) return null;
      let name = s;
      let issuer = '';
      let year = '';
      let note = '';

      // Pattern: Cert Name (Issuer, 2026) or Cert Name (Issuer - 2025)
      const pMatch = s.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      if (pMatch) {
        name = pMatch[1].trim();
        const inside = pMatch[2].trim();
        const yrMatch = inside.match(SINGLE_YEAR_RE);
        if (yrMatch) {
          year = yrMatch[1];
          issuer = inside.replace(yrMatch[1], '').replace(/[,–—\-|]+/g, ' ').replace(/\s+/g, ' ').trim();
        } else {
          issuer = inside;
        }
      } else {
        const yrMatch = s.match(SINGLE_YEAR_RE);
        if (yrMatch) year = yrMatch[1];
        const parts = s.split(/\s+[–—\-|]\s+/);
        if (parts.length >= 2) {
          name = parts[0].trim();
          issuer = parts.slice(1).join(' - ').replace(year, '').replace(/[,–—\-|\s]+$/, '').trim();
        }
      }

      // Clean leftover trailing dashes/commas
      name = name.replace(/[,–—\-|]+$/, '').trim();
      issuer = issuer.replace(/^[,–—\-|]+|[,–—\-|]+$/g, '').trim();

      if (!name || name.length < 2) return null;
      return {
        id: u.uid('cert'),
        name: name,
        issuer: issuer,
        year: year,
        credential: '',
        note: note
      };
    }).filter(Boolean);
  }

  function parseCertificationsBlock(lines) {
    const out = [];
    const joined = lines.join('\n');
    const rawNonEmpty = lines.filter(function (l) { return String(l || '').trim().length > 0; });

    if (rawNonEmpty.length === 1 && rawNonEmpty[0].indexOf(',') !== -1) {
      return parseCertificationsFromInline(rawNonEmpty[0].replace(/^[•●▪▸►\-*]\s*/, '').replace(/^certifications?\s*[:\-–]\s*/i, '').trim());
    }
    rawNonEmpty.forEach(function (rawLine) {
      const isIndentedNote = /^\s{2,}/.test(rawLine) && rawLine.indexOf('|') === -1 && !/^[•●▪▸►\-*]\s+/.test(rawLine.trim());
      const line = rawLine.replace(/^[•●▪▸►\-*]\s*/, '').replace(/^certifications?\s*[:\-–]\s*/i, '').trim();
      if (!line) return;
      if (isIndentedNote && out.length > 0) {
        const prev = out[out.length - 1];
        prev.note = prev.note ? (prev.note + ' ' + line) : line;
        return;
      }
      parseCertificationsFromInline(line).forEach(function (c) { out.push(c); });
    });
    if (!out.length && joined.trim()) {
      return parseCertificationsFromInline(joined);
    }
    return out;
  }

  // ---------- Skills Flattening + Categorized Extraction ----------

  function parseSkillsWithGroups(lines) {
    const u = global.RC.utils;
    const flat = [];
    const seenFlat = new Set();
    const groups = [];
    const groupMap = {};

    lines.forEach(function (rawLine) {
      const cleanedLine = rawLine.replace(/^[•●▪▸►\-*]\s*/, '').trim();
      if (!cleanedLine) return;

      // Support categorized lines like "Frontend: React, JS | Backend: Node, Python"
      const segments = cleanedLine.split(/\s*\|\s*/);
      segments.forEach(function (seg) {
        const catMatch = seg.match(/^([A-Za-z][A-Za-z\s&/+()-]{1,28}):\s*(.+)$/);
        const catName = catMatch ? catMatch[1].trim() : '';
        const valuePart = catMatch ? catMatch[2].trim() : seg.trim();
        if (!valuePart) return;

        const pieces = u.splitRespectingParens(valuePart, ',');
        const cleanedItems = [];
        pieces.forEach(function (piece) {
          const sk = piece.trim().replace(/^[•\-*]\s*/, '').replace(/\.$/, '').trim();
          if (!sk || sk.length < 2 || sk.length > 48) return;
          cleanedItems.push(sk);
          const fKey = sk.toLowerCase();
          if (!seenFlat.has(fKey)) {
            seenFlat.add(fKey);
            flat.push(sk);
          }
        });

        if (catName && cleanedItems.length) {
          const gKey = catName.toLowerCase();
          if (!groupMap[gKey]) {
            groupMap[gKey] = { id: u.uid('sg'), category: catName, items: [] };
            groups.push(groupMap[gKey]);
          }
          const existing = new Set(groupMap[gKey].items.map(function (x) { return x.toLowerCase(); }));
          cleanedItems.forEach(function (sk) {
            if (!existing.has(sk.toLowerCase())) {
              groupMap[gKey].items.push(sk);
              existing.add(sk.toLowerCase());
            }
          });
        }
      });
    });

    return {
      skills: flat.slice(0, 48),
      skillGroups: groups,
      skillMode: groups.length > 0 ? 'grouped' : 'flat'
    };
  }

  function parseSkillsBlock(lines) {
    return parseSkillsWithGroups(lines).skills;
  }

  // ---------- Contact / Header Parsing ----------

  function parsePersonal(headerLines, fullText) {
    const p = {
      fullName: '',
      jobTitle: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      github: '',
      portfolio: ''
    };

    const searchScope = headerLines.join('\n') + '\n' + fullText.slice(0, 600);
    // Normalize unicode dashes & accidental spaces around slashes inside URLs
    const normScope = searchScope
      .replace(/[\u2010-\u2015\u2212]/g, '-')
      .replace(/(linkedin\.com)\s*\/\s*(in)\s*\/\s*/gi, '$1/$2/')
      .replace(/(github\.com)\s*\/\s*/gi, '$1/');

    const emailRe = /([a-zA-Z0-9._%+-]+)\s*@\s*([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
    const emailMatch = normScope.match(emailRe) || String(fullText || '').match(emailRe);
    if (emailMatch) p.email = emailMatch[1] + '@' + emailMatch[2];

    const phoneMatch = normScope.match(/(?:\+?\d{1,3}[\s\-.]?)?(?:\(?\d{3,5}\)?[\s\-.]?)?\d{3,5}[\s\-.]?\d{4,5}/);
    if (phoneMatch && phoneMatch[0].replace(/\D/g, '').length >= 10 && phoneMatch[0].replace(/\D/g, '').length <= 13) {
      p.phone = phoneMatch[0].trim();
    }

    const liRe = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9\-_%]+/i;
    const liMatch = normScope.match(liRe) || String(fullText || '').replace(/[\u2010-\u2015\u2212]/g, '-').match(liRe);
    if (liMatch) p.linkedin = liMatch[0];

    const ghRe = /(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9\-_]+/i;
    const ghMatch = normScope.match(ghRe) || String(fullText || '').replace(/[\u2010-\u2015\u2212]/g, '-').match(ghRe);
    if (ghMatch) p.github = ghMatch[0];

    // Strict Portfolio/Website extraction — NEVER match degree abbreviations like B.Tech, M.Tech, B.Com, M.Com, Node.js, etc.
    const DEGREE_OR_TECH_FALSE_POS = /^(?:b|m|be|me|ba|ma|bca|mca|bsc|msc|btech|mtech|bcom|mcom|bpharm|mpharm|phd|node|react|next|vue|nuxt|express|angular|socket|asp|vb|d|e|i|vs|dr|mr|ms|prof|st|jr|sr)\.(?:tech|com|in|io|me|app|dev|js|net|org|xyz|ai)$/i;
    const portRe = /\b((?:https?:\/\/|www\.)[a-zA-Z0-9\-]+(?:\.[a-zA-Z0-9\-]+)+|(?:[a-zA-Z0-9\-]{3,})\.(?:dev|io|me|app|design|xyz|tech|portfolio|com|in))(?:\/[^\s|,)]*)?\b/g;
    const portCandidates = normScope.match(portRe) || [];
    for (let i = 0; i < portCandidates.length; i++) {
      const m = portCandidates[i].trim().replace(/[.,;:]+$/, '');
      const hasProto = /^(?:https?:\/\/|www\.)/i.test(m);
      const hostOnly = m.replace(/^https?:\/\/(?:www\.)?/i, '').split('/')[0];
      if (!hasProto) {
        // Bare domain must have lowercase TLD (rejects "B.Tech", "M.Com", "Node.JS"!)
        const tld = hostOnly.split('.').pop() || '';
        if (tld !== tld.toLowerCase()) continue;
        // Require at least 3 chars before TLD for bare domains
        const label = hostOnly.split('.')[0] || '';
        if (label.length < 3) continue;
      }
      if (DEGREE_OR_TECH_FALSE_POS.test(hostOnly)) continue;
      if (/linkedin\.com|github\.com|gmail\.com|yahoo\.com|outlook\.com|hotmail\.com|icloud\.com|email|protonmail\.com|rediffmail\.com/i.test(m)) continue;
      if (p.email && p.email.toLowerCase().indexOf(hostOnly.toLowerCase()) !== -1) continue;
      p.portfolio = m;
      break;
    }

    // Extract Name (first clean short line without contact tokens)
    const cleanHeaderLines = headerLines.map(function (l) { return l.trim(); }).filter(Boolean);
    for (let i = 0; i < Math.min(cleanHeaderLines.length, 4); i++) {
      const line = cleanHeaderLines[i];
      if (line.indexOf('@') !== -1 || /linkedin|github|\+?\d{7,}/i.test(line)) continue;
      if (line.split(/\s+/).length >= 2 && line.split(/\s+/).length <= 4 && /^[A-Za-z.\s'-]+$/.test(line) && line.length <= 42) {
        p.fullName = line.replace(/\b[A-Z]{2,}\b/g, function (w) {
          return w.charAt(0) + w.slice(1).toLowerCase();
        });
        // Check next line (and wrapped continuation like "ELECTRICIAN &" / "TECHNICIAN") for job title
        if (i + 1 < cleanHeaderLines.length) {
          const next = cleanHeaderLines[i + 1];
          if (next && next.indexOf('@') === -1 && !/linkedin|github|\d{5,}/i.test(next) && next.length <= 68 && !/[,|].*,/.test(next)) {
            let titleText = next.replace(/^title\s*:\s*/i, '').trim();
            if (i + 2 < cleanHeaderLines.length && /(&|and|of|\/|-)\s*$/i.test(titleText)) {
              const cont = cleanHeaderLines[i + 2];
              if (cont && cont.indexOf('@') === -1 && !/\d{5,}/.test(cont) && cont.length <= 36) {
                titleText += ' ' + cont.trim();
              }
            }
            p.jobTitle = titleText;
          }
        }
        break;
      }
    }

    // Location heuristic (supports "City, State", "City, Country", and "City, State, Country" even on the same line as email/phone!)
    const locCandidates = cleanHeaderLines.concat(String(fullText || '').split('\n').slice(0, 6).map(function (l) { return l.trim(); }).filter(Boolean));
    for (let i = 0; i < locCandidates.length; i++) {
      // Strip known contact tokens (email, phone, URLs) so space-separated headers keep "Sheikhpura, Bihar, India" cleanly!
      const cleanedLine = locCandidates[i]
        .replace(/[a-zA-Z0-9._%+-]+\s*@\s*[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, ' | ')
        .replace(/(?:https?:\/\/)?(?:www\.)?(?:linkedin|github)\.com\/[^\s|•·]+/gi, ' | ')
        .replace(/(?:\+?\d{1,3}[\s\-.]?)?(?:\(?\d{3,5}\)?[\s\-.]?)?\d{3,5}[\s\-.]?\d{4,5}/g, ' | ');
      const parts = cleanedLine.split(/[|•·]/).map(function (s) { return s.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
      for (let j = 0; j < parts.length; j++) {
        const seg = parts[j];
        if (!seg || /http|\.com|\.dev|\.io|\.tech|\.in\b/i.test(seg) || /\d/.test(seg)) continue;
        // Reject skill lists or sentences (max 3 comma-separated parts, each short)
        const commaParts = seg.split(',').map(function (x) { return x.trim(); });
        if (commaParts.length < 2 || commaParts.length > 3) continue;
        const looksLikePlace = commaParts.every(function (cp) {
          return /^[A-Za-z][A-Za-z.\s'-]{1,28}$/.test(cp) && cp.split(/\s+/).length <= 3;
        });
        if (!looksLikePlace || seg.length > 60) continue;
        if (/\b(react|node|java|python|html|css|sql|git|docker|aws|excel|tally|seo|b\.?tech|m\.?tech|skills?)\b/i.test(seg)) continue;
        p.location = commaParts.join(', ');
        break;
      }
      if (p.location) break;
    }

    return p;
  }

  // ---------- Experience Parsing ----------

  function parseExperienceBlock(lines) {
    const u = global.RC.utils;
    const entries = [];
    let current = null;

    function pushCurrent() {
      if (current && (current.title || current.company || current.bullets.length)) {
        // Smart swap when Company line appears before Job Title line (common in 3-line Gulf/international resumes)
        const roleWordRe = /\b(electrician|technician|engineer|developer|manager|analyst|accountant|designer|nurse|teacher|officer|executive|specialist|coordinator|supervisor|assistant|intern|consultant|architect|administrator|operator|mechanic|fitter|welder|driver|sales|clerk)\b/i;
        if (current.title && current.company && !roleWordRe.test(current.title) && roleWordRe.test(current.company)) {
          const tmp = current.title;
          current.title = current.company;
          current.company = tmp;
        }
        entries.push(current);
      }
      current = null;
    }

    lines.forEach(function (raw) {
      const line = raw.trim();
      if (!line) return;
      const isBullet = /^[•●▪▸►\-*–—]\s+/.test(line);
      const dateMatch = !isBullet ? line.match(DATE_RANGE_RE) : null;

      if (dateMatch && line.length < 110) {
        const dateText = dateMatch[1].trim();
        const dateParts = dateText.split(/\s*(?:[-–—]|\bto\b)\s*/i);
        const startDate = (dateParts[0] || '').trim();
        const endDate = (dateParts[1] || '').trim();
        const remainder = line.replace(dateMatch[0], '').replace(/^[|•,–—\-\s]+|[|•,–—\-\s]+$/g, '').trim();

        // If current exists and has no date yet and remainder is empty, attach date to current
        if (current && !current.startDate && !remainder) {
          current.startDate = startDate;
          current.endDate = endDate;
          return;
        }
        // Start a new entry or enrich an empty title
        if (current && current.bullets.length > 0) {
          pushCurrent();
        }
        if (!current) {
          current = { id: u.uid('exp'), title: '', company: '', location: '', startDate: startDate, endDate: endDate, bullets: [] };
        } else {
          current.startDate = startDate;
          current.endDate = endDate;
        }

        if (remainder) {
          // If title AND company are already filled (3-line format: Company / Role / Date | City, Country),
          // treat the entire remainder cleanly as the location!
          if (current.title && current.company && !current.location) {
            current.location = remainder;
          } else {
            const split = remainder.split(/\s*(?:\||–|—|\bat\b|,)\s*/i).map(function (s) { return s.trim(); }).filter(Boolean);
            if (!current.title) current.title = split[0] || '';
            if (!current.company && split[1]) current.company = split[1];
            if (!current.location && split[2]) current.location = split[2];
          }
        }
        return;
      }

      if (isBullet) {
        const bulletText = line.replace(/^[•●▪▸►\-*–—]\s+/, '').trim();
        if (!current) {
          current = { id: u.uid('exp'), title: '', company: '', location: '', startDate: '', endDate: '', bullets: [] };
        }
        if (bulletText) current.bullets.push(bulletText);
        return;
      }

      // Non-bullet line: either heading line for next role or company/wrapped bullet
      if (!current) {
        const split = line.split(/\s*(?:\||–|—)\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
        current = {
          id: u.uid('exp'),
          title: split[0] || line,
          company: split[1] || '',
          location: split[2] || '',
          startDate: '',
          endDate: '',
          bullets: []
        };
      } else if (!current.company && line.length <= 70 && !/\.$/.test(line)) {
        const split = line.split(/\s*(?:\||–|—|,)\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
        current.company = split[0] || line;
        if (split[1] && !current.location) current.location = split[1];
      } else if (current.title && current.company && !current.location && current.bullets.length === 0 && line.length <= 50 && !/\.$/.test(line) && line.indexOf('|') === -1) {
        current.location = line;
      } else if (current.bullets.length > 0 && line.indexOf('|') !== -1 && line.length <= 100 && !/\.$/.test(line)) {
        // Explicit "Role | Company | Date" heading after bullets -> start a new experience entry
        pushCurrent();
        const split = line.split(/\s*(?:\||–|—)\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
        current = {
          id: u.uid('exp'),
          title: split[0] || line,
          company: split[1] || '',
          location: split[2] || '',
          startDate: '',
          endDate: '',
          bullets: []
        };
      } else if (current.bullets.length > 0 && (/^[a-z]/.test(line) || line.length < 100)) {
        // Append wrapped continuation line to previous bullet
        current.bullets[current.bullets.length - 1] += ' ' + line;
      } else if (line.length <= 80 && !/\.$/.test(line)) {
        pushCurrent();
        const split = line.split(/\s*(?:\||–|—)\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
        current = {
          id: u.uid('exp'),
          title: split[0] || line,
          company: split[1] || '',
          location: split[2] || '',
          startDate: '',
          endDate: '',
          bullets: []
        };
      } else {
        current.bullets.push(line);
      }
    });

    pushCurrent();
    return entries;
  }

  // ---------- Education Parsing ----------

  function parseEducationBlock(lines) {
    const u = global.RC.utils;
    const entries = [];
    let current = null;
    const degreeRe = /\b(b\.?\s?tech|b\.?\s?e\.?|b\.?\s?sc|b\.?\s?com|b\.?\s?a\.?|bba|bca|m\.?\s?tech|m\.?\s?e\.?|m\.?\s?sc|m\.?\s?com|m\.?\s?a\.?|mba|mca|ph\.?\s?d|bachelor|master|diploma|polytechnic|vocational|iti|i\.?\s?t\.?\s?i\.?|matric(?:ulation)?|high\s+school|secondary\s+school|chartered accountant|hsc|ssc|class\s+xii|class\s+x|12th|10th|higher\s+secondary|o[- ]?level|a[- ]?level|nvq)\b/i;

    function pushCurrent() {
      if (current && (current.degree || current.institution)) entries.push(current);
      current = null;
    }

    lines.forEach(function (raw) {
      const line = raw.replace(/^[•●▪▸►\-*]\s*/, '').trim();
      if (!line) return;
      const dateMatch = line.match(DATE_RANGE_RE) || line.match(/\b(19\d{2}|20\d{2})\b/);
      const gradeMatch = line.match(/(?:cgpa|gpa|percentage|score|grade)[:\s]*[\d.]+\s*(?:\/\s*\d+|%)?|\b\d{1,2}\.\d{1,2}\s*\/\s*(?:4|10)\b|\b\d{2}(?:\.\d+)?%/i);

      if (degreeRe.test(line)) {
        if (current && (current.institution || current.dateRange)) pushCurrent();
        const cleaned = line
          .replace(DATE_RANGE_RE, '')
          .replace(/[|•–—]+$/g, '')
          .trim();
        const parts = cleaned.split(/\s*(?:\||–|—)\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
        current = {
          id: u.uid('edu'),
          degree: parts[0] || cleaned,
          institution: parts[1] || '',
          location: '',
          dateRange: dateMatch ? dateMatch[0].trim() : '',
          grade: gradeMatch ? gradeMatch[0].trim() : ''
        };
        return;
      }

      if (!current) {
        current = {
          id: u.uid('edu'),
          degree: line,
          institution: '',
          location: '',
          dateRange: dateMatch ? dateMatch[0].trim() : '',
          grade: gradeMatch ? gradeMatch[0].trim() : ''
        };
      } else {
        if (gradeMatch && !current.grade) current.grade = gradeMatch[0].trim();
        if (dateMatch && !current.dateRange) current.dateRange = dateMatch[0].trim();
        const left = line
          .replace(DATE_RANGE_RE, '')
          .replace(gradeMatch ? gradeMatch[0] : '', '')
          .replace(/^[,|•–—\-\s]+|[,|•–—\-\s]+$/g, '')
          .trim();
        if (left && !current.institution) {
          current.institution = left;
        }
      }
    });

    pushCurrent();
    return entries;
  }

  // ---------- Projects Parsing ----------

  function parseProjectsBlock(lines) {
    const u = global.RC.utils;
    const entries = [];
    let current = null;

    function pushCurrent() {
      if (current && (current.title || current.description)) entries.push(current);
      current = null;
    }

    lines.forEach(function (raw) {
      const line = raw.trim();
      if (!line) return;
      const isBullet = /^[•●▪▸►\-*]\s+/.test(line);
      const urlMatch = line.match(/(?:https?:\/\/)?(?:github\.com|[a-zA-Z0-9-]+\.[a-zA-Z]{2,})\/[^\s]+/i);

      if (isBullet) {
        const text = line.replace(/^[•●▪▸►\-*]\s+/, '').trim();
        if (!current) {
          current = { id: u.uid('prj'), title: '', tech: '', date: '', link: '', description: '' };
        }
        current.description = (current.description ? current.description + ' ' : '') + text;
        if (urlMatch && !current.link) current.link = urlMatch[0];
        return;
      }

      const dateMatch = line.match(DATE_RANGE_RE) || line.match(SINGLE_YEAR_RE);
      // Treat short capitalized non-sentence line as new project header
      const looksLikeHeading = line.length <= 92 && !/\.$/.test(line) && !/^[a-z]/.test(line);
      if (looksLikeHeading && (!current || current.description)) {
        pushCurrent();
        let titlePart = line.replace(dateMatch ? dateMatch[0] : '', '').trim();
        let tech = '';
        const pipeSplit = titlePart.split(/\s*(?:\||–|—)\s*/);
        if (pipeSplit.length >= 2) {
          titlePart = pipeSplit[0].trim();
          tech = pipeSplit.slice(1).join(', ').replace(/^[,\s|]+|[,\s|]+$/g, '').trim();
        }
        current = {
          id: u.uid('prj'),
          title: titlePart.replace(/[|:,–—\-]+$/, '').trim(),
          tech: tech,
          date: dateMatch ? dateMatch[0].trim() : '',
          link: urlMatch ? urlMatch[0] : '',
          description: ''
        };
      } else {
        if (!current) current = { id: u.uid('prj'), title: '', tech: '', date: '', link: '', description: '' };
        current.description = (current.description ? current.description + ' ' : '') + line;
        if (urlMatch && !current.link) current.link = urlMatch[0];
      }
    });

    pushCurrent();
    return entries;
  }

  // ---------- Additional Information Inline Field Router ----------

  function parseAdditionalBlock(lines, target) {
    const u = global.RC.utils;
    const leftoverItems = [];

    lines.forEach(function (raw) {
      const cleaned = raw.replace(/^[•●▪▸►\-*]\s*/, '').trim();
      if (!cleaned) return;

      // Check inline "Languages: English (Fluent - Voice, Chat & Email), Hindi (Native)"
      const langInline = cleaned.match(/^(?:spoken\s+)?languages?(?:\s+known)?\s*[:\-–]\s*(.+)$/i);
      if (langInline) {
        const parsedLangs = parseLanguagesFromText(langInline[1]);
        const existing = new Set(target.languages.map(function (l) { return l.name.toLowerCase(); }));
        parsedLangs.forEach(function (l) {
          if (!existing.has(l.name.toLowerCase())) {
            target.languages.push(l);
            existing.add(l.name.toLowerCase());
          }
        });
        return;
      }

      // Check inline "Certifications: Cert Name (Issuer, 2026), Another Cert (Org, 2025)"
      const certInline = cleaned.match(/^certifications?(?:\s*&\s*licenses?)?\s*[:\-–]\s*(.+)$/i);
      if (certInline) {
        const parsedCerts = parseCertificationsFromInline(certInline[1]);
        const existingC = new Set(target.certifications.map(function (c) { return c.name.toLowerCase(); }));
        parsedCerts.forEach(function (c) {
          if (!existingC.has(c.name.toLowerCase())) {
            target.certifications.push(c);
            existingC.add(c.name.toLowerCase());
          }
        });
        return;
      }

      // Check inline "Skills: ..."
      const skillInline = cleaned.match(/^(?:technical\s+)?skills?\s*[:\-–]\s*(.+)$/i);
      if (skillInline) {
        const parsedSkills = parseSkillsBlock([skillInline[1]]);
        const existingS = new Set(target.skills.map(function (s) { return s.toLowerCase(); }));
        parsedSkills.forEach(function (s) {
          if (!existingS.has(s.toLowerCase())) {
            target.skills.push(s);
            existingS.add(s.toLowerCase());
          }
        });
        return;
      }

      leftoverItems.push(cleaned);
    });

    if (leftoverItems.length) {
      target.customSections.push({
        id: u.uid('cs'),
        title: 'Additional Information',
        visible: true,
        items: leftoverItems
      });
    }
  }

  // ---------- Main Parse Orchestrator ----------

  function isPageNoiseLine(line) {
    const t = String(line || '').trim();
    if (!t) return false;
    if (t === '---PAGE_BREAK---') return true;
    if (/^(?:page\s*)?\d+\s*(?:of|\/)\s*\d+$/i.test(t)) return true;
    if (/^\d+\s*\|\s*page$/i.test(t)) return true;
    if (/^[-–—]\s*\d{1,2}\s*[-–—]$/.test(t)) return true;
    if (/^[-–—=_~*•·]{3,}$/.test(t)) return true;
    if (/^(?:continued\s+on\s+next\s+page|curriculum\s+vitae|resume)$/i.test(t)) return true;
    return false;
  }

  function parseResumeText(rawText, currentDepartment) {
    const text = String(rawText || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\f/g, '\n\n---PAGE_BREAK---\n\n')
      .replace(/\u00a0/g, ' ')
      // Rejoin wrapped email addresses (e.g., narrow PDF sidebar: "name2003\n@gmail.com" or "name2003@\ngmail.com")
      .replace(/([a-zA-Z0-9._%+-]+)[ \t]*\n[ \t]*(@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '$1$2')
      .replace(/([a-zA-Z0-9._%+-]+@)[ \t]*\n[ \t]*([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '$1$2');
    const lines = text.split('\n');

    const headerLines = [];
    const buckets = {
      summary: [],
      skills: [],
      experience: [],
      education: [],
      projects: [],
      certifications: [],
      languages: [],
      additional: []
    };
    const customBuckets = {}; // key -> { title, lines }
    const detectedOrder = [];
    let pageBreakCount = 0;

    let activeKey = null;
    let firstPagePassed = false;
    let candidateNameHint = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      if (trimmed === '---PAGE_BREAK---') {
        pageBreakCount++;
        firstPagePassed = true;
        continue;
      }
      if (isPageNoiseLine(trimmed)) continue;

      // Skip repeated candidate name running header on pages 2-3
      if (firstPagePassed && candidateNameHint && trimmed.toLowerCase() === candidateNameHint.toLowerCase()) {
        continue;
      }

      const hdr = detectSectionHeader(line);
      if (hdr) {
        activeKey = hdr.key;
        if (hdr.isCustom) {
          if (!customBuckets[hdr.key]) {
            customBuckets[hdr.key] = { title: hdr.label, lines: [] };
          }
        }
        if (hdr.key !== 'additional' && detectedOrder.indexOf(hdr.key) === -1) {
          detectedOrder.push(hdr.key);
        }
        continue;
      }
      if (!activeKey) {
        if (trimmed) {
          headerLines.push(line);
          if (!candidateNameHint && trimmed.length <= 42 && /^[A-Za-z.\s'-]+$/.test(trimmed) && trimmed.split(/\s+/).length >= 2) {
            candidateNameHint = trimmed;
          }
        }
      } else if (customBuckets[activeKey]) {
        customBuckets[activeKey].lines.push(line);
      } else if (buckets[activeKey]) {
        buckets[activeKey].push(line);
      }
    }

    const u = global.RC.utils;
    const parsed = global.RC.departments.emptyResume(currentDepartment || 'it');
    const personal = parsePersonal(headerLines, text);
    Object.assign(parsed.personal, personal);

    if (buckets.summary.length) {
      parsed.summary = buckets.summary.map(function (l) { return l.trim(); }).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    }
    if (buckets.skills.length) {
      const skRes = parseSkillsWithGroups(buckets.skills);
      parsed.skills = skRes.skills;
      parsed.skillGroups = skRes.skillGroups;
      parsed.skillMode = skRes.skillMode;
    }
    if (buckets.experience.length) {
      parsed.experience = parseExperienceBlock(buckets.experience);
    }
    if (buckets.education.length) {
      parsed.education = parseEducationBlock(buckets.education);
    }
    if (buckets.projects.length) {
      parsed.projects = parseProjectsBlock(buckets.projects);
    }
    if (buckets.certifications.length) {
      parsed.certifications = parseCertificationsBlock(buckets.certifications);
    }
    if (buckets.languages.length) {
      parsed.languages = parseLanguagesFromText(buckets.languages.join('\n'));
    }

    // Build custom sections in detected order
    const customIdMap = {};
    Object.keys(customBuckets).forEach(function (ckey) {
      const cb = customBuckets[ckey];
      const items = [];
      cb.lines.forEach(function (raw) {
        const cleaned = raw.replace(/^[•●▪▸►\-*]\s*/, '').trim();
        if (!cleaned) return;
        // Merge wrapped lowercase continuation line with previous item
        if (items.length > 0 && /^[a-z]/.test(cleaned) && !/^[•●▪▸►\-*]\s+/.test(raw.trim())) {
          items[items.length - 1] += ' ' + cleaned;
        } else {
          items.push(cleaned);
        }
      });
      if (items.length) {
        const id = u.uid('cs');
        customIdMap[ckey] = id;
        parsed.customSections.push({
          id: id,
          title: cb.title,
          visible: true,
          items: items
        });
      }
    });

    if (buckets.additional.length) {
      parseAdditionalBlock(buckets.additional, parsed);
    }

    // Preserve exact ATS sectionOrder detected from the uploaded resume
    const standardDefaults = ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'languages'];
    const finalOrder = [];
    detectedOrder.forEach(function (k) {
      if (customIdMap[k]) {
        finalOrder.push(customIdMap[k]);
      } else if (standardDefaults.indexOf(k) !== -1 && finalOrder.indexOf(k) === -1) {
        finalOrder.push(k);
      }
    });
    standardDefaults.forEach(function (k) {
      if (finalOrder.indexOf(k) === -1) finalOrder.push(k);
    });
    parsed.customSections.forEach(function (cs) {
      if (finalOrder.indexOf(cs.id) === -1) finalOrder.push(cs.id);
    });
    parsed.sectionOrder = finalOrder;

    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const detectedPages = Math.max(pageBreakCount + 1, wordCount > 900 ? 3 : (wordCount > 480 ? 2 : 1));
    const report = computeFillReport(parsed);
    report.detectedPages = detectedPages;
    report.customSectionCount = parsed.customSections.length;
    report.wordCount = wordCount;

    return {
      data: parsed,
      report: report
    };
  }

  function computeFillReport(data) {
    const p = data.personal || {};
    const missingFields = [];
    if (!p.fullName || !p.fullName.trim()) missingFields.push({ key: 'fullName', label: 'Full Name' });
    if (!p.jobTitle || !p.jobTitle.trim()) missingFields.push({ key: 'jobTitle', label: 'Target Job Title' });
    if (!p.email || !p.email.trim()) missingFields.push({ key: 'email', label: 'Email' });
    if (!p.phone || !p.phone.trim()) missingFields.push({ key: 'phone', label: 'Phone' });
    if (!p.location || !p.location.trim()) missingFields.push({ key: 'location', label: 'Location' });

    const sectionChecks = [
      { key: 'personal', label: 'Personal Details', filled: Boolean(p.fullName && (p.email || p.phone)) },
      { key: 'summary', label: 'Summary', filled: Boolean(data.summary && data.summary.trim()) },
      { key: 'skills', label: 'Skills', filled: Boolean(data.skills && data.skills.length) },
      { key: 'experience', label: 'Experience', filled: Boolean(data.experience && data.experience.length) },
      { key: 'education', label: 'Education', filled: Boolean(data.education && data.education.length) },
      { key: 'projects', label: 'Projects', filled: Boolean(data.projects && data.projects.length) },
      { key: 'certifications', label: 'Certifications', filled: Boolean(data.certifications && data.certifications.length) },
      { key: 'languages', label: 'Languages', filled: Boolean(data.languages && data.languages.length) }
    ];

    const filledCount = sectionChecks.filter(function (s) { return s.filled; }).length;
    const totalCount = sectionChecks.length;
    const missingSections = sectionChecks.filter(function (s) { return !s.filled; }).map(function (s) { return s.key; });

    return {
      filledCount: filledCount,
      totalCount: totalCount,
      sections: sectionChecks,
      missingFields: missingFields,
      missingSections: missingSections
    };
  }

  global.RC.parser = {
    extractTextFromFile: extractTextFromFile,
    parseResumeText: parseResumeText,
    computeFillReport: computeFillReport,
    // Expose helpers for testing
    _detectSectionHeader: detectSectionHeader,
    _parseLanguagesFromText: parseLanguagesFromText,
    _parseCertificationsFromInline: parseCertificationsFromInline,
    _parseSkillsWithGroups: parseSkillsWithGroups
  };
})(window);
