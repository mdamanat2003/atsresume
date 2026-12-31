/**
 * AwsmResume — Free ATS Resume Checker Page Controller
 * ------------------------------------------------------------------
 * Reuses RC.parser, RC.atsSuite & RC.spellcheck 100% client-side.
 * Transfers parsed resume straight to builder.html on "Fix in 1 Click".
 */
(function (global) {
  'use strict';

  const u = global.RC.utils;
  const cfg = global.RC.CONFIG;
  const depts = global.RC.departments;
  const parser = global.RC.parser;
  const ats = global.RC.atsSuite;
  const spell = global.RC.spellcheck;

  const state = {
    mode: 'upload', // upload | paste
    selectedFile: null,
    parsedResume: null,
    report: null,
    checklist: null,
    jdMatch: null,
    weakBullets: [],
    typos: [],
    botView: null,
    activeTab: 'checklist'
  };

  const els = {
    modeUpload: document.getElementById('ats-mode-upload'),
    modePaste: document.getElementById('ats-mode-paste'),
    uploadPanel: document.getElementById('ats-upload-panel'),
    pastePanel: document.getElementById('ats-paste-panel'),
    dropzone: document.getElementById('ats-dropzone'),
    fileInput: document.getElementById('ats-file-input'),
    fileChip: document.getElementById('ats-file-chip'),
    rawText: document.getElementById('ats-raw-text'),
    jdInput: document.getElementById('ats-jd-input'),
    btnSample: document.getElementById('ats-btn-sample'),
    btnSampleJd: document.getElementById('ats-btn-sample-jd'),
    btnAnalyze: document.getElementById('ats-btn-analyze'),
    statusBox: document.getElementById('ats-status-box'),
    results: document.getElementById('ats-results'),
    ringFg: document.getElementById('ats-ring-fg'),
    scoreNum: document.getElementById('ats-score-num'),
    gradeBadge: document.getElementById('ats-grade-badge'),
    resHeadline: document.getElementById('ats-res-headline'),
    resSub: document.getElementById('ats-res-sub'),
    statsStrip: document.getElementById('ats-stats-strip'),
    resBody: document.getElementById('ats-res-body'),
    btnFix: document.getElementById('ats-btn-fix'),
    btnReset: document.getElementById('ats-btn-reset')
  };

  function setStatus(msg, tone) {
    if (!els.statusBox) return;
    if (!msg) {
      els.statusBox.classList.add('hidden');
      els.statusBox.innerHTML = '';
      return;
    }
    const styles = {
      info: 'bg-sky-50 border border-sky-200 text-sky-900',
      loading: 'bg-emerald-50 border border-emerald-300 text-emerald-900',
      error: 'bg-rose-50 border border-rose-300 text-rose-800',
      success: 'bg-emerald-50 border border-emerald-300 text-emerald-900'
    };
    const icon = tone === 'loading'
      ? '<i class="fa-solid fa-spinner fa-spin text-emerald-600 shrink-0"></i>'
      : tone === 'error'
        ? '<i class="fa-solid fa-circle-exclamation text-rose-600 shrink-0"></i>'
        : tone === 'success'
          ? '<i class="fa-solid fa-circle-check text-emerald-600 shrink-0"></i>'
          : '<i class="fa-solid fa-circle-info text-sky-600 shrink-0"></i>';
    els.statusBox.className = 'mt-4 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 ' + (styles[tone] || styles.info);
    els.statusBox.innerHTML = icon + '<span>' + u.escapeHtml(msg) + '</span>';
    els.statusBox.classList.remove('hidden');
  }

  function setMode(mode) {
    state.mode = mode;
    const isUp = mode === 'upload';
    els.uploadPanel.classList.toggle('hidden', !isUp);
    els.pastePanel.classList.toggle('hidden', isUp);
    els.modeUpload.className = isUp
      ? 'px-3.5 py-2 rounded-lg text-xs font-bold bg-white text-emerald-950 shadow-sm transition'
      : 'px-3.5 py-2 rounded-lg text-xs font-bold text-emerald-800 hover:text-emerald-950 transition';
    els.modePaste.className = !isUp
      ? 'px-3.5 py-2 rounded-lg text-xs font-bold bg-white text-emerald-950 shadow-sm transition'
      : 'px-3.5 py-2 rounded-lg text-xs font-bold text-emerald-800 hover:text-emerald-950 transition';
    setStatus('');
  }

  function selectFile(file) {
    if (!file) return;
    const validExt = /\.(pdf|docx|txt|jpe?g|png|webp)$/i;
    if (!validExt.test(file.name)) {
      setStatus('Unsupported file format. Please upload .PDF, .DOCX, .TXT, .JPG, .PNG, or .WEBP.', 'error');
      return;
    }
    state.selectedFile = file;
    const kb = Math.max(1, Math.round(file.size / 1024));
    els.fileChip.innerHTML = '<i class="fa-solid fa-file-circle-check text-emerald-600 mr-1.5"></i>' + u.escapeHtml(file.name) + ' (' + kb + ' KB)';
    els.fileChip.classList.remove('hidden');
    setStatus('');
  }

  function runAnalysisOnResume(resume, sourceLabel) {
    if (!resume.visibility) {
      resume.visibility = depts.emptyResume(resume.department || 'it').visibility;
    }
    if (!Array.isArray(resume.customSections)) {
      resume.customSections = [];
    }
    state.parsedResume = resume;
    state.report = parser.computeFillReport(resume);
    state.checklist = ats.computeChecklistAndScore(resume);
    state.weakBullets = ats.scanWeakBullets(resume);
    state.typos = spell && typeof spell.scanResume === 'function' ? spell.scanResume(resume) : [];
    state.botView = ats.buildRawAtsView(resume);
    const jdText = (els.jdInput.value || '').trim();
    state.jdMatch = jdText ? ats.matchJobDescription(jdText, resume) : null;

    renderSummaryHeader(sourceLabel);
    setActiveTab(state.activeTab);
    els.results.classList.remove('hidden');
    els.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderSummaryHeader(sourceLabel) {
    const score = state.checklist.score;
    const circumference = 314.16;
    const offset = circumference * (1 - score / 100);
    const color = score >= 80 ? '#16a34a' : (score >= 60 ? '#d97706' : '#dc2626');
    const badgeCls = score >= 80
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : (score >= 60 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-rose-100 text-rose-800 border-rose-300');

    els.ringFg.setAttribute('stroke', color);
    els.ringFg.style.strokeDashoffset = String(circumference);
    requestAnimationFrame(function () {
      els.ringFg.style.strokeDashoffset = offset.toFixed(2);
    });

    els.scoreNum.textContent = String(score);
    els.gradeBadge.className = 'inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border mb-1.5 ' + badgeCls;
    els.gradeBadge.textContent = state.checklist.grade;

    const candidate = (state.parsedResume.personal && state.parsedResume.personal.fullName) ? state.parsedResume.personal.fullName : 'Your Resume';
    els.resHeadline.textContent = candidate + ' — ATS Report';
    els.resSub.textContent = (sourceLabel ? sourceLabel + ' • ' : '') +
      'Detected ' + state.report.filledCount + '/' + state.report.totalCount + ' core resume sections.';

    const st = state.checklist.stats;
    const jdStat = state.jdMatch ? (state.jdMatch.matchPct + '%') : 'Add JD';
    const cards = [
      { label: 'Skills Found', value: st.skillsCount, tone: st.skillsCount >= 6 ? 'text-emerald-700' : 'text-amber-700' },
      { label: 'Metric Bullets', value: st.metricBullets + '/' + Math.max(1, st.totalBullets), tone: st.metricBullets >= 2 ? 'text-emerald-700' : 'text-amber-700' },
      { label: state.weakBullets.length === 1 ? 'Weak Bullet' : 'Weak Bullets', value: state.weakBullets.length, tone: state.weakBullets.length === 0 ? 'text-emerald-700' : 'text-amber-700' },
      { label: state.typos.length === 1 ? 'Typo Found' : 'Typos Found', value: state.typos.length, tone: state.typos.length === 0 ? 'text-emerald-700' : 'text-rose-700' },
      { label: 'JD Match', value: jdStat, tone: state.jdMatch ? (state.jdMatch.matchPct >= 70 ? 'text-emerald-700' : 'text-amber-700') : 'text-slate-600' }
    ];
    els.statsStrip.innerHTML = cards.map(function (c) {
      return '<div class="bg-white border border-green-200 rounded-2xl px-3 py-2.5 text-center shadow-sm">' +
        '<div class="text-lg sm:text-xl font-black ' + c.tone + '">' + u.escapeHtml(String(c.value)) + '</div>' +
        '<div class="text-[10px] font-bold uppercase tracking-wider text-emerald-700/90 mt-0.5">' + u.escapeHtml(c.label) + '</div>' +
      '</div>';
    }).join('');
  }

  function renderChecklistTab() {
    const missingSecs = state.report.sections.filter(function (s) { return !s.filled; });
    const missingHtml = missingSecs.length
      ? '<div class="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-300">' +
          '<div class="text-xs font-extrabold text-amber-900 mb-2"><i class="fa-solid fa-triangle-exclamation mr-1"></i> Unparsed / Missing Sections (' + missingSecs.length + ')</div>' +
          '<div class="flex flex-wrap gap-1.5">' +
            missingSecs.map(function (s) {
              return '<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">' + u.escapeHtml(s.label) + ' missing</span>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    const listHtml = state.checklist.items.map(function (it) {
      const icon = it.status === 'pass'
        ? '<i class="fa-solid fa-circle-check text-emerald-600 text-base mt-0.5 shrink-0"></i>'
        : it.status === 'warn'
          ? '<i class="fa-solid fa-triangle-exclamation text-amber-600 text-base mt-0.5 shrink-0"></i>'
          : '<i class="fa-solid fa-circle-xmark text-rose-600 text-base mt-0.5 shrink-0"></i>';
      const boxCls = it.status === 'pass'
        ? 'bg-emerald-50/50 border-emerald-200'
        : it.status === 'warn'
          ? 'bg-amber-50/60 border-amber-200'
          : 'bg-rose-50/60 border-rose-200';
      return '<div class="p-3.5 rounded-2xl border ' + boxCls + ' flex items-start justify-between gap-3">' +
        '<div class="flex items-start gap-2.5 min-w-0">' +
          icon +
          '<div class="min-w-0">' +
            '<div class="text-xs sm:text-sm font-extrabold text-emerald-950">' + u.escapeHtml(it.title) + '</div>' +
            '<div class="text-xs text-emerald-800/90 mt-0.5 leading-relaxed">' + u.escapeHtml(it.detail) + '</div>' +
          '</div>' +
        '</div>' +
        '<span class="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-green-200 text-emerald-700">' + it.weight + ' pts</span>' +
      '</div>';
    }).join('');

    els.resBody.innerHTML = missingHtml + '<div class="space-y-2.5">' + listHtml + '</div>';
  }

  function renderJdTab() {
    const jdVal = (els.jdInput.value || '').trim();
    const inlineBox =
      '<div class="mb-4 p-4 rounded-2xl bg-green-50/70 border border-green-200">' +
        '<div class="flex items-center justify-between gap-2 mb-2">' +
          '<label for="ats-inline-jd" class="text-xs font-extrabold text-emerald-950">Compare Against a Job Description</label>' +
          '<button type="button" id="ats-inline-sample-jd" class="text-[11px] font-bold text-emerald-600 hover:underline">Load Sample JD</button>' +
        '</div>' +
        '<textarea id="ats-inline-jd" rows="4" class="rc-textarea text-xs mb-2.5" placeholder="Paste JD from Naukri / LinkedIn / Internshala...">' + u.escapeHtml(jdVal) + '</textarea>' +
        '<button type="button" id="ats-inline-match-btn" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"><i class="fa-solid fa-magnifying-glass-chart mr-1"></i> Match Keywords</button>' +
      '</div>';

    let resultHtml = '';
    if (!state.jdMatch || state.jdMatch.empty) {
      resultHtml = '<div class="text-center py-6 text-xs text-emerald-700">Paste a target Job Description above to see your exact keyword match % and missing skills.</div>';
    } else {
      const m = state.jdMatch;
      const pctCls = m.matchPct >= 70 ? 'text-emerald-700 bg-emerald-100 border-emerald-300' : (m.matchPct >= 45 ? 'text-amber-800 bg-amber-100 border-amber-300' : 'text-rose-800 bg-rose-100 border-rose-300');
      resultHtml =
        '<div class="p-4 rounded-2xl border border-green-200 bg-white mb-4 flex flex-wrap items-center justify-between gap-3">' +
          '<div><div class="text-sm font-extrabold text-emerald-950">Keyword Match Rate</div><div class="text-xs text-emerald-700">Matched ' + m.matched.length + ' out of ' + m.total + ' key terms found in JD.</div></div>' +
          '<span class="px-4 py-1.5 rounded-full text-lg font-black border ' + pctCls + '">' + m.matchPct + '%</span>' +
        '</div>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
          '<div class="p-4 rounded-2xl bg-rose-50/60 border border-rose-200">' +
            '<div class="text-xs font-extrabold text-rose-900 mb-2.5"><i class="fa-solid fa-circle-xmark mr-1"></i> Missing Keywords (' + m.missing.length + ')</div>' +
            (m.missing.length
              ? '<div class="flex flex-wrap gap-1.5">' + m.missing.map(function (k) { return '<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-rose-300 text-rose-800">+ ' + u.escapeHtml(k) + '</span>'; }).join('') + '</div>'
              : '<div class="text-xs text-emerald-700 font-semibold">Awesome — zero missing JD keywords!</div>') +
          '</div>' +
          '<div class="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">' +
            '<div class="text-xs font-extrabold text-emerald-900 mb-2.5"><i class="fa-solid fa-circle-check mr-1"></i> Matched Keywords (' + m.matched.length + ')</div>' +
            (m.matched.length
              ? '<div class="flex flex-wrap gap-1.5">' + m.matched.map(function (k) { return '<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-emerald-300 text-emerald-800">✓ ' + u.escapeHtml(k) + '</span>'; }).join('') + '</div>'
              : '<div class="text-xs text-amber-800 font-semibold">No matching keywords detected yet.</div>') +
          '</div>' +
        '</div>';
    }

    els.resBody.innerHTML = inlineBox + resultHtml;
    const sampleBtn = document.getElementById('ats-inline-sample-jd');
    if (sampleBtn) {
      sampleBtn.addEventListener('click', function () {
        document.getElementById('ats-inline-jd').value = ats.SAMPLE_JD;
        els.jdInput.value = ats.SAMPLE_JD;
      });
    }
    const matchBtn = document.getElementById('ats-inline-match-btn');
    if (matchBtn) {
      matchBtn.addEventListener('click', function () {
        const val = document.getElementById('ats-inline-jd').value.trim();
        els.jdInput.value = val;
        state.jdMatch = val ? ats.matchJobDescription(val, state.parsedResume) : null;
        renderSummaryHeader('Re-matched with JD');
        renderJdTab();
      });
    }
  }

  function renderFixesTab() {
    const bulletsHtml = state.weakBullets.length
      ? state.weakBullets.slice(0, 8).map(function (b) {
          const sugg = (b.suggestions && b.suggestions[0]) ? b.suggestions[0].text : '';
          return '<div class="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200">' +
            '<div class="flex flex-wrap items-center gap-1.5 mb-1.5">' +
              '<span class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-white border border-amber-300 text-amber-900">' + u.escapeHtml(b.entryTitle) + '</span>' +
              b.reasons.map(function (r) { return '<span class="text-[10px] font-bold text-amber-800">• ' + u.escapeHtml(r) + '</span>'; }).join('') +
            '</div>' +
            '<div class="text-xs text-rose-800 line-through mb-1.5">' + u.escapeHtml(b.original) + '</div>' +
            (sugg ? '<div class="text-xs text-emerald-900 bg-white border border-emerald-200 rounded-xl px-3 py-2"><strong>Suggested:</strong> ' + u.escapeHtml(sugg) + '</div>' : '') +
          '</div>';
        }).join('')
      : '<div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800"><i class="fa-solid fa-circle-check mr-1"></i> No weak bullet points detected!</div>';

    const typosHtml = state.typos.length
      ? '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
          state.typos.slice(0, 12).map(function (t) {
            return '<div class="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-xs">' +
              '<span class="font-bold text-rose-800 line-through">' + u.escapeHtml(t.wrong || '') + '</span>' +
              (t.suggestion ? ' <i class="fa-solid fa-arrow-right text-[10px] text-emerald-600 mx-1"></i> <span class="font-bold text-emerald-800">' + u.escapeHtml(t.suggestion) + '</span>' : '') +
              '<div class="text-[10px] text-rose-700/80 mt-0.5">' + u.escapeHtml((t.fieldLabel || 'Resume') + (t.kind ? ' • ' + t.kind : '')) + '</div>' +
            '</div>';
          }).join('') +
        '</div>'
      : '<div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800"><i class="fa-solid fa-circle-check mr-1"></i> Zero spelling or formatting typos detected!</div>';

    els.resBody.innerHTML =
      '<div class="mb-6">' +
        '<h3 class="text-xs font-extrabold uppercase tracking-wider text-emerald-800 mb-3"><i class="fa-solid fa-wand-magic-sparkles text-amber-600 mr-1"></i> Weak Bullet Points (' + state.weakBullets.length + ')</h3>' +
        '<div class="space-y-2.5">' + bulletsHtml + '</div>' +
      '</div>' +
      '<div>' +
        '<h3 class="text-xs font-extrabold uppercase tracking-wider text-emerald-800 mb-3"><i class="fa-solid fa-spell-check text-rose-600 mr-1"></i> Spelling &amp; Formatting Issues (' + state.typos.length + ')</h3>' +
        typosHtml +
      '</div>';
  }

  function renderBotTab() {
    const bv = state.botView;
    const checksHtml = (bv.checks || []).map(function (c) {
      return '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ' +
        (c.pass ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-rose-50 text-rose-800 border-rose-300') + '">' +
        '<i class="fa-solid ' + (c.pass ? 'fa-check text-emerald-600' : 'fa-xmark text-rose-600') + '"></i> ' +
        u.escapeHtml(c.label) +
      '</span>';
    }).join('');

    els.resBody.innerHTML =
      '<div class="mb-3 flex flex-wrap items-center justify-between gap-2">' +
        '<div class="text-xs font-bold text-emerald-900">Exact plain text extracted for ATS bots (styling stripped):</div>' +
        '<button type="button" id="ats-copy-bot" class="px-3 py-1.5 rounded-lg bg-green-100 hover:bg-green-200 border border-green-300 text-xs font-bold text-emerald-900"><i class="fa-regular fa-copy mr-1"></i> Copy Text</button>' +
      '</div>' +
      '<div class="flex flex-wrap gap-1.5 mb-3">' + checksHtml + '</div>' +
      '<pre class="notranslate bg-slate-950 text-emerald-300 text-[11px] leading-relaxed p-4 rounded-2xl overflow-x-auto max-h-[420px] overflow-y-auto whitespace-pre-wrap font-mono" translate="no" dir="ltr">' + u.escapeHtml(bv.text || '') + '</pre>';

    const copyBtn = document.getElementById('ats-copy-bot');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(bv.text || '').then(function () {
            copyBtn.innerHTML = '<i class="fa-solid fa-check mr-1"></i> Copied!';
            setTimeout(function () { copyBtn.innerHTML = '<i class="fa-regular fa-copy mr-1"></i> Copy Text'; }, 1800);
          });
        }
      });
    }
  }

  function setActiveTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('[data-res-tab]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-res-tab') === tab);
    });
    if (!state.parsedResume) return;
    if (tab === 'checklist') renderChecklistTab();
    else if (tab === 'jd') renderJdTab();
    else if (tab === 'fixes') renderFixesTab();
    else if (tab === 'bot') renderBotTab();
  }

  async function handleAnalyze() {
    try {
      els.btnAnalyze.disabled = true;
      els.btnAnalyze.classList.add('opacity-70');

      let rawText = '';
      let sourceLabel = '';

      if (state.mode === 'upload') {
        if (!state.selectedFile) {
          setStatus('Please select a resume file (.PDF, .DOCX, .TXT, or image) first — or switch to Paste Text.', 'error');
          return;
        }
        sourceLabel = state.selectedFile.name;
        setStatus('Reading resume file...', 'loading');
        rawText = await parser.extractTextFromFile(state.selectedFile, function (msg) {
          setStatus(msg, 'loading');
        });
      } else {
        rawText = (els.rawText.value || '').trim();
        sourceLabel = 'Pasted Text';
        if (rawText.length < 30) {
          setStatus('Please paste at least a few lines of your resume text.', 'error');
          return;
        }
      }

      if (!rawText || rawText.trim().length < 20) {
        setStatus('Could not extract readable text from this file. Try converting it to Word (.DOCX) or use Paste Text.', 'error');
        return;
      }

      const parsed = parser.parseResumeText(rawText, 'it');
      setStatus('Analysis complete! Scroll down to review your ATS Score & fixes.', 'success');
      runAnalysisOnResume(parsed.data || parsed.resume || parsed, sourceLabel);
    } catch (err) {
      setStatus('Failed to analyze file: ' + (err && err.message ? err.message : 'Please try another format or Paste Text.'), 'error');
    } finally {
      els.btnAnalyze.disabled = false;
      els.btnAnalyze.classList.remove('opacity-70');
    }
  }

  // Event bindings
  els.modeUpload.addEventListener('click', function () { setMode('upload'); });
  els.modePaste.addEventListener('click', function () { setMode('paste'); });

  els.fileInput.addEventListener('change', function (e) {
    if (e.target.files && e.target.files[0]) selectFile(e.target.files[0]);
  });

  ['dragenter', 'dragover'].forEach(function (ev) {
    els.dropzone.addEventListener(ev, function (e) {
      e.preventDefault();
      els.dropzone.classList.add('is-dragover');
    });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    els.dropzone.addEventListener(ev, function (e) {
      e.preventDefault();
      els.dropzone.classList.remove('is-dragover');
    });
  });
  els.dropzone.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      selectFile(e.dataTransfer.files[0]);
    }
  });

  els.btnSampleJd.addEventListener('click', function () {
    els.jdInput.value = ats.SAMPLE_JD;
  });

  els.btnSample.addEventListener('click', function () {
    const sample = u.deepClone(depts.getById('it').sample);
    if (!els.jdInput.value.trim()) els.jdInput.value = ats.SAMPLE_JD;
    setStatus('Loaded sample IT resume for demo!', 'success');
    runAnalysisOnResume(sample, 'Sample IT Resume');
  });

  els.btnAnalyze.addEventListener('click', handleAnalyze);

  document.querySelectorAll('[data-res-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setActiveTab(btn.getAttribute('data-res-tab'));
    });
  });

  els.btnFix.addEventListener('click', function () {
    if (!state.parsedResume) return;
    u.safeStorageSet(cfg.STORAGE_KEYS.RESUME_DATA, state.parsedResume);
    try {
      const jd = (els.jdInput.value || '').trim();
      if (jd) global.sessionStorage.setItem('rc_ats_pending_jd', jd);
    } catch (e) {}
    global.location.href = 'builder.html?from=ats-checker';
  });

  els.btnReset.addEventListener('click', function () {
    state.selectedFile = null;
    state.parsedResume = null;
    els.fileInput.value = '';
    els.fileChip.classList.add('hidden');
    els.results.classList.add('hidden');
    setStatus('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})(window);
