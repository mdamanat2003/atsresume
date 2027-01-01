/**
 * AwsmResume — Main Application Controller
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  const u = global.RC.utils;
  const cfg = global.RC.CONFIG;
  const depts = global.RC.departments;
  const tpls = global.RC.templates;
  const spell = global.RC.spellcheck;
  const ats = global.RC.atsSuite;
  const parser = global.RC.parser;
  const auth = global.RC.auth;
  const sec = global.RC.security;
  const admin = global.RC.admin;

  // ---------- Application State ----------
  const state = {
    resume: null,
    design: {
      templateId: 'modern-split',
      accent: '#16a34a',
      font: 'inter',
      density: 'standard',
      autoFitOnePage: true
    },
    activeTab: 'content', // content | import | templates | design
    templateFilter: 'all', // all | photo | ats
    zoomMode: 'fit', // fit | manual
    zoomValue: 0.72,
    missingHighlight: null, // { fields: Set, sections: Set, report: obj }
    authModalMode: 'signin', // signin | signup | google
    authModalHint: '',
    pendingTokenCode: '',
    checkoutPlanId: null,
    checkoutOrderId: '',
    submittedPayment: null,
    paymentMethod: 'upi', // upi | card
    collapsedSections: {},
    importMode: 'replace', // replace | merge
    mobileView: 'editor', // editor | preview
    rawAtsView: false,
    atsSuiteTab: 'checklist', // checklist | jd | bullets | bot
    atsJdText: '',
    atsTemplateRole: 'IT / Software'
  };

  function loadInitialState() {
    const savedDesign = u.safeStorageGet(cfg.STORAGE_KEYS.DESIGN, null);
    if (savedDesign && typeof savedDesign === 'object') {
      state.design = Object.assign({}, state.design, savedDesign);
    }

    const savedResume = u.safeStorageGet(cfg.STORAGE_KEYS.RESUME_DATA, null);
    if (savedResume && savedResume.personal) {
      state.resume = savedResume;
      if (!state.resume.visibility) {
        state.resume.visibility = depts.emptyResume(state.resume.department).visibility;
      }
      if (!Array.isArray(state.resume.customSections)) {
        state.resume.customSections = [];
      }
    } else {
      state.resume = u.deepClone(depts.getById('it').sample);
      state.resume.visibility = depts.emptyResume('it').visibility;
      saveResume();
    }
  }

  // ---------- Undo / Redo History (30 snapshots, debounced) ----------
  const history = {
    undo: [],
    redo: [],
    lastSnap: '',
    timer: null,
    applying: false
  };

  function updateHistoryButtons() {
    const uBtn = document.getElementById('btn-undo');
    const rBtn = document.getElementById('btn-redo');
    if (uBtn) uBtn.disabled = history.undo.length === 0;
    if (rBtn) rBtn.disabled = history.redo.length === 0;
  }

  function recordHistorySnapshot() {
    if (history.applying || !state.resume) return;
    let snap = '';
    try { snap = JSON.stringify(state.resume); } catch (e) { return; }
    if (!history.lastSnap) {
      history.lastSnap = snap;
      updateHistoryButtons();
      return;
    }
    if (snap === history.lastSnap) return;
    history.undo.push(history.lastSnap);
    if (history.undo.length > 30) history.undo.shift();
    history.redo = [];
    history.lastSnap = snap;
    updateHistoryButtons();
  }

  function undoResume() {
    if (!history.undo.length) return;
    history.applying = true;
    history.redo.push(history.lastSnap);
    const prev = history.undo.pop();
    history.lastSnap = prev;
    state.resume = JSON.parse(prev);
    u.safeStorageSet(cfg.STORAGE_KEYS.RESUME_DATA, state.resume);
    renderContentTab();
    renderPreview();
    history.applying = false;
    updateHistoryButtons();
    u.toast('Undid last change', 'info', 1400);
  }

  function redoResume() {
    if (!history.redo.length) return;
    history.applying = true;
    history.undo.push(history.lastSnap);
    const next = history.redo.pop();
    history.lastSnap = next;
    state.resume = JSON.parse(next);
    u.safeStorageSet(cfg.STORAGE_KEYS.RESUME_DATA, state.resume);
    renderContentTab();
    renderPreview();
    history.applying = false;
    updateHistoryButtons();
    u.toast('Redid change', 'info', 1400);
  }

  function updateStrengthBar() {
    if (!ats || typeof ats.computeChecklistAndScore !== 'function' || !state.resume) return;
    const fill = document.getElementById('resume-strength-fill');
    const pct = document.getElementById('resume-strength-pct');
    if (!fill || !pct) return;
    const sc = ats.computeChecklistAndScore(state.resume).score;
    fill.style.width = sc + '%';
    fill.className = 'h-full rounded-full transition-all duration-300 ' +
      (sc >= 80 ? 'bg-emerald-600' : (sc >= 55 ? 'bg-amber-500' : 'bg-rose-500'));
    pct.textContent = sc + '%';
  }

  function saveResume() {
    u.safeStorageSet(cfg.STORAGE_KEYS.RESUME_DATA, state.resume);
    if (!history.applying) {
      if (history.timer) clearTimeout(history.timer);
      history.timer = setTimeout(recordHistorySnapshot, 320);
    }
    updateStrengthBar();
  }

  function saveDesign() {
    u.safeStorageSet(cfg.STORAGE_KEYS.DESIGN, state.design);
  }

  // ---------- Live Preview & Zoom ----------
  function renderPageGuides(pages) {
    const stage = document.getElementById('preview-stage');
    if (!stage) return;
    stage.querySelectorAll('.rc-page-guide').forEach(function (el) { el.remove(); });
    if (pages <= 1) return;
    for (let p = 2; p <= pages; p++) {
      const guide = document.createElement('div');
      guide.className = 'rc-page-guide';
      guide.style.top = ((p - 1) * 1122) + 'px';
      guide.innerHTML = '<span>Page ' + p + ' Start</span>';
      stage.appendChild(guide);
    }
  }

  function renderPreview() {
    const root = document.getElementById('resume-preview-root');
    if (!root) return;
    root.innerHTML = tpls.render(state.design.templateId, state.resume, state.design);

    const sheetEl = root.firstElementChild;
    const fitOn = state.design.autoFitOnePage !== false;
    const fitResult = sheetEl ? tpls.autoFitOnePage(sheetEl, fitOn) : null;

    const tpl = tpls.getById(state.design.templateId);
    const nameEl = document.getElementById('preview-tpl-name');
    const badgeEl = document.getElementById('preview-tpl-badge');
    const onePageBtn = document.getElementById('btn-toggle-onepage');
    const onePageTxt = document.getElementById('onepage-status-text');

    if (nameEl) nameEl.textContent = tpl.name;
    if (badgeEl) {
      badgeEl.textContent = tpl.badge;
      badgeEl.className = 'hidden 2xl:inline-flex text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300 shrink-0 whitespace-nowrap';
    }

    if (onePageBtn && onePageTxt && fitResult) {
      if (!fitOn) {
        onePageTxt.textContent = fitResult.pages > 1 ? (fitResult.pages + ' Pages (A4)') : 'Multi-Page (1p)';
        onePageBtn.className = 'inline-flex items-center gap-1 text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300 hover:bg-sky-200 transition shrink-0 whitespace-nowrap';
      } else if (fitResult.fitted) {
        const pct = Math.round(fitResult.scale * 100);
        onePageTxt.textContent = pct < 99 ? ('1-Page ✓ ' + pct + '%') : '1-Page ✓';
        onePageBtn.className = 'inline-flex items-center gap-1 text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200 transition shrink-0 whitespace-nowrap';
      } else {
        onePageTxt.textContent = fitResult.pages + ' Pages (Switch?)';
        onePageBtn.className = 'inline-flex items-center gap-1 text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 hover:bg-amber-200 transition shrink-0 whitespace-nowrap';
      }
    }

    renderPageGuides(!fitOn && fitResult ? fitResult.pages : 1);
    sec.apply();
    applyZoom();
    updateSpellBadge();
    updateAtsBadge();
    updateStrengthBar();
    if (state.rawAtsView) renderRawAtsPane();
  }

  const debouncedPreview = u.debounce(renderPreview, 60);

  function computeFitZoom() {
    const bg = document.getElementById('preview-canvas-bg');
    if (!bg) return 0.72;
    const pad = bg.clientWidth < 520 ? 20 : 48;
    const availW = bg.clientWidth - pad;
    if (availW <= 100) return 0.42;
    return Math.min(1.05, Math.max(0.28, availW / 794));
  }

  function applyZoom() {
    const wrap = document.getElementById('preview-scale-wrap');
    const outer = document.getElementById('preview-scale-outer');
    const readout = document.getElementById('zoom-readout');
    if (!wrap || !outer) return;

    const scale = state.zoomMode === 'fit' ? computeFitZoom() : state.zoomValue;
    wrap.style.transform = 'scale(' + scale.toFixed(3) + ')';
    // Adjust outer height so scrollbars reflect scaled sheet cleanly
    const frame = document.getElementById('preview-stage');
    const rawH = frame ? frame.offsetHeight : 1123;
    outer.style.height = Math.round(rawH * scale + 20) + 'px';
    outer.style.width = Math.round(794 * scale) + 'px';
    if (readout) {
      readout.textContent = state.zoomMode === 'fit'
        ? Math.round(scale * 100) + '%'
        : Math.round(scale * 100) + '%';
    }
  }

  // ---------- Missing Field Highlighting & Auto-Fill Banner ----------
  function isFieldMissing(key) {
    if (!state.missingHighlight) return false;
    const val = (state.resume.personal || {})[key];
    return !val || !String(val).trim();
  }

  function isSectionMissing(secKey) {
    if (!state.missingHighlight) return false;
    if (secKey === 'summary') return !(state.resume.summary && state.resume.summary.trim());
    if (Array.isArray(state.resume[secKey])) return state.resume[secKey].length === 0;
    return false;
  }

  function renderAutofillBanner() {
    const banner = document.getElementById('autofill-banner');
    if (!banner) return;
    if (!state.missingHighlight) {
      banner.classList.add('hidden');
      banner.innerHTML = '';
      return;
    }

    const report = parser.computeFillReport(state.resume);
    const missingSecs = report.sections.filter(function (s) { return !s.filled; });
    const allDone = missingSecs.length === 0 && report.missingFields.length === 0;

    banner.className = allDone
      ? 'shrink-0 bg-emerald-50 border-b border-emerald-300 px-3.5 py-2.5'
      : 'shrink-0 bg-amber-50 border-b border-amber-300 px-3.5 py-2.5';

    const chips = missingSecs.map(function (s) {
      return '<button type="button" data-jump-sec="' + u.escapeHtml(s.key) + '" class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 hover:bg-amber-200 text-amber-800 border border-amber-300 transition">' + u.escapeHtml(s.label) + ' missing</button>';
    }).join('');

    banner.innerHTML =
      '<div class="flex items-start justify-between gap-2">' +
        '<div class="min-w-0">' +
          '<div class="text-xs font-bold flex items-center gap-1.5 ' + (allDone ? 'text-emerald-700' : 'text-amber-800') + '">' +
            '<i class="fa-solid ' + (allDone ? 'fa-circle-check' : 'fa-triangle-exclamation') + '"></i>' +
            '<span>Auto-filled ' + report.filledCount + '/' + report.totalCount + ' sections</span>' +
          '</div>' +
          (allDone
            ? '<div class="text-[11px] text-emerald-700 mt-0.5">All core sections &amp; personal fields look complete! Review and export.</div>'
            : '<div class="flex flex-wrap items-center gap-1.5 mt-1.5">' + chips + (report.missingFields.length ? '<span class="text-[10px] text-amber-700 ml-1">Amber fields need review</span>' : '') + '</div>' +
              '<div class="text-[11px] text-amber-800 mt-1.5 flex items-start gap-1.5 leading-snug">' +
                '<i class="fa-solid fa-file-word text-sky-600 mt-0.5 shrink-0"></i>' +
                '<span><strong>Tip:</strong> For better auto-fill accuracy, convert your PDF resume to <strong>Word (.DOCX)</strong> and upload it again.</span>' +
              '</div>' +
              '<div class="text-[11px] text-sky-800 mt-1 flex items-center gap-1.5 leading-snug">' +
                '<i class="fa-brands fa-telegram text-sky-500 shrink-0"></i>' +
                '<span>Need a custom resume? Contact us on <a href="' + u.escapeHtml(cfg.CUSTOM_RESUME_TELEGRAM_URL || 'https://t.me/awsm34') + '" target="_blank" rel="noopener noreferrer" class="font-bold underline hover:text-sky-950">Telegram (' + u.escapeHtml(cfg.CUSTOM_RESUME_TELEGRAM_HANDLE || '@awsm34') + ')</a>.</span>' +
              '</div>'
          ) +
        '</div>' +
        '<button type="button" id="btn-dismiss-autofill-banner" class="text-emerald-700 hover:text-emerald-950 text-xs px-1" title="Dismiss"><i class="fa-solid fa-xmark"></i></button>' +
      '</div>';
    banner.classList.remove('hidden');

    const dismissBtn = document.getElementById('btn-dismiss-autofill-banner');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', function () {
        state.missingHighlight = null;
        renderAutofillBanner();
        renderContentTab();
      });
    }

    banner.querySelectorAll('[data-jump-sec]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.getAttribute('data-jump-sec');
        switchTab('content');
        state.collapsedSections[key] = false;
        renderContentTab();
        const el = document.getElementById('sec-card-' + key);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  // ---------- Header & Auth UI Sync ----------
  function renderHeaderDeptSelect() {
    const sel = document.getElementById('header-department-select');
    if (!sel) return;
    sel.innerHTML = depts.LIST.map(function (d) {
      return '<option value="' + u.escapeHtml(d.id) + '"' + (d.id === state.resume.department ? ' selected' : '') + '>' + u.escapeHtml(d.shortName) + '</option>';
    }).join('');
  }

  function updateAuthUI() {
    const user = auth.getCurrentUser();
    const adminBtn = document.getElementById('btn-open-admin');
    const authLabel = document.getElementById('auth-btn-label');
    const pricingLabel = document.getElementById('pricing-btn-label');

    if (adminBtn) {
      adminBtn.classList.toggle('hidden', !auth.isAdmin());
    }

    const pendingBadge = document.getElementById('admin-pending-badge');
    if (pendingBadge && auth.isAdmin()) {
      const pCount = auth.getPendingPaymentsCount();
      pendingBadge.textContent = String(pCount);
      pendingBadge.classList.toggle('hidden', pCount <= 0);
    } else if (pendingBadge) {
      pendingBadge.classList.add('hidden');
    }

    if (authLabel) {
      authLabel.textContent = user ? user.name.split(' ')[0] : 'Sign In';
    }

    if (pricingLabel) {
      if (user && user.role === 'admin') {
        pricingLabel.textContent = 'Admin Pro';
      } else if (auth.isSubscriptionActive(user)) {
        pricingLabel.textContent = user.plan === 'yearly' ? '1 Year Pro' : (user.plan === 'weekly' ? '1 Week Pro' : '1 Month Pro');
      } else if (auth.hasCredits(user)) {
        const rem = auth.getRemainingCredits ? auth.getRemainingCredits(user) : Number(user.credits || 0);
        if (auth.isSinglePassActive && auth.isSinglePassActive(user) && Number(user.credits || 0) <= 0) {
          pricingLabel.textContent = rem + ' Left Today';
        } else {
          pricingLabel.textContent = rem + ' Credit' + (rem > 1 ? 's' : '');
        }
      } else {
        pricingLabel.textContent = 'Upgrade';
      }
    }

    sec.apply();
  }

  // ---------- Mobile Editor Tabs Carousel Controls ----------
  function updateEditorTabsArrows() {
    const strip = document.getElementById('editor-tabs-strip');
    const prevBtn = document.getElementById('editor-tabs-prev');
    const nextBtn = document.getElementById('editor-tabs-next');
    if (!strip || !prevBtn || !nextBtn) return;
    const maxScroll = strip.scrollWidth - strip.clientWidth;
    const hasOverflow = maxScroll > 4;
    prevBtn.classList.toggle('hidden', !hasOverflow || strip.scrollLeft <= 4);
    nextBtn.classList.toggle('hidden', !hasOverflow || strip.scrollLeft >= maxScroll - 4);
  }

  // ---------- Tab Switching ----------
  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('.editor-tab-btn').forEach(function (btn) {
      const active = btn.getAttribute('data-editor-tab') === tabId;
      btn.className = 'editor-tab-btn shrink-0 snap-start px-3 py-2 text-xs whitespace-nowrap inline-flex items-center gap-1.5 border-b-2 transition ' +
        (active ? 'font-bold border-emerald-600 text-slate-900' : 'font-semibold border-transparent text-slate-600 hover:text-slate-900');
      if (active && typeof btn.scrollIntoView === 'function') {
        try {
          btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        } catch (e) {}
      }
    });
    updateEditorTabsArrows();

    ['content', 'import', 'templates', 'design'].forEach(function (t) {
      const panel = document.getElementById('tab-' + t + '-panel');
      if (panel) panel.classList.toggle('hidden', t !== tabId);
    });

    if (tabId === 'content') renderContentTab();
    if (tabId === 'import') renderImportTab();
    if (tabId === 'templates') renderTemplatesTab();
    if (tabId === 'design') renderDesignTab();
  }

  // ---------- Helper: Collapsible Section Card ----------
  function sectionCard(key, title, icon, bodyHtml, options) {
    const opts = options || {};
    const isCollapsed = Boolean(state.collapsedSections[key]);
    const isVisible = opts.hasToggle ? (state.resume.visibility[key] !== false) : true;
    const missingRing = opts.missing ? ' section-missing-ring' : '';

    return '<div id="sec-card-' + u.escapeHtml(key) + '" class="bg-white border border-green-200 rounded-xl overflow-hidden transition' + missingRing + '">' +
      '<div class="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white border-b ' + (isCollapsed ? 'border-transparent' : 'border-green-200/80') + '">' +
        '<button type="button" data-collapse-sec="' + u.escapeHtml(key) + '" class="flex items-center gap-2 text-left min-w-0 flex-1">' +
          '<i class="fa-solid ' + icon + ' text-emerald-600 text-xs w-4 text-center"></i>' +
          '<span class="text-xs font-bold text-emerald-950 truncate">' + u.escapeHtml(title) + '</span>' +
          (opts.badge ? '<span class="px-1.5 py-0.5 rounded-full bg-green-100 text-[10px] font-semibold text-emerald-800">' + u.escapeHtml(opts.badge) + '</span>' : '') +
          (opts.missing ? '<span class="px-1.5 py-0.5 rounded-full bg-amber-100 text-[9px] font-bold text-amber-700 border border-amber-300 uppercase">Empty</span>' : '') +
        '</button>' +
        '<div class="flex items-center gap-1 shrink-0">' +
          (opts.canReorder
            ? '<button type="button" data-move-sec="' + u.escapeHtml(key) + '" data-dir="-1" title="Move section up" class="w-6 h-6 rounded-md hover:bg-green-100 flex items-center justify-center text-[10px] text-emerald-700"><i class="fa-solid fa-arrow-up"></i></button>' +
              '<button type="button" data-move-sec="' + u.escapeHtml(key) + '" data-dir="1" title="Move section down" class="w-6 h-6 rounded-md hover:bg-green-100 flex items-center justify-center text-[10px] text-emerald-700"><i class="fa-solid fa-arrow-down"></i></button>'
            : '') +
          (opts.hasToggle
            ? '<button type="button" data-toggle-vis="' + u.escapeHtml(key) + '" title="' + (isVisible ? 'Hide section on resume' : 'Show section on resume') + '" class="w-7 h-7 rounded-md hover:bg-green-100 flex items-center justify-center text-xs ' + (isVisible ? 'text-emerald-600' : 'text-emerald-600/80') + '">' +
                '<i class="fa-solid ' + (isVisible ? 'fa-eye' : 'fa-eye-slash') + '"></i>' +
              '</button>'
            : '') +
          '<button type="button" data-collapse-sec="' + u.escapeHtml(key) + '" class="w-7 h-7 rounded-md hover:bg-green-100 flex items-center justify-center text-emerald-700 text-[11px]">' +
            '<i class="fa-solid ' + (isCollapsed ? 'fa-chevron-down' : 'fa-chevron-up') + '"></i>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<div class="p-3.5 ' + (isCollapsed ? 'hidden' : '') + '">' + bodyHtml + '</div>' +
    '</div>';
  }

  // ---------- TAB 1: CONTENT EDITOR ----------
  function renderContentTab() {
    const container = document.getElementById('tab-content-panel');
    if (!container) return;
    const dept = depts.getById(state.resume.department);
    const p = state.resume.personal;

    const getSecLabel = function (k) {
      return (state.resume.sectionTitles && state.resume.sectionTitles[k]) || dept.labels[k] || k;
    };

    const deptBar =
      '<div class="bg-white border border-green-200 rounded-xl p-3.5 mb-3.5">' +
        '<div class="flex items-center justify-between gap-2 mb-2 flex-wrap">' +
          '<div class="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">' +
            '<i class="fa-solid fa-layer-group text-emerald-600"></i> Department / Industry Preset' +
          '</div>' +
          '<div class="flex items-center gap-2">' +
            '<button type="button" id="btn-open-arrange" class="px-2 py-0.5 rounded-md bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-[10px] font-bold text-emerald-800 transition">' +
              '<i class="fa-solid fa-bars-staggered mr-1"></i>Arrange / Replace' +
            '</button>' +
            '<button type="button" id="btn-load-sample-inline" class="text-[11px] font-semibold text-emerald-600 hover:text-emerald-800 transition">' +
              '<i class="fa-solid fa-wand-magic-sparkles mr-1"></i>Sample Data' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<select id="editor-department-select" class="rc-select font-medium">' +
          depts.LIST.map(function (d) {
            return '<option value="' + u.escapeHtml(d.id) + '"' + (d.id === dept.id ? ' selected' : '') + '>' + u.escapeHtml(d.name) + '</option>';
          }).join('') +
        '</select>' +
        '<p class="text-[10px] text-emerald-700 mt-1.5">Updates headings, placeholders &amp; skill chips. Use <strong>Arrange / Replace</strong> to reorder or swap sections anytime.</p>' +
      '</div>';

    // Personal Details Card
    const fieldCls = function (k) { return 'rc-input' + (isFieldMissing(k) ? ' field-missing' : ''); };
    const missingHint = function (k) { return isFieldMissing(k) ? '<span class="text-amber-600 text-[9px] font-bold uppercase">Needed</span>' : ''; };

    const personalBody =
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
        '<div><label class="rc-label">Full Name ' + missingHint('fullName') + '</label>' +
          '<input data-personal="fullName" class="' + fieldCls('fullName') + '" value="' + u.escapeHtml(p.fullName) + '" placeholder="' + u.escapeHtml(dept.placeholders.fullName) + '" /></div>' +
        '<div><label class="rc-label">Target Job Title ' + missingHint('jobTitle') + '</label>' +
          '<input data-personal="jobTitle" class="' + fieldCls('jobTitle') + '" value="' + u.escapeHtml(p.jobTitle) + '" placeholder="' + u.escapeHtml(dept.placeholders.jobTitle) + '" /></div>' +
        '<div><label class="rc-label">Email ' + missingHint('email') + '</label>' +
          '<input data-personal="email" type="email" class="' + fieldCls('email') + '" value="' + u.escapeHtml(p.email) + '" placeholder="you@email.com" /></div>' +
        '<div><label class="rc-label">Phone ' + missingHint('phone') + '</label>' +
          '<input data-personal="phone" class="' + fieldCls('phone') + '" value="' + u.escapeHtml(p.phone) + '" placeholder="+91 98765 43210" /></div>' +
        '<div class="sm:col-span-2"><label class="rc-label">Location ' + missingHint('location') + '</label>' +
          '<input data-personal="location" class="' + fieldCls('location') + '" value="' + u.escapeHtml(p.location) + '" placeholder="City, State / Country" /></div>' +
        '<div><label class="rc-label">LinkedIn URL</label>' +
          '<input data-personal="linkedin" class="rc-input" value="' + u.escapeHtml(p.linkedin) + '" placeholder="linkedin.com/in/username" /></div>' +
        '<div><label class="rc-label">GitHub URL</label>' +
          '<input data-personal="github" class="rc-input" value="' + u.escapeHtml(p.github) + '" placeholder="github.com/username" /></div>' +
        '<div class="sm:col-span-2"><label class="rc-label">Portfolio / Website</label>' +
          '<input data-personal="portfolio" class="rc-input" value="' + u.escapeHtml(p.portfolio) + '" placeholder="yourportfolio.dev" /></div>' +
      '</div>';

    // Summary Card
    const summaryBody =
      '<textarea id="input-summary" spellcheck="true" rows="4" class="rc-textarea' + (isSectionMissing('summary') ? ' field-missing' : '') + '" placeholder="' + u.escapeHtml(dept.placeholders.summary) + '">' + u.escapeHtml(state.resume.summary) + '</textarea>';

    // Skills Card (Categorized ATS mode + Flat mode)
    const isGroupedSkills = state.resume.skillMode === 'grouped';
    const presetCats = dept.skillCategories || ['Frontend', 'Backend', 'Databases', 'Core Concepts', 'Tools'];
    if (!Array.isArray(state.resume.skillGroups)) state.resume.skillGroups = [];

    const existingCatNames = new Set(state.resume.skillGroups.map(function (g) { return String(g.category || '').toLowerCase(); }));
    const catChips = presetCats.filter(function (c) { return !existingCatNames.has(c.toLowerCase()); }).map(function (cat) {
      return '<button type="button" data-quick-cat="' + u.escapeHtml(cat) + '" class="px-2 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10px] font-semibold transition">+ ' + u.escapeHtml(cat) + '</button>';
    }).join('');

    const skillGroupsHtml = state.resume.skillGroups.map(function (grp, gIdx) {
      const itemsHtml = (grp.items || []).map(function (it, sIdx) {
        return '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-emerald-300 text-emerald-900 text-[10.5px] font-medium">' +
          u.escapeHtml(it) +
          '<button type="button" data-remove-cat-skill="' + gIdx + '" data-skill-idx="' + sIdx + '" class="hover:text-rose-600 transition"><i class="fa-solid fa-xmark text-[9px]"></i></button>' +
        '</span>';
      }).join('');
      return '<div class="bg-green-50 border border-green-200 rounded-lg p-2.5 mb-2.5 last:mb-0">' +
        '<div class="flex items-center gap-2 mb-2">' +
          '<input data-cat-title="' + gIdx + '" class="rc-input font-bold py-1 text-xs flex-1" value="' + u.escapeHtml(grp.category) + '" placeholder="Category (e.g. Frontend, Backend, DB)" />' +
          '<button type="button" data-remove-cat="' + gIdx + '" title="Remove entire category" class="px-2 py-1 rounded-md bg-white hover:bg-rose-100 border border-green-200 hover:border-rose-300 text-rose-600 text-[10px] font-semibold shrink-0 transition"><i class="fa-solid fa-trash-can mr-1"></i>Remove</button>' +
        '</div>' +
        (itemsHtml ? '<div class="flex flex-wrap gap-1.5 mb-2">' + itemsHtml + '</div>' : '<div class="text-[10px] text-emerald-600/80 mb-2">No skills in this category yet.</div>') +
        '<div class="flex gap-1.5">' +
          '<input data-cat-input="' + gIdx + '" class="rc-input py-1 text-[11px] flex-1" placeholder="Add skills (comma-separated) &amp; press Enter..." />' +
          '<button type="button" data-add-cat-skill="' + gIdx + '" class="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold shrink-0">Add</button>' +
        '</div>' +
      '</div>';
    }).join('');

    const skillTags = (state.resume.skills || []).map(function (sk, idx) {
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-medium">' +
        u.escapeHtml(sk) +
        '<button type="button" data-remove-skill="' + idx + '" class="hover:text-rose-700 transition"><i class="fa-solid fa-xmark text-[10px]"></i></button>' +
      '</span>';
    }).join('');
    const existingSet = new Set((state.resume.skills || []).map(function (s) { return s.toLowerCase(); }));
    const quickChips = dept.skillChips.filter(function (c) { return !existingSet.has(c.toLowerCase()); }).map(function (chip) {
      return '<button type="button" data-quick-skill="' + u.escapeHtml(chip) + '" class="px-2 py-0.5 rounded-full bg-green-100 hover:bg-emerald-200 hover:border-emerald-500/50 border border-green-300 text-emerald-800 text-[10px] font-medium transition">+ ' + u.escapeHtml(chip) + '</button>';
    }).join('');

    const skillsModeToggle =
      '<div class="flex items-center justify-between gap-2 mb-3 flex-wrap">' +
        '<div class="inline-flex bg-green-50 border border-green-200 rounded-lg p-0.5 text-[11px]">' +
          '<button type="button" data-skill-mode="grouped" class="px-2.5 py-1 rounded-md font-semibold transition ' + (isGroupedSkills ? 'bg-emerald-600 text-white shadow-sm' : 'text-emerald-800 hover:bg-green-100') + '">Categorized (ATS)</button>' +
          '<button type="button" data-skill-mode="flat" class="px-2.5 py-1 rounded-md font-semibold transition ' + (!isGroupedSkills ? 'bg-emerald-600 text-white shadow-sm' : 'text-emerald-800 hover:bg-green-100') + '">Flat List</button>' +
        '</div>' +
        '<span class="text-[10px] text-emerald-700">' + (isGroupedSkills ? 'Renders as <strong>Category: Skill 1, Skill 2</strong>' : 'Simple tags / comma list') + '</span>' +
      '</div>';

    const skillsBody = skillsModeToggle + (isGroupedSkills
      ? (skillGroupsHtml || '<div class="text-[11px] text-emerald-700 bg-green-50 border border-green-200 rounded-lg p-3 mb-2.5">No categories yet — add one below or click a preset chip!</div>') +
        '<button type="button" id="btn-add-skill-cat" class="mt-2 w-full py-1.5 rounded-lg border border-dashed border-emerald-400 hover:bg-emerald-50 text-xs font-bold text-emerald-700 transition"><i class="fa-solid fa-plus mr-1"></i>Add Custom Category</button>' +
        '<div class="pt-2.5 mt-2.5 border-t border-green-200/80">' +
          '<div class="text-[10px] font-semibold text-emerald-700 mb-1.5">Quick-Add Categories:</div>' +
          '<div class="flex flex-wrap gap-1.5">' + (catChips || '<span class="text-[10px] text-emerald-600">All preset categories added!</span>') + '</div>' +
        '</div>'
      : '<div class="flex gap-2 mb-2.5">' +
          '<input id="input-new-skill" class="rc-input flex-1" placeholder="Type skill (or comma-separated list) &amp; press Enter..." />' +
          '<button type="button" id="btn-add-skill" class="px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0">Add</button>' +
        '</div>' +
        (skillTags ? '<div class="flex flex-wrap gap-1.5 mb-3">' + skillTags + '</div>' : '<div class="text-[11px] text-emerald-600/80 mb-2">No skills added yet.</div>') +
        '<div class="pt-2.5 border-t border-green-200/80">' +
          '<div class="text-[10px] font-semibold text-emerald-700 mb-1.5">Quick-Add ' + u.escapeHtml(dept.shortName) + ' Chips:</div>' +
          '<div class="flex flex-wrap gap-1.5">' + (quickChips || '<span class="text-[10px] text-emerald-600">All preset chips added!</span>') + '</div>' +
        '</div>'
    );

    // Work Experience Card
    const expRows = (state.resume.experience || []).map(function (exp, i) {
      return '<div class="bg-emerald-950/35 border border-green-200 rounded-lg p-3 mb-2.5 last:mb-0">' +
        '<div class="flex items-center justify-between mb-2">' +
          '<span class="text-[11px] font-bold text-emerald-700">Experience #' + (i + 1) + '</span>' +
          '<button type="button" data-remove-exp="' + i + '" class="text-[11px] text-rose-600 hover:text-rose-700"><i class="fa-solid fa-trash-can mr-1"></i>Remove</button>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">' +
          '<input data-exp="' + i + '" data-field="title" class="rc-input" value="' + u.escapeHtml(exp.title) + '" placeholder="' + u.escapeHtml(dept.placeholders.expTitle) + '" />' +
          '<input data-exp="' + i + '" data-field="company" class="rc-input" value="' + u.escapeHtml(exp.company) + '" placeholder="' + u.escapeHtml(dept.placeholders.expCompany) + '" />' +
          '<input data-exp="' + i + '" data-field="location" class="rc-input" value="' + u.escapeHtml(exp.location) + '" placeholder="Location (e.g. Bengaluru, IN)" />' +
          '<div class="grid grid-cols-2 gap-1.5">' +
            '<input data-exp="' + i + '" data-field="startDate" class="rc-input" value="' + u.escapeHtml(exp.startDate) + '" placeholder="Start (Jan 2022)" />' +
            '<input data-exp="' + i + '" data-field="endDate" class="rc-input" value="' + u.escapeHtml(exp.endDate) + '" placeholder="End (Present)" />' +
          '</div>' +
        '</div>' +
        '<label class="rc-label">Impact Bullets <span class="text-[10px] font-normal text-emerald-600/80">One bullet per line</span></label>' +
        '<textarea data-exp-bullets="' + i + '" spellcheck="true" rows="3" class="rc-textarea" placeholder="Led migration reducing latency by 40%...&#10;Mentored 5 junior teammates...">' + u.escapeHtml((exp.bullets || []).join('\n')) + '</textarea>' +
      '</div>';
    }).join('');
    const expBody = expRows + '<button type="button" id="btn-add-exp" class="mt-2.5 w-full py-2 rounded-lg border border-dashed border-green-300 hover:border-emerald-600 hover:bg-emerald-50 text-xs font-semibold text-emerald-700 transition"><i class="fa-solid fa-plus mr-1.5"></i>Add Experience</button>';

    // Education Card
    const eduRows = (state.resume.education || []).map(function (ed, i) {
      return '<div class="bg-emerald-950/35 border border-green-200 rounded-lg p-3 mb-2.5 last:mb-0">' +
        '<div class="flex items-center justify-between mb-2">' +
          '<span class="text-[11px] font-bold text-emerald-700">Education #' + (i + 1) + '</span>' +
          '<button type="button" data-remove-edu="' + i + '" class="text-[11px] text-rose-600 hover:text-rose-700"><i class="fa-solid fa-trash-can mr-1"></i>Remove</button>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' +
          '<input data-edu="' + i + '" data-field="degree" class="rc-input sm:col-span-2" value="' + u.escapeHtml(ed.degree) + '" placeholder="Degree / Qualification (e.g. B.Tech CSE)" />' +
          '<input data-edu="' + i + '" data-field="institution" class="rc-input sm:col-span-2" value="' + u.escapeHtml(ed.institution) + '" placeholder="University / College / Board" />' +
          '<input data-edu="' + i + '" data-field="dateRange" class="rc-input" value="' + u.escapeHtml(ed.dateRange) + '" placeholder="2020 – 2024" />' +
          '<input data-edu="' + i + '" data-field="grade" class="rc-input" value="' + u.escapeHtml(ed.grade) + '" placeholder="CGPA: 8.5 / 10 or 88%" />' +
        '</div>' +
      '</div>';
    }).join('');
    const eduBody = eduRows + '<button type="button" id="btn-add-edu" class="mt-2.5 w-full py-2 rounded-lg border border-dashed border-green-300 hover:border-emerald-600 hover:bg-emerald-50 text-xs font-semibold text-emerald-700 transition"><i class="fa-solid fa-plus mr-1.5"></i>Add Education</button>';

    // Projects Card
    const projRows = (state.resume.projects || []).map(function (pr, i) {
      return '<div class="bg-emerald-950/35 border border-green-200 rounded-lg p-3 mb-2.5 last:mb-0">' +
        '<div class="flex items-center justify-between mb-2">' +
          '<span class="text-[11px] font-bold text-emerald-700">Project #' + (i + 1) + '</span>' +
          '<button type="button" data-remove-proj="' + i + '" class="text-[11px] text-rose-600 hover:text-rose-700"><i class="fa-solid fa-trash-can mr-1"></i>Remove</button>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">' +
          '<input data-proj="' + i + '" data-field="title" class="rc-input sm:col-span-2" value="' + u.escapeHtml(pr.title) + '" placeholder="' + u.escapeHtml(dept.placeholders.projName) + '" />' +
          '<input data-proj="' + i + '" data-field="tech" class="rc-input" value="' + u.escapeHtml(pr.tech) + '" placeholder="' + u.escapeHtml(dept.placeholders.projTech) + '" />' +
          '<input data-proj="' + i + '" data-field="date" class="rc-input" value="' + u.escapeHtml(pr.date) + '" placeholder="Year / Date" />' +
          '<input data-proj="' + i + '" data-field="link" class="rc-input sm:col-span-2" value="' + u.escapeHtml(pr.link) + '" placeholder="Live or GitHub URL (optional)" />' +
        '</div>' +
        '<label class="rc-label">Project Highlights <span class="text-[10px] font-normal text-emerald-600/80">One point/sentence per line (press Enter)</span></label>' +
        '<textarea data-proj="' + i + '" data-field="description" spellcheck="true" rows="3" class="rc-textarea" placeholder="Built X using Y serving 500+ users.&#10;Reduced load time by 40% via caching.">' + u.escapeHtml(pr.description) + '</textarea>' +
      '</div>';
    }).join('');
    const projBody = projRows + '<button type="button" id="btn-add-proj" class="mt-2.5 w-full py-2 rounded-lg border border-dashed border-green-300 hover:border-emerald-600 hover:bg-emerald-50 text-xs font-semibold text-emerald-700 transition"><i class="fa-solid fa-plus mr-1.5"></i>Add Project</button>';

    // Certifications & Licenses Card
    const certRows = (state.resume.certifications || []).map(function (c, i) {
      return '<div class="bg-emerald-950/35 border border-green-200 rounded-lg p-3 mb-2.5 last:mb-0">' +
        '<div class="flex items-center justify-between mb-2">' +
          '<span class="text-[11px] font-bold text-emerald-700">Certification #' + (i + 1) + '</span>' +
          '<button type="button" data-remove-cert="' + i + '" class="text-[11px] text-rose-600 hover:text-rose-700"><i class="fa-solid fa-trash-can mr-1"></i>Remove</button>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' +
          '<input data-cert="' + i + '" data-field="name" class="rc-input sm:col-span-2" value="' + u.escapeHtml(c.name) + '" placeholder="' + u.escapeHtml(dept.placeholders.certName) + '" />' +
          '<input data-cert="' + i + '" data-field="issuer" class="rc-input" value="' + u.escapeHtml(c.issuer) + '" placeholder="' + u.escapeHtml(dept.placeholders.certIssuer) + '" />' +
          '<input data-cert="' + i + '" data-field="year" class="rc-input" value="' + u.escapeHtml(c.year) + '" placeholder="Year / Validity (e.g. 2025)" />' +
          '<input data-cert="' + i + '" data-field="credential" class="rc-input" value="' + u.escapeHtml(c.credential) + '" placeholder="Credential ID or URL" />' +
          '<input data-cert="' + i + '" data-field="note" class="rc-input" value="' + u.escapeHtml(c.note) + '" placeholder="Optional short note" />' +
        '</div>' +
      '</div>';
    }).join('');
    const certBody = certRows + '<button type="button" id="btn-add-cert" class="mt-2.5 w-full py-2 rounded-lg border border-dashed border-green-300 hover:border-emerald-600 hover:bg-emerald-50 text-xs font-semibold text-emerald-700 transition"><i class="fa-solid fa-plus mr-1.5"></i>Add Certification / License</button>';

    // Languages Card
    const existingLangs = new Set((state.resume.languages || []).map(function (l) { return l.name.toLowerCase(); }));
    const langRows = (state.resume.languages || []).map(function (l, i) {
      return '<div class="flex items-center gap-2 mb-2">' +
        '<input data-lang="' + i + '" data-field="name" class="rc-input flex-1" value="' + u.escapeHtml(l.name) + '" placeholder="Language" />' +
        '<select data-lang="' + i + '" data-field="level" class="rc-select w-36">' +
          cfg.PROFICIENCY_LEVELS.map(function (lvl) {
            return '<option value="' + u.escapeHtml(lvl.value) + '"' + (l.level === lvl.value ? ' selected' : '') + '>' + u.escapeHtml(lvl.label) + '</option>';
          }).join('') +
        '</select>' +
        '<button type="button" data-remove-lang="' + i + '" class="w-8 h-8 rounded-lg bg-green-100 hover:bg-rose-100 text-emerald-700 hover:text-rose-700 flex items-center justify-center shrink-0"><i class="fa-solid fa-xmark text-xs"></i></button>' +
      '</div>';
    }).join('');
    const quickLangChips = cfg.QUICK_LANGUAGES.filter(function (name) { return !existingLangs.has(name.toLowerCase()); }).map(function (name) {
      return '<button type="button" data-quick-lang="' + u.escapeHtml(name) + '" class="px-2 py-0.5 rounded-full bg-green-100 hover:bg-emerald-200 border border-green-300 text-emerald-800 text-[10px] font-medium transition">+ ' + u.escapeHtml(name) + '</button>';
    }).join('');
    const langBody =
      langRows +
      '<button type="button" id="btn-add-lang" class="w-full py-1.5 mb-2.5 rounded-lg border border-dashed border-green-300 hover:border-emerald-600 text-xs font-semibold text-emerald-700 transition"><i class="fa-solid fa-plus mr-1"></i>Add Language</button>' +
      '<div class="pt-2 border-t border-green-200/80">' +
        '<div class="text-[10px] font-semibold text-emerald-700 mb-1.5">Quick-Add Languages:</div>' +
        '<div class="flex flex-wrap gap-1.5">' + (quickLangChips || '<span class="text-[10px] text-emerald-600">All quick languages added.</span>') + '</div>' +
      '</div>';

    // Custom Sections
    const customCards = (state.resume.customSections || []).map(function (cs, idx) {
      const vis = cs.visible !== false;
      return '<div class="bg-white border border-green-200 rounded-xl p-3.5">' +
        '<div class="flex items-center gap-2 mb-2.5">' +
          '<i class="fa-solid fa-folder-plus text-pink-600 text-xs"></i>' +
          '<input data-cs-title="' + idx + '" class="rc-input font-bold flex-1" value="' + u.escapeHtml(cs.title) + '" placeholder="Section Title (e.g. Awards, Publications)" />' +
          '<button type="button" data-cs-toggle="' + idx + '" title="' + (vis ? 'Hide' : 'Show') + '" class="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center ' + (vis ? 'text-emerald-600' : 'text-emerald-600/80') + '"><i class="fa-solid ' + (vis ? 'fa-eye' : 'fa-eye-slash') + ' text-xs"></i></button>' +
          '<button type="button" data-cs-remove="' + idx + '" class="w-8 h-8 rounded-lg bg-green-100 hover:bg-rose-100 text-rose-600 flex items-center justify-center"><i class="fa-solid fa-trash-can text-xs"></i></button>' +
        '</div>' +
        '<label class="rc-label">Entries / Bullets <span class="text-[10px] font-normal text-emerald-600/80">One per line</span></label>' +
        '<textarea data-cs-items="' + idx + '" spellcheck="true" rows="3" class="rc-textarea" placeholder="Awarded Best Innovation Prize (2025)&#10;Published article on...">' + u.escapeHtml((cs.items || []).join('\n')) + '</textarea>' +
      '</div>';
    }).join('');

    const cardMap = {
      summary: sectionCard('summary', getSecLabel('summary'), 'fa-align-left', summaryBody, { hasToggle: true, canReorder: true, missing: isSectionMissing('summary') }),
      skills: sectionCard('skills', getSecLabel('skills'), 'fa-bolt', skillsBody, { hasToggle: true, canReorder: true, badge: String((state.resume.skills || []).length), missing: isSectionMissing('skills') }),
      experience: sectionCard('experience', getSecLabel('experience'), 'fa-briefcase', expBody, { hasToggle: true, canReorder: true, badge: String((state.resume.experience || []).length), missing: isSectionMissing('experience') }),
      education: sectionCard('education', getSecLabel('education'), 'fa-graduation-cap', eduBody, { hasToggle: true, canReorder: true, badge: String((state.resume.education || []).length), missing: isSectionMissing('education') }),
      projects: sectionCard('projects', getSecLabel('projects'), 'fa-diagram-project', projBody, { hasToggle: true, canReorder: true, badge: String((state.resume.projects || []).length), missing: isSectionMissing('projects') }),
      certifications: sectionCard('certifications', getSecLabel('certifications'), 'fa-certificate', certBody, { hasToggle: true, canReorder: true, badge: String((state.resume.certifications || []).length), missing: isSectionMissing('certifications') }),
      languages: sectionCard('languages', getSecLabel('languages'), 'fa-language', langBody, { hasToggle: true, canReorder: true, badge: String((state.resume.languages || []).length), missing: isSectionMissing('languages') })
    };
    const orderedKeys = tpls.getOrderedSectionKeys(state.resume);
    const orderedCardsHtml = orderedKeys.map(function (k) {
      if (cardMap[k]) return cardMap[k];
      const idx = (state.resume.customSections || []).findIndex(function (c) { return c.id === k; });
      if (idx === -1) return '';
      const cs = state.resume.customSections[idx];
      const vis = cs.visible !== false;
      return '<div id="sec-card-' + u.escapeHtml(cs.id) + '" class="bg-white border border-green-200 rounded-xl p-3.5">' +
        '<div class="flex items-center gap-1.5 mb-2.5">' +
          '<i class="fa-solid fa-folder-plus text-pink-600 text-xs"></i>' +
          '<input data-cs-title="' + idx + '" class="rc-input font-bold flex-1" value="' + u.escapeHtml(cs.title) + '" placeholder="Section Title (e.g. Awards, Publications)" />' +
          '<button type="button" data-move-sec="' + u.escapeHtml(cs.id) + '" data-dir="-1" title="Move up" class="w-7 h-7 rounded-md hover:bg-green-100 text-emerald-700 flex items-center justify-center"><i class="fa-solid fa-arrow-up text-[10px]"></i></button>' +
          '<button type="button" data-move-sec="' + u.escapeHtml(cs.id) + '" data-dir="1" title="Move down" class="w-7 h-7 rounded-md hover:bg-green-100 text-emerald-700 flex items-center justify-center"><i class="fa-solid fa-arrow-down text-[10px]"></i></button>' +
          '<button type="button" data-cs-toggle="' + idx + '" title="' + (vis ? 'Hide' : 'Show') + '" class="w-7 h-7 rounded-md bg-green-100 flex items-center justify-center ' + (vis ? 'text-emerald-600' : 'text-emerald-600/80') + '"><i class="fa-solid ' + (vis ? 'fa-eye' : 'fa-eye-slash') + ' text-xs"></i></button>' +
          '<button type="button" data-cs-remove="' + idx + '" class="w-7 h-7 rounded-md bg-green-100 hover:bg-rose-100 text-rose-600 flex items-center justify-center"><i class="fa-solid fa-trash-can text-xs"></i></button>' +
        '</div>' +
        '<label class="rc-label">Entries / Bullets <span class="text-[10px] font-normal text-emerald-600/80">One per line</span></label>' +
        '<textarea data-cs-items="' + idx + '" spellcheck="true" rows="3" class="rc-textarea" placeholder="Awarded Best Innovation Prize (2025)&#10;Published article on...">' + u.escapeHtml((cs.items || []).join('\n')) + '</textarea>' +
      '</div>';
    }).join('');

    container.innerHTML =
      '<div class="space-y-3.5">' +
        deptBar +
        sectionCard('personal', 'Personal Details', 'fa-id-card', personalBody, { missing: isFieldMissing('fullName') || isFieldMissing('email') }) +
        orderedCardsHtml +
        '<button type="button" id="btn-add-custom-section" class="w-full py-2.5 rounded-xl border border-dashed border-green-300 hover:border-pink-500/70 hover:bg-pink-100 text-xs font-bold text-pink-700 transition">' +
          '<i class="fa-solid fa-plus-circle mr-1.5"></i> Add Custom Section (Awards, Publications, Volunteer...)' +
        '</button>' +
      '</div>';

    // Clean bright mint surface for nested entry cards (instead of modal backdrop tint)
    container.querySelectorAll('.bg-emerald-950\\/35').forEach(function (el) {
      el.classList.remove('bg-emerald-950/35');
      el.classList.add('bg-green-50');
    });

    bindContentEvents(container);
  }

  function bindContentEvents(root) {
    // Department preset select
    const deptSel = document.getElementById('editor-department-select');
    if (deptSel) {
      deptSel.addEventListener('change', function (e) {
        switchDepartment(e.target.value);
      });
    }

    const arrangeBtn = document.getElementById('btn-open-arrange');
    if (arrangeBtn) {
      arrangeBtn.addEventListener('click', openArrangeModal);
    }

    root.querySelectorAll('[data-move-sec]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        moveSection(btn.getAttribute('data-move-sec'), Number(btn.getAttribute('data-dir')));
      });
    });

    const sampleBtn = document.getElementById('btn-load-sample-inline');
    if (sampleBtn) {
      sampleBtn.addEventListener('click', loadDepartmentSample);
    }

    // Collapse & visibility toggles
    root.querySelectorAll('[data-collapse-sec]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const k = btn.getAttribute('data-collapse-sec');
        state.collapsedSections[k] = !state.collapsedSections[k];
        renderContentTab();
      });
    });

    root.querySelectorAll('[data-toggle-vis]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const k = btn.getAttribute('data-toggle-vis');
        state.resume.visibility[k] = state.resume.visibility[k] === false ? true : false;
        saveResume();
        renderContentTab();
        renderPreview();
      });
    });

    // Personal inputs
    root.querySelectorAll('[data-personal]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        const key = inp.getAttribute('data-personal');
        state.resume.personal[key] = inp.value;
        if (inp.value.trim()) inp.classList.remove('field-missing');
        saveResume();
        renderAutofillBanner();
        debouncedPreview();
      });
    });

    // Summary
    const sumEl = document.getElementById('input-summary');
    if (sumEl) {
      sumEl.addEventListener('input', function () {
        state.resume.summary = sumEl.value;
        if (sumEl.value.trim()) sumEl.classList.remove('field-missing');
        saveResume();
        renderAutofillBanner();
        debouncedPreview();
      });
    }

    // Skills mode toggle & category bindings
    function syncFlatFromGroups() {
      const flat = [];
      const seen = new Set();
      (state.resume.skillGroups || []).forEach(function (g) {
        (g.items || []).forEach(function (it) {
          const clean = String(it || '').trim();
          if (clean && !seen.has(clean.toLowerCase())) {
            flat.push(clean);
            seen.add(clean.toLowerCase());
          }
        });
      });
      state.resume.skills = flat;
    }

    root.querySelectorAll('[data-skill-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const nextMode = btn.getAttribute('data-skill-mode');
        if (nextMode === 'grouped' && (!state.resume.skillGroups || !state.resume.skillGroups.length)) {
          const deptObj = depts.getById(state.resume.department);
          const defaultCat = (deptObj.skillCategories && deptObj.skillCategories[0]) || 'Core Skills';
          state.resume.skillGroups = [{
            id: u.uid('sg'),
            category: defaultCat,
            items: (state.resume.skills || []).slice()
          }];
        } else if (nextMode === 'flat' && state.resume.skillMode === 'grouped') {
          syncFlatFromGroups();
        }
        state.resume.skillMode = nextMode;
        saveResume();
        renderContentTab();
        renderPreview();
      });
    });

    const addCatBtn = document.getElementById('btn-add-skill-cat');
    if (addCatBtn) {
      addCatBtn.addEventListener('click', function () {
        state.resume.skillGroups = state.resume.skillGroups || [];
        state.resume.skillGroups.push({ id: u.uid('sg'), category: '', items: [] });
        saveResume();
        renderContentTab();
      });
    }

    root.querySelectorAll('[data-quick-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.resume.skillGroups = state.resume.skillGroups || [];
        state.resume.skillGroups.push({ id: u.uid('sg'), category: btn.getAttribute('data-quick-cat'), items: [] });
        saveResume();
        renderContentTab();
      });
    });

    root.querySelectorAll('[data-cat-title]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        const gIdx = Number(inp.getAttribute('data-cat-title'));
        state.resume.skillGroups[gIdx].category = inp.value;
        saveResume();
        debouncedPreview();
      });
    });

    root.querySelectorAll('[data-remove-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const gIdx = Number(btn.getAttribute('data-remove-cat'));
        const removed = state.resume.skillGroups.splice(gIdx, 1)[0];
        syncFlatFromGroups();
        saveResume();
        renderAutofillBanner();
        renderContentTab();
        renderPreview();
        if (removed && removed.category) {
          u.toast('Removed category "' + removed.category + '"', 'info', 2000);
        }
      });
    });

    const addSkillsToCategory = function (gIdx) {
      const inp = root.querySelector('[data-cat-input="' + gIdx + '"]');
      if (!inp) return;
      const val = inp.value.trim();
      if (!val) return;
      const grp = state.resume.skillGroups[gIdx];
      grp.items = grp.items || [];
      const existing = new Set(grp.items.map(function (s) { return s.toLowerCase(); }));
      u.splitRespectingParens(val, ',').forEach(function (sk) {
        const clean = sk.trim();
        if (clean && !existing.has(clean.toLowerCase())) {
          grp.items.push(clean);
          existing.add(clean.toLowerCase());
        }
      });
      syncFlatFromGroups();
      inp.value = '';
      saveResume();
      renderAutofillBanner();
      renderContentTab();
      renderPreview();
    };

    root.querySelectorAll('[data-add-cat-skill]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        addSkillsToCategory(Number(btn.getAttribute('data-add-cat-skill')));
      });
    });
    root.querySelectorAll('[data-cat-input]').forEach(function (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          addSkillsToCategory(Number(inp.getAttribute('data-cat-input')));
        }
      });
    });
    root.querySelectorAll('[data-remove-cat-skill]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const gIdx = Number(btn.getAttribute('data-remove-cat-skill'));
        const sIdx = Number(btn.getAttribute('data-skill-idx'));
        state.resume.skillGroups[gIdx].items.splice(sIdx, 1);
        syncFlatFromGroups();
        saveResume();
        renderAutofillBanner();
        renderContentTab();
        renderPreview();
      });
    });

    // Flat skills add/remove/chips
    const addSkillFromInput = function () {
      const inp = document.getElementById('input-new-skill');
      if (!inp) return;
      const val = inp.value.trim();
      if (!val) return;
      const parts = u.splitRespectingParens(val, ',');
      const existing = new Set(state.resume.skills.map(function (s) { return s.toLowerCase(); }));
      parts.forEach(function (sk) {
        if (sk && !existing.has(sk.toLowerCase())) {
          state.resume.skills.push(sk);
          existing.add(sk.toLowerCase());
        }
      });
      inp.value = '';
      saveResume();
      renderAutofillBanner();
      renderContentTab();
      renderPreview();
    };
    const skillBtn = document.getElementById('btn-add-skill');
    if (skillBtn) skillBtn.addEventListener('click', addSkillFromInput);
    const skillInp = document.getElementById('input-new-skill');
    if (skillInp) {
      skillInp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          addSkillFromInput();
        }
      });
    }
    root.querySelectorAll('[data-remove-skill]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.resume.skills.splice(Number(btn.getAttribute('data-remove-skill')), 1);
        saveResume();
        renderAutofillBanner();
        renderContentTab();
        renderPreview();
      });
    });
    root.querySelectorAll('[data-quick-skill]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const chip = btn.getAttribute('data-quick-skill');
        state.resume.skills.push(chip);
        saveResume();
        renderAutofillBanner();
        renderContentTab();
        renderPreview();
      });
    });

    // Experience bindings
    const addExp = document.getElementById('btn-add-exp');
    if (addExp) {
      addExp.addEventListener('click', function () {
        state.resume.experience.push({ id: u.uid('exp'), title: '', company: '', location: '', startDate: '', endDate: '', bullets: [''] });
        saveResume();
        renderContentTab();
        renderPreview();
      });
    }
    root.querySelectorAll('[data-remove-exp]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.resume.experience.splice(Number(btn.getAttribute('data-remove-exp')), 1);
        saveResume();
        renderAutofillBanner();
        renderContentTab();
        renderPreview();
      });
    });
    root.querySelectorAll('[data-exp]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        const idx = Number(inp.getAttribute('data-exp'));
        const field = inp.getAttribute('data-field');
        state.resume.experience[idx][field] = inp.value;
        saveResume();
        debouncedPreview();
      });
    });
    root.querySelectorAll('[data-exp-bullets]').forEach(function (ta) {
      ta.addEventListener('input', function () {
        const idx = Number(ta.getAttribute('data-exp-bullets'));
        state.resume.experience[idx].bullets = ta.value.split('\n');
        saveResume();
        debouncedPreview();
      });
    });

    // Education bindings
    const addEdu = document.getElementById('btn-add-edu');
    if (addEdu) {
      addEdu.addEventListener('click', function () {
        state.resume.education.push({ id: u.uid('edu'), degree: '', institution: '', location: '', dateRange: '', grade: '' });
        saveResume();
        renderContentTab();
        renderPreview();
      });
    }
    root.querySelectorAll('[data-remove-edu]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.resume.education.splice(Number(btn.getAttribute('data-remove-edu')), 1);
        saveResume();
        renderAutofillBanner();
        renderContentTab();
        renderPreview();
      });
    });
    root.querySelectorAll('[data-edu]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        state.resume.education[Number(inp.getAttribute('data-edu'))][inp.getAttribute('data-field')] = inp.value;
        saveResume();
        debouncedPreview();
      });
    });

    // Projects bindings
    const addProj = document.getElementById('btn-add-proj');
    if (addProj) {
      addProj.addEventListener('click', function () {
        state.resume.projects.push({ id: u.uid('prj'), title: '', tech: '', date: '', link: '', description: '' });
        saveResume();
        renderContentTab();
        renderPreview();
      });
    }
    root.querySelectorAll('[data-remove-proj]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.resume.projects.splice(Number(btn.getAttribute('data-remove-proj')), 1);
        saveResume();
        renderAutofillBanner();
        renderContentTab();
        renderPreview();
      });
    });
    root.querySelectorAll('[data-proj]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        state.resume.projects[Number(inp.getAttribute('data-proj'))][inp.getAttribute('data-field')] = inp.value;
        saveResume();
        debouncedPreview();
      });
    });

    // Certifications bindings
    const addCert = document.getElementById('btn-add-cert');
    if (addCert) {
      addCert.addEventListener('click', function () {
        state.resume.certifications.push({ id: u.uid('cert'), name: '', issuer: '', year: '', credential: '', note: '' });
        saveResume();
        renderContentTab();
        renderPreview();
      });
    }
    root.querySelectorAll('[data-remove-cert]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.resume.certifications.splice(Number(btn.getAttribute('data-remove-cert')), 1);
        saveResume();
        renderAutofillBanner();
        renderContentTab();
        renderPreview();
      });
    });
    root.querySelectorAll('[data-cert]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        state.resume.certifications[Number(inp.getAttribute('data-cert'))][inp.getAttribute('data-field')] = inp.value;
        saveResume();
        debouncedPreview();
      });
    });

    // Languages bindings
    const addLang = document.getElementById('btn-add-lang');
    if (addLang) {
      addLang.addEventListener('click', function () {
        state.resume.languages.push({ id: u.uid('lang'), name: '', level: 'Professional' });
        saveResume();
        renderContentTab();
        renderPreview();
      });
    }
    root.querySelectorAll('[data-quick-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.resume.languages.push({ id: u.uid('lang'), name: btn.getAttribute('data-quick-lang'), level: 'Fluent' });
        saveResume();
        renderAutofillBanner();
        renderContentTab();
        renderPreview();
      });
    });
    root.querySelectorAll('[data-remove-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.resume.languages.splice(Number(btn.getAttribute('data-remove-lang')), 1);
        saveResume();
        renderAutofillBanner();
        renderContentTab();
        renderPreview();
      });
    });
    root.querySelectorAll('[data-lang]').forEach(function (el) {
      const evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, function () {
        state.resume.languages[Number(el.getAttribute('data-lang'))][el.getAttribute('data-field')] = el.value;
        saveResume();
        debouncedPreview();
      });
    });

    // Custom sections
    const addCs = document.getElementById('btn-add-custom-section');
    if (addCs) {
      addCs.addEventListener('click', function () {
        state.resume.customSections.push({
          id: u.uid('cs'),
          title: 'Awards & Achievements',
          visible: true,
          items: ['']
        });
        saveResume();
        renderContentTab();
        renderPreview();
      });
    }
    root.querySelectorAll('[data-cs-title]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        state.resume.customSections[Number(inp.getAttribute('data-cs-title'))].title = inp.value;
        saveResume();
        debouncedPreview();
      });
    });
    root.querySelectorAll('[data-cs-items]').forEach(function (ta) {
      ta.addEventListener('input', function () {
        state.resume.customSections[Number(ta.getAttribute('data-cs-items'))].items = ta.value.split('\n');
        saveResume();
        debouncedPreview();
      });
    });
    root.querySelectorAll('[data-cs-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const cs = state.resume.customSections[Number(btn.getAttribute('data-cs-toggle'))];
        cs.visible = cs.visible === false ? true : false;
        saveResume();
        renderContentTab();
        renderPreview();
      });
    });
    root.querySelectorAll('[data-cs-remove]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.resume.customSections.splice(Number(btn.getAttribute('data-cs-remove')), 1);
        saveResume();
        renderContentTab();
        renderPreview();
      });
    });
  }

  // ---------- TAB 2: SMART AUTO-FILL PARSER ----------
  function renderImportTab() {
    const container = document.getElementById('tab-import-panel');
    if (!container) return;

    container.innerHTML =
      '<div class="space-y-4">' +
        '<div id="resume-dropzone" class="border-2 border-dashed border-green-300 hover:border-emerald-600 rounded-2xl bg-green-50/90 p-7 text-center transition cursor-pointer">' +
          '<div class="w-12 h-12 mx-auto rounded-xl bg-emerald-100 border border-emerald-300 flex items-center justify-center mb-3">' +
            '<i class="fa-solid fa-cloud-arrow-up text-emerald-600 text-xl"></i>' +
          '</div>' +
          '<h3 class="text-sm font-bold text-emerald-950 mb-1">Upload Your Old Resume to Auto-Fill</h3>' +
          '<p class="text-xs text-emerald-700 mb-3">Drag &amp; drop a <strong class="text-emerald-900">.PDF</strong>, <strong class="text-emerald-900">.DOCX</strong>, or <strong class="text-emerald-900">.TXT</strong> file — 100% client-side, free &amp; private.</p>' +
          '<div class="flex items-center justify-center gap-2 flex-wrap">' +
            '<label for="input-resume-file" class="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shadow-lg transition">' +
              '<i class="fa-solid fa-folder-open mr-1.5"></i>Browse File' +
            '</label>' +
            '<button type="button" id="btn-open-paste-modal" class="px-4 py-2 rounded-lg bg-green-100 hover:bg-green-200 border border-green-300 text-emerald-900 text-xs font-semibold transition">' +
              '<i class="fa-solid fa-paste mr-1.5 text-amber-600"></i>Paste Resume Text' +
            '</button>' +
          '</div>' +
          '<div class="mt-3.5 inline-flex items-center bg-green-50 border border-green-200 rounded-lg p-0.5 text-[11px]">' +
            '<button type="button" data-import-mode="replace" class="px-2.5 py-1 rounded-md font-semibold transition ' + (state.importMode !== 'merge' ? 'bg-emerald-600 text-white shadow-sm' : 'text-emerald-800 hover:bg-green-100') + '">Replace All</button>' +
            '<button type="button" data-import-mode="merge" class="px-2.5 py-1 rounded-md font-semibold transition ' + (state.importMode === 'merge' ? 'bg-emerald-600 text-white shadow-sm' : 'text-emerald-800 hover:bg-green-100') + '">Replace Only Detected Sections</button>' +
          '</div>' +
          '<input id="input-resume-file" type="file" accept=".pdf,.docx,.txt,.jpg,.jpeg,.png,.webp,application/pdf,text/plain,image/png,image/jpeg,image/webp,application/vnd.openxmlformats-officedocument.wordprocessingml.document" class="hidden" />' +
        '</div>' +

        '<div id="parser-progress" class="hidden bg-emerald-50 border border-emerald-300 rounded-xl p-3.5 text-xs text-emerald-800 flex items-center gap-2.5">' +
          '<i class="fa-solid fa-spinner fa-spin"></i><span id="parser-progress-text">Extracting &amp; parsing resume with strict ATS rules...</span>' +
        '</div>' +

        '<div class="bg-white border border-green-200 rounded-xl p-4">' +
          '<h4 class="text-xs font-bold text-emerald-900 mb-2.5 flex items-center gap-2"><i class="fa-solid fa-shield-check text-emerald-600"></i>Strict ATS Parsing Rules Built-In</h4>' +
          '<ul class="space-y-2 text-[11px] text-emerald-700">' +
            '<li class="flex gap-2"><i class="fa-solid fa-check text-emerald-600 mt-0.5"></i><span><strong class="text-emerald-900">Scanned PDF &amp; Image OCR:</strong> Automatically runs browser OCR on scanned PDFs &amp; JPG/PNG photos (including dark-sidebar inversion).</span></li>' +
            '<li class="flex gap-2"><i class="fa-solid fa-check text-emerald-600 mt-0.5"></i><span><strong class="text-emerald-900">Zero False Headers:</strong> Wrapped lowercase words (like <code>languages.</code> inside a project bullet) never break sections.</span></li>' +
            '<li class="flex gap-2"><i class="fa-solid fa-check text-emerald-600 mt-0.5"></i><span><strong class="text-emerald-900">Parenthesis-Aware Inline Fields:</strong> Cleanly extracts <code>English (Fluent - Voice, Chat &amp; Email)</code> &amp; <code>Cert Name (Issuer, 2026)</code> inside <em>ADDITIONAL INFORMATION</em>.</span></li>' +
            '<li class="flex gap-2"><i class="fa-solid fa-check text-emerald-600 mt-0.5"></i><span><strong class="text-emerald-900">Spoken Language Validator:</strong> Filters out programming languages, shift availability, and personal notes.</span></li>' +
            '<li class="flex gap-2"><i class="fa-solid fa-check text-emerald-600 mt-0.5"></i><span><strong class="text-emerald-900">Flexible Date Ranges:</strong> Handles <code>2022-2026</code>, <code>06/2025-08/2025</code>, and <code>Jan 2022 – Present</code>.</span></li>' +
            '<li class="flex gap-2"><i class="fa-solid fa-check text-emerald-600 mt-0.5"></i><span><strong class="text-emerald-900">Smart Highlighting:</strong> Unfilled fields glow amber with an <em>Auto-filled X/Y sections</em> banner.</span></li>' +
          '</ul>' +
        '</div>' +

        '<div class="bg-green-50/80 border border-green-200 rounded-xl p-3.5 flex items-center justify-between gap-2">' +
          '<div class="text-[11px] text-emerald-700"><strong class="text-emerald-900">Try the parser right now:</strong> Test with a tricky ATS resume containing wrapped text &amp; inline metadata.</div>' +
          '<button type="button" id="btn-run-demo-parse" class="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-800 text-[11px] font-bold shrink-0 transition">Test Parser</button>' +
        '</div>' +
      '</div>';

    const dropzone = document.getElementById('resume-dropzone');
    const fileInput = document.getElementById('input-resume-file');
    const pasteBtn = document.getElementById('btn-open-paste-modal');
    const demoParseBtn = document.getElementById('btn-run-demo-parse');

    if (pasteBtn) {
      pasteBtn.addEventListener('click', function () {
        document.getElementById('paste-modal').classList.remove('hidden');
      });
    }
    if (demoParseBtn) {
      demoParseBtn.addEventListener('click', function () {
        applyParsedText(getAtsTestSampleText(), 'ATS Test Sample');
      });
    }
    container.querySelectorAll('[data-import-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.importMode = btn.getAttribute('data-import-mode');
        renderImportTab();
      });
    });
    if (fileInput) {
      fileInput.addEventListener('change', function (e) {
        if (e.target.files && e.target.files[0]) {
          handleFileUpload(e.target.files[0]);
          e.target.value = '';
        }
      });
    }
    if (dropzone) {
      dropzone.addEventListener('click', function (e) {
        if (e.target.closest('button') || e.target.closest('label') || e.target.tagName === 'INPUT') return;
        if (fileInput) fileInput.click();
      });
      ['dragenter', 'dragover'].forEach(function (ev) {
        dropzone.addEventListener(ev, function (e) {
          e.preventDefault();
          dropzone.classList.add('rc-dropzone-active');
        });
      });
      ['dragleave', 'drop'].forEach(function (ev) {
        dropzone.addEventListener(ev, function (e) {
          e.preventDefault();
          dropzone.classList.remove('rc-dropzone-active');
        });
      });
      dropzone.addEventListener('drop', function (e) {
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
          handleFileUpload(e.dataTransfer.files[0]);
        }
      });
    }
  }

  function getAtsTestSampleText() {
    return [
      'ROHIT DESHPANDE',
      'Senior Operations & Analytics Specialist',
      'rohit.deshpande@workmail.in | +91 98220 11234 | Pune, Maharashtra',
      'linkedin.com/in/rohit-deshpande | github.com/rohitdeshpande',
      '',
      'PROFESSIONAL SUMMARY',
      'Detail-focused analyst with 4+ years building customer support dashboards and automated reporting workflows across SaaS teams.',
      '',
      'TECHNICAL SKILLS',
      'Analytics: SQL, Power BI, Tableau | Programming Languages: Python, JavaScript | Tools: Excel, Jira, HubSpot',
      '',
      'WORK EXPERIENCE',
      'Senior Analytics Associate | BrightDesk Cloud | Jan 2022 – Present',
      '• Built automated SLA dashboards tracking 14,000+ monthly tickets across voice, chat, and email queues.',
      '• Collaborated with product squads to automate triage workflows across English and regional support',
      'languages.',
      '',
      'Business Analyst Intern | FinPulse Labs | 06/2025-08/2025',
      '• Reduced manual spreadsheet reconciliation time by 60% using SQL views.',
      '',
      'EDUCATION',
      'B.Tech in Information Technology | MIT World Peace University | 2022-2026',
      'CGPA: 8.4 / 10',
      '',
      'ADDITIONAL INFORMATION',
      'Languages: English (Fluent - Voice, Chat & Email), Hindi (Native), Marathi (Professional)',
      'Certifications: Google Data Analytics (Google, 2026), Lean Six Sigma Yellow Belt (ASQ, 2024)',
      'Availability: Immediate joining, open to rotational shifts and relocation.'
    ].join('\n');
  }

  async function handleFileUpload(file) {
    const progress = document.getElementById('parser-progress');
    const progText = document.getElementById('parser-progress-text');
    if (progress) progress.classList.remove('hidden');
    if (progText) progText.textContent = 'Extracting & parsing resume with strict ATS rules...';
    try {
      const text = await parser.extractTextFromFile(file, function (msg) {
        if (progText && msg) progText.textContent = msg;
      });
      if (!text || !text.trim()) {
        u.toast('Could not extract text from this file. Try uploading a sharper scan or use Paste Resume Text.', 'warning', 4500);
        return;
      }
      applyParsedText(text, file.name);
    } catch (err) {
      u.toast(err.message || 'Could not parse file.', 'error', 4500);
    } finally {
      if (progress) progress.classList.add('hidden');
    }
  }

  function applyParsedText(rawText, sourceLabel) {
    const res = parser.parseResumeText(rawText, state.resume.department);
    const keepPhoto = state.resume.personal.photo;
    const keepPhotoVis = state.resume.personal.photoVisible;
    const keepPhotoShape = state.resume.personal.photoShape;

    if (state.importMode === 'merge') {
      const incoming = res.data;
      Object.keys(incoming.personal).forEach(function (k) {
        if (incoming.personal[k]) state.resume.personal[k] = incoming.personal[k];
      });
      if (incoming.summary && incoming.summary.trim()) state.resume.summary = incoming.summary;
      if (incoming.skills && incoming.skills.length) {
        state.resume.skills = incoming.skills;
        state.resume.skillGroups = incoming.skillGroups || [];
        state.resume.skillMode = incoming.skillMode || 'flat';
      }
      if (incoming.experience && incoming.experience.length) state.resume.experience = incoming.experience;
      if (incoming.education && incoming.education.length) state.resume.education = incoming.education;
      if (incoming.projects && incoming.projects.length) state.resume.projects = incoming.projects;
      if (incoming.certifications && incoming.certifications.length) state.resume.certifications = incoming.certifications;
      if (incoming.languages && incoming.languages.length) state.resume.languages = incoming.languages;
      if (incoming.customSections && incoming.customSections.length) {
        incoming.customSections.forEach(function (newCs) {
          const existingIdx = state.resume.customSections.findIndex(function (oldCs) {
            return String(oldCs.title || '').toLowerCase() === String(newCs.title || '').toLowerCase();
          });
          if (existingIdx !== -1) state.resume.customSections[existingIdx] = newCs;
          else state.resume.customSections.push(newCs);
        });
      }
      if (incoming.sectionOrder && incoming.sectionOrder.length) {
        state.resume.sectionOrder = tpls.getOrderedSectionKeys(state.resume);
      }
    } else {
      state.resume = res.data;
    }

    state.resume.personal.photo = keepPhoto || '';
    state.resume.personal.photoVisible = keepPhotoVis !== false;
    state.resume.personal.photoShape = keepPhotoShape || 'circle';

    let autoMultiMsg = '';
    if (res.report.detectedPages >= 2) {
      state.design.autoFitOnePage = false;
      saveDesign();
      autoMultiMsg = ' Multi-Page mode ON (' + res.report.detectedPages + ' pages detected).';
    }

    state.missingHighlight = {
      report: res.report
    };

    saveResume();
    renderAutofillBanner();
    switchTab('content');
    renderPreview();

    const customMsg = res.report.customSectionCount > 0 ? (' + ' + res.report.customSectionCount + ' custom ATS section' + (res.report.customSectionCount > 1 ? 's' : '')) : '';
    u.toast('Auto-filled ' + res.report.filledCount + '/' + res.report.totalCount + ' sections' + customMsg + ' from ' + (sourceLabel || 'resume') + '.' + autoMultiMsg, 'success', 4800);
  }

  // ---------- TAB 3: 8 TEMPLATES GALLERY ----------
  function templateThumbnailSvg(id, accent) {
    const a = accent || '#16a34a';
    switch (id) {
      case 'modern-split':
        return '<div class="w-full h-full flex bg-white"><div class="w-[34%] h-full bg-green-100 border-r border-green-200 p-1.5 flex flex-col items-center gap-1"><div class="w-5 h-5 rounded-full bg-emerald-500/40 mt-0.5"></div><div class="w-full h-1 bg-emerald-800/60 rounded"></div><div class="w-4/5 h-1 bg-emerald-700/35 rounded mt-1"></div><div class="w-full h-1 bg-emerald-700/25 rounded"></div><div class="w-full h-1.5 rounded mt-2" style="background:' + a + '"></div></div><div class="flex-1 p-2 space-y-1.5"><div class="w-1/2 h-1.5 rounded" style="background:' + a + '"></div><div class="w-full h-1 bg-green-200 rounded"></div><div class="w-5/6 h-1 bg-green-200 rounded"></div><div class="w-2/3 h-1.5 rounded mt-2" style="background:' + a + '"></div><div class="w-full h-1 bg-green-200 rounded"></div><div class="w-4/5 h-1 bg-green-200 rounded"></div></div></div>';
      case 'creative-banner':
        return '<div class="w-full h-full flex flex-col bg-white"><div class="h-[28%] w-full flex items-center gap-1.5 px-2" style="background:' + a + '"><div class="w-5 h-5 rounded-full bg-white/35 shrink-0"></div><div class="flex-1 space-y-1"><div class="w-2/3 h-1.5 bg-white rounded"></div><div class="w-1/2 h-1 bg-white/60 rounded"></div></div></div><div class="flex-1 flex p-2 gap-1.5"><div class="flex-1 space-y-1"><div class="w-1/2 h-1 rounded" style="background:' + a + '"></div><div class="w-full h-1 bg-green-200 rounded"></div><div class="w-5/6 h-1 bg-green-200 rounded"></div><div class="w-full h-1 bg-green-200 rounded mt-1"></div></div><div class="w-[32%] border-l border-green-200 pl-1.5 space-y-1"><div class="w-full h-1 rounded" style="background:' + a + '"></div><div class="w-4/5 h-1 bg-green-200 rounded"></div><div class="w-full h-1 bg-green-200 rounded"></div></div></div></div>';
      case 'corporate-right':
        return '<div class="w-full h-full flex bg-white"><div class="flex-1 p-2 space-y-1.5"><div class="w-3/4 h-2 bg-green-100 rounded"></div><div class="w-1/2 h-1 rounded" style="background:' + a + '"></div><div class="w-full h-px my-1" style="background:' + a + '"></div><div class="w-full h-1 bg-green-200 rounded"></div><div class="w-5/6 h-1 bg-green-200 rounded"></div><div class="w-full h-1 bg-green-200 rounded"></div></div><div class="w-[33%] h-full bg-green-50 border-l border-green-200 p-1.5 flex flex-col items-center gap-1"><div class="w-5 h-5 rounded-md bg-green-300 mt-0.5"></div><div class="w-full h-1 rounded mt-1" style="background:' + a + '"></div><div class="w-full h-1 bg-green-300 rounded"></div><div class="w-4/5 h-1 bg-green-300 rounded"></div></div></div>';
      case 'elegant-portrait':
        return '<div class="w-full h-full flex flex-col bg-white p-2"><div class="flex items-center justify-between pb-1.5 mb-1.5 border-b-2" style="border-color:' + a + '"><div class="flex-1 space-y-1"><div class="w-3/4 h-2 bg-white rounded"></div><div class="w-1/2 h-1 rounded" style="background:' + a + '"></div></div><div class="w-6 h-6 rounded-md bg-green-200 border shrink-0" style="border-color:' + a + '"></div></div><div class="space-y-1 flex-1"><div class="w-full h-1 bg-green-200 rounded"></div><div class="w-5/6 h-1 bg-green-200 rounded"></div><div class="grid grid-cols-2 gap-1.5 pt-1"><div class="h-6 bg-green-50 rounded"></div><div class="h-6 bg-green-50 rounded"></div></div></div></div>';
      case 'classic-ats':
        return '<div class="w-full h-full flex flex-col bg-white p-2.5"><div class="flex flex-col items-center pb-1.5 mb-1.5 border-b border-green-200 gap-0.5"><div class="w-2/3 h-2 bg-white rounded"></div><div class="w-1/2 h-1 bg-slate-400 rounded"></div></div><div class="space-y-1.5"><div class="w-1/3 h-1 bg-green-100 rounded"></div><div class="w-full h-1 bg-green-200 rounded"></div><div class="w-5/6 h-1 bg-green-200 rounded"></div><div class="w-1/3 h-1 bg-green-100 rounded mt-1"></div><div class="w-full h-1 bg-green-200 rounded"></div></div></div>';
      case 'executive-serif':
        return '<div class="w-full h-full flex flex-col bg-white p-2.5"><div class="w-8 h-1 rounded-full mx-auto mb-1" style="background:' + a + '"></div><div class="flex flex-col items-center pb-1.5 mb-1.5 border-b border-green-300 gap-0.5"><div class="w-3/4 h-2 bg-white rounded"></div><div class="w-1/2 h-1 rounded" style="background:' + a + '"></div></div><div class="w-1/3 h-1 rounded mx-auto mb-1" style="background:' + a + '"></div><div class="w-full h-1 bg-green-200 rounded mb-1"></div><div class="w-5/6 h-1 bg-green-200 rounded"></div></div>';
      case 'minimalist-clean':
        return '<div class="w-full h-full flex flex-col bg-white p-2.5"><div class="pl-1.5 mb-2 border-l-2 space-y-1" style="border-color:' + a + '"><div class="w-2/3 h-2 bg-white rounded"></div><div class="w-1/2 h-1 rounded" style="background:' + a + '"></div></div><div class="space-y-1.5"><div class="w-1/3 h-1 pl-1 border-l-2 bg-green-200" style="border-color:' + a + '"></div><div class="w-full h-1 bg-green-200 rounded"></div><div class="w-4/5 h-1 bg-green-200 rounded"></div><div class="w-full h-1 bg-green-200 rounded"></div></div></div>';
      default:
        return '<div class="w-full h-full flex flex-col bg-white p-2"><div class="flex justify-between pb-1 mb-1.5 border-b-2" style="border-color:' + a + '"><div class="w-1/2 space-y-1"><div class="w-full h-2 bg-white rounded"></div><div class="w-3/4 h-1 rounded" style="background:' + a + '"></div></div><div class="w-1/3 space-y-1"><div class="w-full h-1 bg-green-300 rounded"></div><div class="w-full h-1 bg-green-300 rounded"></div></div></div><div class="space-y-1"><div class="flex gap-1"><div class="w-6 h-2 rounded" style="background:' + a + ';opacity:0.25"></div><div class="w-7 h-2 rounded" style="background:' + a + ';opacity:0.25"></div></div><div class="w-full h-1 bg-green-200 rounded"></div><div class="w-5/6 h-1 bg-green-200 rounded"></div><div class="grid grid-cols-2 gap-1 pt-1"><div class="h-5 bg-green-50 rounded"></div><div class="h-5 bg-green-50 rounded"></div></div></div></div>';
    }
  }

  function hasMeaningfulResumeData(r) {
    if (!r) return false;
    const hasName = Boolean(r.personal && r.personal.fullName && r.personal.fullName.trim());
    const hasBody = Boolean(
      (r.summary && r.summary.trim()) ||
      (r.experience && r.experience.length) ||
      (r.education && r.education.length) ||
      (r.projects && r.projects.length) ||
      (r.skills && r.skills.length) ||
      (r.skillGroups && r.skillGroups.length)
    );
    return hasName && hasBody;
  }

  function scaleTemplateThumbnails() {
    document.querySelectorAll('.rc-tpl-thumb-stage').forEach(function (stage) {
      const scaler = stage.querySelector('.rc-tpl-thumb-scaler');
      if (!scaler) return;
      const w = stage.clientWidth;
      if (w <= 0) return;
      const s = w / 794;
      scaler.style.transform = 'scale(' + s.toFixed(4) + ')';
    });
  }

  function renderTemplatesTab() {
    const container = document.getElementById('tab-templates-panel');
    if (!container) return;

    const filterBtns = [
      { id: 'all', label: 'All (8)' },
      { id: 'photo', label: 'With Photo (4)' },
      { id: 'ats', label: 'ATS No-Photo (4)' }
    ].map(function (f) {
      const active = state.templateFilter === f.id;
      return '<button type="button" data-tpl-filter="' + f.id + '" class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition ' +
        (active ? 'bg-emerald-600 border-emerald-600 text-white shadow' : 'bg-white border-green-200 text-emerald-700 hover:text-emerald-900') + '">' + f.label + '</button>';
    }).join('');

    // Always fill gallery cards with real data (user's data if present, else department sample — never blank!)
    const deptSample = depts.getById(state.resume.department).sample;
    const usingUser = hasMeaningfulResumeData(state.resume);
    const thumbData = usingUser ? state.resume : deptSample;
    const thumbDesign = {
      accent: state.design.accent,
      font: state.design.font,
      density: 'compact'
    };

    const filtered = tpls.LIST.filter(function (t) {
      return state.templateFilter === 'all' || t.category === state.templateFilter;
    });

    const cards = filtered.map(function (t) {
      const active = state.design.templateId === t.id;
      const badgeCls = t.hasPhoto
        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
        : 'bg-green-100 text-emerald-800 border border-green-300';
      return '<button type="button" data-select-tpl="' + t.id + '" class="min-w-0 w-full text-left group bg-white border rounded-xl overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md ' +
        (active ? 'border-emerald-600 ring-2 ring-emerald-500/30' : 'border-green-200 hover:border-emerald-400') + '">' +
        '<div class="p-2 bg-green-100/75 border-b border-green-200 relative">' +
          '<div class="rc-tpl-thumb-stage">' +
            '<div class="rc-tpl-thumb-scaler">' + tpls.render(t.id, thumbData, thumbDesign) + '</div>' +
          '</div>' +
          (active ? '<span class="absolute top-3 right-3 w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center shadow-md z-10"><i class="fa-solid fa-check"></i></span>' : '') +
        '</div>' +
        '<div class="p-2.5 min-w-0">' +
          '<div class="flex items-center justify-between gap-1.5 mb-0.5 min-w-0">' +
            '<span class="text-xs font-bold text-emerald-950 truncate">' + u.escapeHtml(t.name) + '</span>' +
            '<span class="text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ' + badgeCls + '">' + (t.hasPhoto ? 'Photo' : 'ATS') + '</span>' +
          '</div>' +
          '<p class="text-[10px] text-emerald-700 leading-snug line-clamp-2">' + u.escapeHtml(t.description) + '</p>' +
        '</div>' +
      '</button>';
    }).join('');

    container.innerHTML =
      '<div class="space-y-3.5 min-w-0">' +
        '<div class="flex items-center justify-between gap-2 flex-wrap">' +
          '<div class="flex items-center gap-1.5 flex-wrap">' + filterBtns + '</div>' +
          '<span class="text-[10px] font-medium text-emerald-700 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">' +
            (usingUser ? 'Showing your data' : 'Showing sample data') +
          '</span>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">' + cards + '</div>' +
        '<p class="text-[11px] text-emerald-700 bg-green-50/90 border border-green-200 rounded-xl p-3">' +
          '<i class="fa-solid fa-circle-info text-emerald-600 mr-1.5"></i>' +
          'Visual <strong class="text-emerald-900">With Photo</strong> templates render language proficiency progress bars. <strong class="text-emerald-900">ATS No-Photo</strong> templates render clean scannable badges.' +
        '</p>' +
      '</div>';

    // Fit scaled mini A4 resumes cleanly inside each card
    requestAnimationFrame(scaleTemplateThumbnails);
    setTimeout(scaleTemplateThumbnails, 80);

    container.querySelectorAll('[data-tpl-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.templateFilter = btn.getAttribute('data-tpl-filter');
        renderTemplatesTab();
      });
    });
    container.querySelectorAll('[data-select-tpl]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.design.templateId = btn.getAttribute('data-select-tpl');
        saveDesign();
        renderTemplatesTab();
        renderPreview();
      });
    });
  }

  // ---------- TAB 4: DESIGN & PROFILE PHOTO ----------
  function renderDesignTab() {
    const container = document.getElementById('tab-design-panel');
    if (!container) return;
    const p = state.resume.personal;

    const swatches = cfg.ACCENT_SWATCHES.map(function (sw) {
      const active = state.design.accent.toLowerCase() === sw.hex.toLowerCase();
      return '<button type="button" data-accent="' + sw.hex + '" title="' + sw.name + '" class="w-8 h-8 rounded-full border-2 transition hover:scale-110 ' +
        (active ? 'border-white ring-2 ring-emerald-500/50 scale-105' : 'border-green-300') + '" style="background:' + sw.hex + '"></button>';
    }).join('');

    const fontBtns = cfg.FONTS.map(function (f) {
      const active = state.design.font === f.id;
      return '<button type="button" data-font="' + f.id + '" class="p-2.5 rounded-xl border text-left transition ' +
        (active ? 'bg-emerald-100 border-emerald-600 text-emerald-950' : 'bg-green-50 border-green-200 text-emerald-800 hover:border-green-400') + '">' +
        '<div class="text-sm font-bold" style="font-family:' + f.family + ';">' + u.escapeHtml(f.label) + '</div>' +
        '<div class="text-[10px] text-emerald-700">' + u.escapeHtml(f.style) + '</div>' +
      '</button>';
    }).join('');

    const densityBtns = cfg.DENSITIES.map(function (d) {
      const active = state.design.density === d.id;
      return '<button type="button" data-density="' + d.id + '" class="flex-1 py-2 rounded-lg border text-xs font-semibold transition ' +
        (active ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-green-50 border-green-200 text-emerald-800 hover:border-green-400') + '">' + u.escapeHtml(d.label) + '</button>';
    }).join('');

    const shapes = [
      { id: 'circle', label: 'Circle', cls: 'rounded-full' },
      { id: 'rounded', label: 'Rounded', cls: 'rounded-xl' },
      { id: 'square', label: 'Sharp', cls: 'rounded-none' }
    ].map(function (s) {
      const active = (p.photoShape || 'circle') === s.id;
      return '<button type="button" data-photo-shape="' + s.id + '" class="flex-1 py-2 rounded-lg border text-xs font-semibold transition flex items-center justify-center gap-1.5 ' +
        (active ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-green-50 border-green-200 text-emerald-800 hover:border-green-400') + '">' +
        '<span class="w-3.5 h-3.5 border-2 border-current inline-block ' + s.cls + '"></span>' + s.label +
      '</button>';
    }).join('');

    const previewAvatar = p.photo
      ? '<img src="' + p.photo + '" alt="Profile" class="w-16 h-16 object-cover border-2 border-emerald-600 ' + (p.photoShape === 'square' ? 'rounded-none' : (p.photoShape === 'rounded' ? 'rounded-xl' : 'rounded-full')) + '" />'
      : '<div class="w-16 h-16 flex items-center justify-center font-extrabold text-lg text-white border-2 border-emerald-400 ' + (p.photoShape === 'square' ? 'rounded-none' : (p.photoShape === 'rounded' ? 'rounded-xl' : 'rounded-full')) + '" style="background:' + state.design.accent + ';">' + u.escapeHtml(u.getInitials(p.fullName)) + '</div>';

    container.innerHTML =
      '<div class="space-y-4">' +
        // Profile Photo Card
        '<div class="bg-white border border-green-200 rounded-xl p-4">' +
          '<h3 class="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-3"><i class="fa-solid fa-camera text-emerald-600 mr-1.5"></i>Profile Photo Controls</h3>' +
          '<div class="flex items-center gap-4 mb-3.5">' +
            previewAvatar +
            '<div class="space-y-2 flex-1">' +
              '<div class="flex items-center gap-2 flex-wrap">' +
                '<label for="input-photo-upload" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition">' +
                  '<i class="fa-solid fa-upload mr-1.5"></i>Upload Photo' +
                '</label>' +
                (p.photo ? '<button type="button" id="btn-remove-photo" class="px-3 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 border border-rose-300 text-rose-700 text-xs font-semibold">Remove</button>' : '') +
              '</div>' +
              '<input id="input-photo-upload" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" />' +
              '<p class="text-[10px] text-emerald-700">JPG, PNG, or WebP. Automatically falls back to your clean initials avatar.</p>' +
            '</div>' +
          '</div>' +
          '<div class="mb-3">' +
            '<label class="rc-label">Frame Shape</label>' +
            '<div class="flex flex-wrap gap-2">' + shapes + '</div>' +
          '</div>' +
          '<label class="inline-flex items-center gap-2 cursor-pointer select-none">' +
            '<input id="toggle-photo-visible" type="checkbox" class="sr-only peer"' + (p.photoVisible !== false ? ' checked' : '') + ' />' +
            '<div class="relative w-9 h-5 bg-green-200 rounded-full peer peer-checked:bg-emerald-600 transition-colors after:content-[\'\'] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-4"></div>' +
            '<span class="text-xs text-emerald-900 font-medium">Show Photo / Avatar on Photo Templates</span>' +
          '</label>' +
        '</div>' +

        // Accent Color
        '<div class="bg-white border border-green-200 rounded-xl p-4">' +
          '<h3 class="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-3"><i class="fa-solid fa-droplet text-pink-600 mr-1.5"></i>Accent Color</h3>' +
          '<div class="flex items-center gap-2 flex-wrap mb-3">' + swatches + '</div>' +
          '<div class="flex items-center gap-2.5">' +
            '<input id="input-accent-picker" type="color" value="' + u.escapeHtml(state.design.accent) + '" class="w-9 h-9 rounded-lg border border-green-300 bg-transparent cursor-pointer" />' +
            '<input id="input-accent-hex" class="rc-input w-28 font-mono uppercase" value="' + u.escapeHtml(state.design.accent) + '" />' +
            '<span class="text-[11px] text-emerald-700">Custom brand color</span>' +
          '</div>' +
        '</div>' +

        // Typography
        '<div class="bg-white border border-green-200 rounded-xl p-4">' +
          '<h3 class="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-3"><i class="fa-solid fa-font text-sky-600 mr-1.5"></i>Typography (4 Fonts)</h3>' +
          '<div class="grid grid-cols-2 gap-2.5">' + fontBtns + '</div>' +
        '</div>' +

        // Spacing Density
        '<div class="bg-white border border-green-200 rounded-xl p-4">' +
          '<h3 class="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-3"><i class="fa-solid fa-arrows-up-down text-emerald-600 mr-1.5"></i>Spacing Density</h3>' +
          '<div class="flex flex-wrap gap-2">' + densityBtns + '</div>' +
        '</div>' +
      '</div>';

    // Bind events
    const photoInput = document.getElementById('input-photo-upload');
    if (photoInput) {
      photoInput.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        handlePhotoUpload(file);
        e.target.value = '';
      });
    }
    const rmPhoto = document.getElementById('btn-remove-photo');
    if (rmPhoto) {
      rmPhoto.addEventListener('click', function () {
        state.resume.personal.photo = '';
        saveResume();
        renderDesignTab();
        renderPreview();
      });
    }
    const visToggle = document.getElementById('toggle-photo-visible');
    if (visToggle) {
      visToggle.addEventListener('change', function (e) {
        state.resume.personal.photoVisible = e.target.checked;
        saveResume();
        renderPreview();
      });
    }
    container.querySelectorAll('[data-photo-shape]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.resume.personal.photoShape = btn.getAttribute('data-photo-shape');
        saveResume();
        renderDesignTab();
        renderPreview();
      });
    });
    container.querySelectorAll('[data-accent]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.design.accent = btn.getAttribute('data-accent');
        saveDesign();
        renderDesignTab();
        renderPreview();
      });
    });
    const picker = document.getElementById('input-accent-picker');
    if (picker) {
      picker.addEventListener('input', function (e) {
        state.design.accent = e.target.value;
        const hexInp = document.getElementById('input-accent-hex');
        if (hexInp) hexInp.value = e.target.value;
        saveDesign();
        debouncedPreview();
      });
    }
    const hexInp = document.getElementById('input-accent-hex');
    if (hexInp) {
      hexInp.addEventListener('input', function (e) {
        if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) {
          state.design.accent = e.target.value;
          saveDesign();
          debouncedPreview();
        }
      });
    }
    container.querySelectorAll('[data-font]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.design.font = btn.getAttribute('data-font');
        saveDesign();
        renderDesignTab();
        renderPreview();
      });
    });
    container.querySelectorAll('[data-density]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.design.density = btn.getAttribute('data-density');
        saveDesign();
        renderDesignTab();
        renderPreview();
      });
    });
  }

  function handlePhotoUpload(file) {
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      u.toast('Please upload a JPG, PNG, or WebP image.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = function (e) {
      // Compress via canvas so Base64 stays lightweight for localStorage & PDF
      const img = new Image();
      img.onload = function () {
        const max = 420;
        let w = img.width;
        let h = img.height;
        if (w > max || h > max) {
          if (w > h) { h = Math.round(h * max / w); w = max; }
          else { w = Math.round(w * max / h); h = max; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        state.resume.personal.photo = canvas.toDataURL('image/jpeg', 0.88);
        state.resume.personal.photoVisible = true;
        saveResume();
        renderDesignTab();
        renderPreview();
        u.toast('Profile photo updated!', 'success');
      };
      img.onerror = function () {
        u.toast('Could not decode image file.', 'error');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ---------- Department Switching & Sample Data ----------
  function switchDepartment(deptId) {
    const dept = depts.getById(deptId);
    state.resume.department = dept.id;
    state.design.accent = dept.accent;
    saveResume();
    saveDesign();
    renderHeaderDeptSelect();
    if (state.activeTab === 'content') renderContentTab();
    if (state.activeTab === 'design') renderDesignTab();
    renderPreview();
    u.toast('Switched preset to ' + dept.name, 'info');
  }

  function loadDepartmentSample() {
    const dept = depts.getById(state.resume.department);
    const keepPhoto = state.resume.personal.photo;
    state.resume = u.deepClone(dept.sample);
    state.resume.personal.photo = keepPhoto || '';
    state.resume.visibility = depts.emptyResume(dept.id).visibility;
    state.design.accent = dept.accent;
    state.missingHighlight = null;
    saveResume();
    saveDesign();
    renderAutofillBanner();
    renderHeaderDeptSelect();
    switchTab('content');
    renderPreview();
    u.toast('Loaded sample resume for ' + dept.shortName, 'success');
  }

  function loadThreePageSample() {
    if (!depts.SAMPLE_3PAGE) return;
    const keepPhoto = state.resume.personal.photo;
    state.resume = u.deepClone(depts.SAMPLE_3PAGE);
    state.resume.personal.photo = keepPhoto || '';
    state.resume.visibility = depts.emptyResume('it').visibility;
    state.design.autoFitOnePage = false;
    state.design.density = 'standard';
    state.design.accent = '#16a34a';
    state.missingHighlight = null;
    if (state.rawAtsView) toggleRawAtsView();
    saveResume();
    saveDesign();
    renderAutofillBanner();
    renderHeaderDeptSelect();
    switchTab('content');
    renderPreview();
    u.toast('Loaded 3-Page Senior Architect sample (Multi-Page Mode ON)!', 'success', 3800);
  }

  // ---------- Direct A4 PDF Export (html2pdf.js 1:1 Clone) ----------
  function handleBlockedExport() {
    const user = auth.getCurrentUser();
    if (!user) {
      openAuthModal('signin', 'Sign in free to claim 1 Free PDF download (with subtle AwsmResume footer) — or unlock clean PDFs from ₹19.');
    } else {
      openPricingModal();
    }
  }

  function downloadFreeBrandedPdf() {
    if (!auth.canUseFreeBrandedPdf()) {
      handleBlockedExport();
      return;
    }
    if (!(global.RC.pdf && global.RC.pdf.isAvailable())) {
      u.toast('PDF engine is loading. Please try again in a moment.', 'warning');
      return;
    }
    const filename = u.slugifyFilename(state.resume.personal.fullName || 'AwsmResume');
    try {
      const result = global.RC.pdf.generateAndSave(
        state.design.templateId,
        state.resume,
        state.design,
        filename,
        { brandedFooter: true }
      );
      auth.recordFreeBrandedDownload();
      updateAuthUI();
      const modal = document.getElementById('pricing-modal');
      if (modal) modal.classList.add('hidden');
      const pgTxt = result.pages > 1 ? (' (' + result.pages + ' pages)') : ' (1 page)';
      u.toast('Free PDF downloaded' + pgTxt + '! Remove the tiny footer anytime from ₹19.', 'success', 4800);
    } catch (err) {
      u.toast('PDF generation failed: ' + (err && err.message ? err.message : 'Please try again.'), 'error', 4500);
    }
  }

  async function downloadPdf() {
    if (!auth.canDownloadPdf()) {
      handleBlockedExport();
      return;
    }

    const filename = u.slugifyFilename(state.resume.personal.fullName || 'AwsmResume');
    const btn = document.getElementById('btn-download-pdf');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span class="hidden sm:inline">Generating...</span>';
    }

    try {
      // PRIMARY: Native vector jsPDF — 100% text-selectable, ATS-scannable & REAL clickable links!
      if (global.RC.pdf && global.RC.pdf.isAvailable()) {
        const result = global.RC.pdf.generateAndSave(
          state.design.templateId,
          state.resume,
          state.design,
          filename
        );
        auth.recordDownload();
        updateAuthUI();
        const pgTxt = result.pages > 1 ? (' (' + result.pages + ' pages)') : ' (1 page)';
        u.toast('Downloaded selectable PDF' + pgTxt + ': ' + filename, 'success', 4000);
        return;
      }

      throw new Error('PDF engine (jsPDF) failed to load. Check internet connection and refresh.');
    } catch (err) {
      console.error('PDF Export Error:', err);
      const msg = (err && err.message) ? ('PDF failed: ' + err.message) : 'PDF generation failed. Please try again.';
      u.toast(msg, 'error', 5000);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  }

  // ---------- Workspace Utilities ----------
  function saveJsonBackup() {
    const payload = {
      app: cfg.APP_NAME,
      version: cfg.VERSION,
      exportedAt: new Date().toISOString(),
      resume: state.resume,
      design: state.design
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (state.resume.personal.fullName || 'AwsmResume').replace(/\s+/g, '_') + '_backup.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    u.toast('JSON backup saved!', 'success');
  }

  function loadJsonBackup(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const parsed = JSON.parse(String(e.target.result || '{}'));
        if (parsed.resume && parsed.resume.personal) {
          state.resume = parsed.resume;
          if (parsed.design) state.design = Object.assign({}, state.design, parsed.design);
          saveResume();
          saveDesign();
          state.missingHighlight = null;
          renderAutofillBanner();
          renderHeaderDeptSelect();
          switchTab('content');
          renderPreview();
          u.toast('JSON backup restored!', 'success');
        } else {
          u.toast('Invalid AwsmResume JSON backup file.', 'error');
        }
      } catch (err) {
        u.toast('Could not read JSON file.', 'error');
      }
    };
    reader.readAsText(file);
  }

  async function exportSourceZip() {
    if (!global.JSZip) {
      u.toast('JSZip failed to load.', 'error');
      return;
    }
    const zip = new global.JSZip();
    const files = [
      'index.html', 'builder.html', 'admin.html', '404.html', 'README.md', '.env.example', '.gitignore',
      'netlify.toml', 'vercel.json', 'robots.txt', 'sitemap.xml', 'site.webmanifest', 'sw.js',
      'pages/privacy.html', 'pages/terms.html', 'pages/refund.html',
      'assets/icons/favicon.svg', 'assets/images/og-banner.svg',
      'docs/ARCHITECTURE.md',
      'src/styles/styles.css', 'src/styles/landing.css',
      'src/js/core/config.js', 'src/js/core/utils.js',
      'src/js/data/departments.js',
      'src/js/features/parser.js', 'src/js/features/templates.js',
      'src/js/features/pdf-export.js', 'src/js/features/spellcheck.js', 'src/js/features/ats-suite.js',
      'src/js/services/notifications.js', 'src/js/services/i18n.js', 'src/js/services/auth.js', 'src/js/services/firebase-sync.js', 'src/js/services/security.js',
      'src/js/services/admin.js', 'src/js/services/pwa.js',
      'src/js/pages/landing.js', 'src/js/app.js',
      'backend/firestore.rules',
      'backend/api/create-order.js', 'backend/api/verify-payment.js',
      'backend/api/razorpay-webhook.js'
    ];
    let fetched = 0;
    for (let i = 0; i < files.length; i++) {
      try {
        const res = await fetch(files[i]);
        if (res.ok) {
          zip.file(files[i], await res.text());
          fetched++;
        }
      } catch (err) {}
    }
    if (fetched === 0) {
      u.toast('Serve over HTTP (Live Server / Netlify / Vercel) to package project source files.', 'warning', 4500);
      return;
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'AwsmResume-Source.zip';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    u.toast('Packaged ' + fetched + ' project files into AwsmResume-Source.zip!', 'success');
  }

  // ---------- Auth Modal ----------
  function openAuthModal(mode, hint) {
    state.authModalMode = mode || 'signin';
    state.authModalHint = hint || '';
    renderAuthModal();
    document.getElementById('auth-modal').classList.remove('hidden');
  }

  function renderAuthModal() {
    const body = document.getElementById('auth-modal-body');
    const titleEl = document.getElementById('auth-modal-title');
    const subEl = document.getElementById('auth-modal-subtitle');
    if (!body) return;

    const user = auth.getCurrentUser();
    if (user) {
      const st = auth.getStatusLabel(user);
      const myPending = auth.getUserPendingPayments(user.id);
      const pendingNotice = myPending.length
        ? '<div class="bg-amber-50 border border-amber-300 rounded-xl p-3 mb-3.5 text-xs text-amber-900">' +
            '<div class="font-bold flex items-center gap-1.5"><i class="fa-solid fa-clock text-amber-600"></i>Payment Pending Verification (' + myPending.length + ')</div>' +
            '<div class="text-[11px] text-amber-800 mt-1">Order <code>' + u.escapeHtml(myPending[0].orderId || myPending[0].id) + '</code> • UTR: <code class="font-bold">' + u.escapeHtml(myPending[0].utr || '') + '</code> (' + u.escapeHtml(myPending[0].planName) + '). Admin will verify &amp; unlock shortly.</div>' +
          '</div>'
        : '';
      titleEl.textContent = 'Your Account';
      subEl.textContent = 'Manage your session and subscription status.';
      body.innerHTML =
        pendingNotice +
        '<div class="bg-green-50 border border-green-200 rounded-xl p-4 mb-3.5 flex items-center gap-3">' +
          '<div class="w-11 h-11 rounded-full bg-emerald-600 flex items-center justify-center font-extrabold text-sm text-white shrink-0">' + u.escapeHtml(u.getInitials(user.name)) + '</div>' +
          '<div class="min-w-0 flex-1">' +
            '<div class="font-bold text-sm text-emerald-950 truncate">' + u.escapeHtml(user.name) + '</div>' +
            '<div class="text-xs text-emerald-700 truncate">' + u.escapeHtml(user.email) + '</div>' +
            '<div class="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">' + u.escapeHtml(st.text) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="bg-emerald-50 border border-emerald-300 rounded-xl p-3 mb-3.5">' +
          '<label class="rc-label mb-1.5"><span class="flex items-center gap-1.5 font-bold text-emerald-900"><i class="fa-solid fa-ticket text-emerald-600"></i>Apply Coupon / Access Token</span><span class="text-[10px] font-semibold text-emerald-700">1 Resume Only</span></label>' +
          '<div class="flex gap-2">' +
            '<input id="acc-token-input" class="rc-input font-mono uppercase text-xs py-1.5 flex-1" placeholder="e.g. WELCOME-1PDF" />' +
            '<button type="button" id="btn-acc-apply-token" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0">Apply</button>' +
          '</div>' +
          '<div id="acc-token-msg" class="hidden text-[11px] mt-1.5 font-medium"></div>' +
        '</div>' +
        '<div class="grid grid-cols-2 gap-2.5 mb-4">' +
          '<div class="bg-green-50 border border-green-200 rounded-lg p-3"><div class="text-[10px] text-emerald-700">Downloads</div><div class="text-lg font-extrabold text-emerald-950">' + Number(user.downloads || 0) + '</div></div>' +
          '<div class="bg-green-50 border border-green-200 rounded-lg p-3"><div class="text-[10px] text-emerald-700">PDF Credits</div><div class="text-lg font-extrabold text-emerald-950">' + (user.role === 'admin' || auth.isSubscriptionActive(user) ? '∞' : Number(user.credits || 0)) + '</div></div>' +
        '</div>' +
        '<div class="flex flex-col gap-2">' +
          (!auth.isSubscriptionActive(user) && user.role !== 'admin'
            ? '<button type="button" id="btn-acc-upgrade" class="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition"><i class="fa-solid fa-crown mr-1.5"></i>Upgrade to Pro</button>'
            : '') +
          (user.role === 'admin'
            ? '<button type="button" id="btn-acc-admin" class="w-full py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition"><i class="fa-solid fa-gauge-high mr-1.5"></i>Open Admin Dashboard</button>'
            : '') +
          (global.RC.notify
            ? '<button type="button" id="btn-acc-notify" class="w-full py-2 rounded-lg ' +
                (global.RC.notify.getPermission() === 'granted' ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-white hover:bg-green-50 border-green-300 text-emerald-900') +
                ' border text-xs font-semibold transition"><i class="fa-solid fa-bell mr-1.5 ' +
                (global.RC.notify.getPermission() === 'granted' ? 'text-emerald-600' : 'text-amber-600') +
                '"></i>' + (global.RC.notify.getPermission() === 'granted' ? 'Payment Alerts ON ✓' : 'Enable Payment Alerts') + '</button>'
            : '') +
          '<button type="button" id="btn-acc-logout" class="w-full py-2 rounded-lg bg-green-100 hover:bg-rose-100 border border-green-300 hover:border-rose-300 text-xs font-semibold text-emerald-900 transition"><i class="fa-solid fa-right-from-bracket mr-1.5"></i>Sign Out</button>' +
        '</div>';

      const applyAccTok = document.getElementById('btn-acc-apply-token');
      if (applyAccTok) {
        applyAccTok.addEventListener('click', function () {
          const inp = document.getElementById('acc-token-input');
          const msg = document.getElementById('acc-token-msg');
          const res = auth.redeemToken(inp ? inp.value : '');
          if (!res.ok) {
            msg.className = 'text-[11px] mt-1.5 font-medium text-rose-600';
            msg.textContent = res.error;
            msg.classList.remove('hidden');
            return;
          }
          u.toast('Token applied! Unlocked ' + res.benefit + '.', 'success', 4200);
          renderAuthModal();
          updateAuthUI();
        });
      }
      const upBtn = document.getElementById('btn-acc-upgrade');
      if (upBtn) upBtn.addEventListener('click', function () {
        document.getElementById('auth-modal').classList.add('hidden');
        openPricingModal();
      });
      const adBtn = document.getElementById('btn-acc-admin');
      if (adBtn) adBtn.addEventListener('click', function () {
        document.getElementById('auth-modal').classList.add('hidden');
        global.location.href = 'admin.html';
      });
      const accNotifyBtn = document.getElementById('btn-acc-notify');
      if (accNotifyBtn && global.RC.notify) {
        accNotifyBtn.addEventListener('click', async function () {
          if (global.RC.notify.getPermission() === 'granted') {
            global.RC.notify.send({ title: 'Payment Alerts ON ✓', body: 'We will notify you instantly when your payment is approved.', kind: 'success', url: 'builder.html' });
            return;
          }
          const res = await global.RC.notify.requestPermission();
          if (res.ok) global.RC.notify.send({ title: 'Payment Alerts Enabled!', body: 'You will get notified as soon as Admin approves your payment.', kind: 'success', url: 'builder.html' });
          else if (res.error) u.toast(res.error, 'warning', 4500);
          renderAuthModal();
        });
      }
      document.getElementById('btn-acc-logout').addEventListener('click', async function () {
        if (global.RC.cloud && global.RC.cloud.isReady()) await global.RC.cloud.signOut();
        else auth.logout();
        document.getElementById('auth-modal').classList.add('hidden');
        u.toast('Signed out. Preview protection re-enabled.', 'info');
      });
      return;
    }

    if (state.authModalMode === 'google') {
      titleEl.textContent = 'Continue with Google';
      subEl.textContent = 'Enter your valid Google / Gmail address to continue.';
      body.innerHTML =
        '<button type="button" id="btn-google-back" class="text-xs text-emerald-700 hover:text-emerald-950 mb-3 inline-flex items-center gap-1.5"><i class="fa-solid fa-arrow-left"></i> Back to Sign In</button>' +
        '<div id="google-auth-error" class="hidden mb-3 px-3 py-2 rounded-lg bg-rose-100 border border-rose-300 text-rose-700 text-xs font-medium"></div>' +
        '<form id="google-auth-form" novalidate class="space-y-3">' +
          '<div>' +
            '<label class="rc-label">Google Email Address <span class="text-rose-600">*</span></label>' +
            '<input id="google-email" type="email" autocomplete="email" class="rc-input" placeholder="yourname@gmail.com" />' +
            '<div id="google-email-hint" class="text-[10px] text-emerald-700 mt-1">Must be a valid email format (e.g. name@gmail.com).</div>' +
          '</div>' +
          '<div>' +
            '<label class="rc-label">Display Name <span class="text-[10px] font-normal text-emerald-600/80">Optional</span></label>' +
            '<input id="google-name" type="text" autocomplete="name" class="rc-input" placeholder="e.g. Amanat Ullah" />' +
          '</div>' +
          '<button type="submit" class="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg flex items-center justify-center gap-2 transition">' +
            '<i class="fa-brands fa-google"></i> Continue with this Account' +
          '</button>' +
        '</form>' +
        '<div class="mt-3 pt-2.5 border-t border-green-200 text-[10px] text-emerald-700 leading-relaxed">' +
          '<i class="fa-solid fa-circle-info text-emerald-600 mr-1"></i>' +
          'Local mode uses email verification format only. Add your Firebase Web credentials in <code>src/js/core/config.js</code> for live Google OAuth popup.' +
        '</div>';

      const gEmail = document.getElementById('google-email');
      const gHint = document.getElementById('google-email-hint');
      const gErr = document.getElementById('google-auth-error');

      gEmail.addEventListener('input', function () {
        const val = gEmail.value.trim();
        if (!val) {
          gEmail.classList.remove('border-rose-400', 'border-emerald-500');
          gHint.className = 'text-[10px] text-emerald-700 mt-1';
          gHint.textContent = 'Must be a valid email format (e.g. name@gmail.com).';
          return;
        }
        const chk = u.validateEmail(val);
        if (chk.ok) {
          gEmail.classList.remove('border-rose-400');
          gEmail.classList.add('border-emerald-500');
          gHint.className = 'text-[10px] text-emerald-700 font-semibold mt-1';
          gHint.textContent = 'Valid email format ✓';
        } else {
          gEmail.classList.remove('border-emerald-500');
          gEmail.classList.add('border-rose-400');
          gHint.className = 'text-[10px] text-rose-600 font-medium mt-1';
          gHint.textContent = chk.error;
        }
      });

      document.getElementById('btn-google-back').addEventListener('click', function () {
        state.authModalMode = 'signin';
        renderAuthModal();
      });

      document.getElementById('google-auth-form').addEventListener('submit', function (e) {
        e.preventDefault();
        const emailVal = gEmail.value;
        const nameVal = document.getElementById('google-name').value;
        const res = auth.continueWithGoogle(emailVal, nameVal);
        if (!res.ok) {
          gErr.textContent = res.error;
          if (res.suggestion) {
            const fixBtn = document.createElement('button');
            fixBtn.type = 'button';
            fixBtn.className = 'ml-2 underline font-bold';
            fixBtn.textContent = 'Use ' + res.suggestion;
            fixBtn.addEventListener('click', function () {
              gEmail.value = res.suggestion;
              gErr.classList.add('hidden');
              gEmail.dispatchEvent(new Event('input'));
            });
            gErr.appendChild(fixBtn);
          }
          gErr.classList.remove('hidden');
          gEmail.focus();
          return;
        }
        if (state.pendingTokenCode) {
          const tRes = auth.redeemToken(state.pendingTokenCode);
          state.pendingTokenCode = '';
          if (tRes.ok) u.toast('Token ' + tRes.token.code + ' activated! Unlocked ' + tRes.benefit + '.', 'success', 4800);
          else u.toast('Token error: ' + tRes.error, 'warning', 4200);
        }
        document.getElementById('auth-modal').classList.add('hidden');
        state.authModalMode = 'signin';
        u.toast('Signed in with Google as ' + res.user.email, 'success');
      });

      setTimeout(function () { if (gEmail) gEmail.focus(); }, 60);
      return;
    }

    const isSignup = state.authModalMode === 'signup';
    titleEl.textContent = isSignup ? 'Create Your Account' : 'Sign in to AwsmResume';
    subEl.textContent = state.authModalHint || 'Sync your resumes and unlock watermark-free A4 PDF downloads.';

    body.innerHTML =
      '<div id="auth-error" class="hidden mb-3 px-3 py-2 rounded-lg bg-rose-100 border border-rose-300 text-rose-700 text-xs font-medium"></div>' +
      '<form id="auth-form" novalidate class="space-y-3">' +
        (isSignup ? '<div><label class="rc-label">Full Name</label><input id="auth-name" class="rc-input" placeholder="e.g. Aarav Sharma" /></div>' : '') +
        '<div><label class="rc-label">Email Address</label><input id="auth-email" type="email" autocomplete="email" class="rc-input" placeholder="you@gmail.com" /><div id="auth-email-hint" class="hidden text-[10px] mt-1 font-medium"></div></div>' +
        '<div>' +
          '<label class="rc-label" for="auth-pass">Password</label>' +
          '<div class="relative">' +
            '<input id="auth-pass" type="password" autocomplete="' + (isSignup ? 'new-password' : 'current-password') + '" class="rc-input pr-10" placeholder="••••••••" />' +
            '<button type="button" id="btn-toggle-pass" aria-label="Show password" title="Show password" class="absolute inset-y-0 right-0 w-9 flex items-center justify-center text-emerald-600 hover:text-emerald-900 focus:outline-none">' +
              '<i id="icon-toggle-pass" class="fa-solid fa-eye text-xs"></i>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="bg-emerald-50 border border-emerald-300 rounded-xl p-3">' +
          '<label class="rc-label mb-1.5"><span class="flex items-center gap-1.5 font-bold text-emerald-900"><i class="fa-solid fa-ticket text-emerald-600"></i>Have a Coupon / Access Token?</span><span class="text-[10px] font-semibold text-emerald-700">1 Resume Free</span></label>' +
          '<div class="flex gap-2">' +
            '<input id="auth-token-input" class="rc-input font-mono uppercase text-xs py-1.5 flex-1" value="' + u.escapeHtml(state.pendingTokenCode || '') + '" placeholder="e.g. WELCOME-1PDF" />' +
            '<button type="button" id="btn-auth-apply-token" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0">Apply</button>' +
          '</div>' +
          '<div id="auth-token-msg" class="' + (state.pendingTokenCode ? 'text-[11px] mt-1.5 font-medium text-emerald-700' : 'hidden text-[11px] mt-1.5 font-medium') + '">' +
            (state.pendingTokenCode ? ('Token ' + u.escapeHtml(state.pendingTokenCode) + ' ready — click Sign In below to activate!') : '') +
          '</div>' +
        '</div>' +
        '<button type="submit" class="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg transition">' + (isSignup ? 'Create Account' : 'Sign In') + '</button>' +
      '</form>' +
      '<div class="relative flex items-center my-3">' +
        '<div class="flex-1 border-t border-green-200"></div>' +
        '<span class="px-3 text-[10px] uppercase tracking-wider text-emerald-600/80">or</span>' +
        '<div class="flex-1 border-t border-green-200"></div>' +
      '</div>' +
      '<button type="button" id="btn-google-auth" class="w-full py-2.5 rounded-lg bg-white hover:bg-green-50 text-slate-900 border border-green-300 text-xs font-bold flex items-center justify-center gap-2 shadow transition">' +
        '<i class="fa-brands fa-google text-rose-500"></i> Continue with Google' +
      '</button>' +
      '<div class="text-center mt-3.5 text-xs text-emerald-700">' +
        (isSignup
          ? 'Already have an account? <button type="button" id="btn-switch-auth" class="text-emerald-600 font-semibold hover:underline">Sign In</button>'
          : 'New to AwsmResume? <button type="button" id="btn-switch-auth" class="text-emerald-600 font-semibold hover:underline">Create Account</button>') +
      '</div>';

    document.getElementById('btn-switch-auth').addEventListener('click', function () {
      state.authModalMode = isSignup ? 'signin' : 'signup';
      renderAuthModal();
    });

    const togglePassBtn = document.getElementById('btn-toggle-pass');
    const authPassEl = document.getElementById('auth-pass');
    const togglePassIcon = document.getElementById('icon-toggle-pass');
    if (togglePassBtn && authPassEl) {
      togglePassBtn.addEventListener('click', function () {
        const show = authPassEl.type === 'password';
        authPassEl.type = show ? 'text' : 'password';
        if (togglePassIcon) {
          togglePassIcon.className = show ? 'fa-solid fa-eye-slash text-xs' : 'fa-solid fa-eye text-xs';
        }
        togglePassBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        togglePassBtn.setAttribute('title', show ? 'Hide password' : 'Show password');
        authPassEl.focus();
      });
    }

    const applyGuestTok = document.getElementById('btn-auth-apply-token');
    if (applyGuestTok) {
      applyGuestTok.addEventListener('click', function () {
        const inp = document.getElementById('auth-token-input');
        const msg = document.getElementById('auth-token-msg');
        const code = (inp ? inp.value : '').trim().toUpperCase();
        const check = auth.validateTokenForRedeem(code, null);
        if (!check.ok) {
          state.pendingTokenCode = '';
          msg.className = 'text-[11px] mt-1.5 font-medium text-rose-600';
          msg.textContent = check.error;
          msg.classList.remove('hidden');
          return;
        }
        state.pendingTokenCode = check.token.code;
        msg.className = 'text-[11px] mt-1.5 font-medium text-emerald-700';
        msg.textContent = 'Valid token (' + auth.getTokenBenefitText(check.token) + ')! Now sign in or create an account below to activate it.';
        msg.classList.remove('hidden');
        u.toast('Token verified! Sign in below to activate.', 'success', 3000);
      });
    }

    function tryRedeemPendingToken() {
      const inp = document.getElementById('auth-token-input');
      const code = state.pendingTokenCode || (inp ? inp.value.trim() : '');
      state.pendingTokenCode = '';
      if (!code) return;
      const tRes = auth.redeemToken(code);
      if (tRes.ok) {
        u.toast('Token ' + tRes.token.code + ' activated! Unlocked ' + tRes.benefit + '.', 'success', 4800);
      } else {
        u.toast('Token error: ' + tRes.error, 'warning', 4200);
      }
    }

    const authEmailEl = document.getElementById('auth-email');
    const authEmailHint = document.getElementById('auth-email-hint');
    if (authEmailEl && authEmailHint) {
      authEmailEl.addEventListener('input', function () {
        const val = authEmailEl.value.trim();
        if (!val) {
          authEmailHint.classList.add('hidden');
          authEmailEl.classList.remove('border-rose-400', 'border-emerald-500');
          return;
        }
        const chk = u.validateEmail(val);
        if (chk.ok) {
          authEmailEl.classList.remove('border-rose-400');
          authEmailEl.classList.add('border-emerald-500');
          authEmailHint.className = 'text-[10px] mt-1 font-semibold text-emerald-700';
          authEmailHint.textContent = 'Valid email format ✓';
        } else {
          authEmailEl.classList.remove('border-emerald-500');
          authEmailEl.classList.add('border-rose-400');
          authEmailHint.className = 'text-[10px] mt-1 font-medium text-rose-600';
          authEmailHint.textContent = chk.error;
        }
      });
    }

    document.getElementById('btn-google-auth').addEventListener('click', async function () {
      if (global.RC.cloud && global.RC.cloud.isReady()) {
        const gBtn = document.getElementById('btn-google-auth');
        const errBox = document.getElementById('auth-error');
        if (gBtn) gBtn.disabled = true;
        const res = await global.RC.cloud.signInWithGoogle();
        if (gBtn) gBtn.disabled = false;
        if (!res.ok) {
          if (errBox) { errBox.textContent = res.error; errBox.classList.remove('hidden'); }
          return;
        }
        tryRedeemPendingToken();
        document.getElementById('auth-modal').classList.add('hidden');
        u.toast('Signed in with Google as ' + res.user.email, 'success');
        return;
      }
      state.authModalMode = 'google';
      renderAuthModal();
    });

    document.getElementById('auth-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const errBox = document.getElementById('auth-error');
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const email = document.getElementById('auth-email').value;
      const pass = document.getElementById('auth-pass').value;
      const useCloud = Boolean(global.RC.cloud && global.RC.cloud.isReady());
      let res;
      if (submitBtn) submitBtn.disabled = true;
      if (isSignup) {
        const name = document.getElementById('auth-name').value;
        res = useCloud
          ? await global.RC.cloud.signUpWithEmail(name, email, pass)
          : auth.signupWithEmail(name, email, pass);
      } else {
        res = useCloud
          ? await global.RC.cloud.signInWithEmail(email, pass)
          : auth.loginWithEmail(email, pass);
      }
      if (submitBtn) submitBtn.disabled = false;
      if (!res.ok) {
        errBox.textContent = res.error;
        if (res.suggestion) {
          const fixBtn = document.createElement('button');
          fixBtn.type = 'button';
          fixBtn.className = 'ml-2 underline font-bold';
          fixBtn.textContent = 'Use ' + res.suggestion;
          fixBtn.addEventListener('click', function () {
            document.getElementById('auth-email').value = res.suggestion;
            errBox.classList.add('hidden');
            document.getElementById('auth-email').dispatchEvent(new Event('input'));
          });
          errBox.appendChild(fixBtn);
        }
        errBox.classList.remove('hidden');
        return;
      }
      tryRedeemPendingToken();
      document.getElementById('auth-modal').classList.add('hidden');
      u.toast('Welcome, ' + res.user.name + '!', 'success');
    });
  }

  // ---------- Subscription & Checkout Modal ----------
  function openPricingModal() {
    state.checkoutPlanId = null;
    state.submittedPayment = null;
    state.checkoutOrderId = '';
    renderPricingModal();
    document.getElementById('pricing-modal').classList.remove('hidden');
  }

  function renderPricingModal() {
    const body = document.getElementById('pricing-modal-body');
    if (!body) return;

    // Confirmation screen after user submits UTR / Payment ID
    if (state.submittedPayment) {
      const txn = state.submittedPayment;
      const settings = auth.getSettings();
      const waPhone = cfg.QR_ONLY_MODE ? '' : String(settings.adminWhatsapp || '').replace(/\D/g, '');
      const waMsg =
        'Hi Admin, I paid for AwsmResume!\n' +
        '• Plan: ' + txn.planName + ' (₹' + txn.amount + ')\n' +
        '• Order ID: ' + txn.orderId + '\n' +
        '• UTR / Payment ID: ' + txn.utr + '\n' +
        '• Account Email: ' + txn.userEmail + '\n' +
        'Please verify and approve my plan.';
      const waUrl = waPhone ? ('https://wa.me/' + waPhone + '?text=' + encodeURIComponent(waMsg)) : '';

      body.innerHTML =
        '<div class="max-w-lg mx-auto text-center py-4">' +
          '<div class="w-14 h-14 mx-auto rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center mb-3">' +
            '<i class="fa-solid fa-hourglass-half text-2xl text-amber-600"></i>' +
          '</div>' +
          '<h3 class="text-lg font-extrabold text-emerald-950 mb-1">Submitted for Admin Verification!</h3>' +
          '<p class="text-xs text-emerald-700 mb-4">Your payment request is now in the Admin Dashboard queue. Once Admin matches your Payment ID / UTR, your plan unlocks automatically.</p>' +
          '<div class="bg-green-50 border border-green-200 rounded-xl p-4 text-left space-y-2 mb-4 text-xs">' +
            '<div class="flex justify-between"><span class="text-emerald-700">Order ID</span><code class="font-mono font-bold text-emerald-950">' + u.escapeHtml(txn.orderId) + '</code></div>' +
            '<div class="flex justify-between"><span class="text-emerald-700">UTR / Payment ID</span><code class="font-mono font-extrabold text-emerald-950">' + u.escapeHtml(txn.utr) + '</code></div>' +
            '<div class="flex justify-between"><span class="text-emerald-700">Plan &amp; Amount</span><strong class="text-emerald-950">' + u.escapeHtml(txn.planName) + ' (' + u.formatCurrency(txn.amount, '₹') + ')</strong></div>' +
            '<div class="flex justify-between"><span class="text-emerald-700">Account Email</span><span class="text-emerald-900">' + u.escapeHtml(txn.userEmail) + '</span></div>' +
            '<div class="flex justify-between"><span class="text-emerald-700">Status</span><span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold uppercase">Pending Verification</span></div>' +
          '</div>' +
          '<div class="flex flex-col sm:flex-row gap-2 justify-center flex-wrap">' +
            (global.RC.notify && global.RC.notify.getPermission() !== 'granted' && global.RC.notify.getPermission() !== 'denied' && global.RC.notify.getPermission() !== 'unsupported'
              ? '<button type="button" id="btn-submitted-notify" class="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shadow inline-flex items-center justify-center gap-2"><i class="fa-solid fa-bell text-sm"></i>Notify Me When Approved</button>'
              : '') +
            (waUrl
              ? '<a href="' + u.escapeHtml(waUrl) + '" target="_blank" rel="noopener noreferrer" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow inline-flex items-center justify-center gap-2"><i class="fa-brands fa-whatsapp text-sm"></i>Notify Admin on WhatsApp</a>'
              : '<button type="button" id="btn-submitted-help" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow inline-flex items-center justify-center gap-2"><i class="fa-solid fa-life-ring text-sm"></i>Need Help?</button>') +
            '<button type="button" id="btn-close-submitted" class="px-5 py-2.5 rounded-xl bg-green-100 hover:bg-green-200 border border-green-300 text-emerald-900 text-xs font-bold">Done</button>' +
          '</div>' +
        '</div>';

      const subNotifyBtn = document.getElementById('btn-submitted-notify');
      if (subNotifyBtn && global.RC.notify) {
        subNotifyBtn.addEventListener('click', async function () {
          const res = await global.RC.notify.requestPermission();
          if (res.ok) {
            global.RC.notify.send({ title: 'Approval Alerts ON ✓', body: 'We will alert you instantly when Admin approves Order ' + txn.orderId + '!', kind: 'success', url: 'builder.html' });
            renderPricingModal();
          } else if (res.error) {
            u.toast(res.error, 'warning', 4500);
          }
        });
      }

      const subHelpBtn = document.getElementById('btn-submitted-help');
      if (subHelpBtn) {
        subHelpBtn.addEventListener('click', function () {
          document.getElementById('pricing-modal').classList.add('hidden');
          openHelpModal(txn.orderId);
        });
      }

      const doneBtn = document.getElementById('btn-close-submitted');
      if (doneBtn) {
        doneBtn.addEventListener('click', function () {
          state.submittedPayment = null;
          state.checkoutPlanId = null;
          document.getElementById('pricing-modal').classList.add('hidden');
        });
      }
      return;
    }

    if (state.checkoutPlanId) {
      const plan = cfg.PLANS.find(function (p) { return p.id === state.checkoutPlanId; });
      if (!plan) return;
      if (!state.checkoutOrderId) {
        state.checkoutOrderId = 'RC-' + Math.floor(100000 + Math.random() * 899999);
      }
      const settings = auth.getSettings();
      const upiId = (settings.upiId || '').trim();
      const qrOnly = Boolean(cfg.QR_ONLY_MODE) || !upiId;
      const payeeName = (settings.payeeName || 'AwsmResume').trim();
      const upiDeepLink = (!qrOnly && upiId)
        ? ('upi://pay?pa=' + encodeURIComponent(upiId) +
          '&pn=' + encodeURIComponent(payeeName) +
          '&am=' + encodeURIComponent(String(plan.price)) +
          '&cu=INR&tn=' + encodeURIComponent(state.checkoutOrderId))
        : '';
      const qrSrc = settings.upiQrImage || cfg.DEFAULT_UPI_QR_IMAGE || 'assets/payments/upi-qr.jpg';

      body.innerHTML =
        '<button type="button" id="btn-back-plans" class="text-xs text-emerald-700 hover:text-emerald-950 mb-4 inline-flex items-center gap-1.5"><i class="fa-solid fa-arrow-left"></i> Back to Plans</button>' +
        '<div class="grid grid-cols-1 md:grid-cols-5 gap-5">' +
          // Left: QR Code
          '<div class="md:col-span-2 bg-green-50 border border-green-200 rounded-xl p-4 text-center flex flex-col items-center">' +
            '<div class="text-[10px] font-bold uppercase tracking-wider text-emerald-600 mb-1">Step 1: Scan &amp; Pay</div>' +
            '<div class="text-base font-extrabold text-emerald-950">' + u.escapeHtml(plan.name) + '</div>' +
            '<div class="text-2xl font-black text-emerald-700 mb-3">' + u.formatCurrency(plan.price, plan.currency) + '</div>' +
            '<div class="bg-white p-2.5 rounded-xl border border-green-300 shadow-sm mb-3">' +
              '<img src="' + u.escapeHtml(qrSrc) + '" alt="Scan QR Code to Pay" width="200" height="200" class="w-44 h-44 sm:w-48 sm:h-48 max-w-full object-contain block" />' +
            '</div>' +
            (qrOnly
              ? '<p class="text-[11px] font-medium text-emerald-800 mb-2">Scan with <strong>PhonePe, GPay, Paytm</strong> or any UPI app and pay exactly <strong>' + u.formatCurrency(plan.price, plan.currency) + '</strong>.</p>' +
                '<button type="button" id="btn-checkout-help" class="w-full py-2 rounded-lg bg-white hover:bg-green-100 border border-green-300 text-emerald-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"><i class="fa-solid fa-life-ring text-emerald-600"></i> Need Help with Payment?</button>'
              : '<div class="w-full flex items-center justify-between gap-2 bg-white border border-green-200 rounded-lg px-2.5 py-1.5 text-[11px] mb-2">' +
                  '<code class="font-mono font-bold text-emerald-950 truncate">' + u.escapeHtml(upiId) + '</code>' +
                  '<button type="button" id="btn-copy-upi" class="text-emerald-600 hover:text-emerald-800 font-bold shrink-0">Copy</button>' +
                '</div>' +
                '<a href="' + u.escapeHtml(upiDeepLink) + '" class="w-full py-2 rounded-lg bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-emerald-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition">' +
                  '<i class="fa-solid fa-mobile-screen-button"></i> Open in UPI App (Mobile)' +
                '</a>') +
          '</div>' +
          // Right: Submit UTR / Payment ID
          '<div class="md:col-span-3 bg-green-50 border border-green-200 rounded-xl p-4 flex flex-col">' +
            '<div class="text-[10px] font-bold uppercase tracking-wider text-emerald-600 mb-1">Step 2: Enter Payment ID for Approval</div>' +
            '<div class="text-sm font-extrabold text-emerald-950 mb-3">Notify Admin &amp; Verify Matching Payment ID</div>' +
            '<div class="bg-white border border-green-200 rounded-lg p-3 mb-3.5 text-xs flex items-center justify-between">' +
              '<span class="text-emerald-700">Your Order Ref ID</span>' +
              '<code class="font-mono font-extrabold text-emerald-950">' + u.escapeHtml(state.checkoutOrderId) + '</code>' +
            '</div>' +
            '<div id="upi-submit-error" class="hidden mb-3 px-3 py-2 rounded-lg bg-rose-100 border border-rose-300 text-rose-700 text-xs font-medium"></div>' +
            '<form id="upi-utr-form" class="space-y-3 flex-1">' +
              '<div>' +
                '<label class="rc-label">UTR / UPI Transaction ID / Payment ID <span class="text-rose-600">*</span></label>' +
                '<input id="input-utr-id" class="rc-input font-mono font-bold text-sm" placeholder="e.g. 436182904512" required />' +
                '<p class="text-[10px] text-emerald-700 mt-1">GPay / PhonePe / Paytm receipt mein 12-digit UTR ya Transaction ID milega.</p>' +
              '</div>' +
              '<button type="submit" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold shadow-lg shadow-emerald-600/25 transition">' +
                '<i class="fa-solid fa-paper-plane mr-1.5"></i>I Have Paid — Notify Admin' +
              '</button>' +
            '</form>' +
            '<div class="mt-4 pt-3 border-t border-green-200 text-[11px] text-emerald-700 space-y-1">' +
              '<div><i class="fa-solid fa-bell text-amber-600 mr-1.5"></i>Admin ko notification aur <strong>Pending Payments Queue</strong> mein aapka Payment ID turant dikhega.</div>' +
              '<div><i class="fa-solid fa-check-double text-emerald-600 mr-1.5"></i>Verify hote hi aapka <strong>' + u.escapeHtml(plan.name) + '</strong> plan activate ho jayega!</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      document.getElementById('btn-back-plans').addEventListener('click', function () {
        state.checkoutPlanId = null;
        state.checkoutOrderId = '';
        renderPricingModal();
      });
      const copyUpiBtn = document.getElementById('btn-copy-upi');
      if (copyUpiBtn) {
        copyUpiBtn.addEventListener('click', function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(upiId).catch(function () {});
          }
          u.toast('Copied UPI ID: ' + upiId, 'info', 2000);
        });
      }
      const checkoutHelpBtn = document.getElementById('btn-checkout-help');
      if (checkoutHelpBtn) {
        checkoutHelpBtn.addEventListener('click', function () {
          document.getElementById('pricing-modal').classList.add('hidden');
          openHelpModal(state.checkoutOrderId);
        });
      }
      document.getElementById('upi-utr-form').addEventListener('submit', function (e) {
        e.preventDefault();
        if (!auth.getCurrentUser()) {
          document.getElementById('pricing-modal').classList.add('hidden');
          openAuthModal('signin', 'Sign in first so we can link your payment to your account.');
          return;
        }
        const errBox = document.getElementById('upi-submit-error');
        const utrVal = document.getElementById('input-utr-id').value;
        const res = auth.submitPendingUpiPayment(plan.id, utrVal, state.checkoutOrderId);
        if (!res.ok) {
          errBox.textContent = res.error;
          errBox.classList.remove('hidden');
          return;
        }
        state.submittedPayment = res.transaction;
        state.checkoutOrderId = '';
        updateAuthUI();
        renderPricingModal();
        u.toast('Payment submitted! Admin notified for verification.', 'success', 4200);
      });
      return;
    }

    const cards = cfg.PLANS.map(function (plan) {
      return '<div class="relative rounded-2xl border p-5 flex flex-col ' +
        (plan.popular ? 'bg-emerald-50 border-emerald-600 ring-2 ring-emerald-500/25 shadow-xl' : 'bg-green-50 border-green-200') + '">' +
        '<span class="self-start text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-3 ' +
          (plan.popular ? 'bg-emerald-600 text-white' : 'bg-green-100 text-emerald-800') + '">' + u.escapeHtml(plan.badge) + '</span>' +
        '<h3 class="text-base font-extrabold text-emerald-950">' + u.escapeHtml(plan.name) + '</h3>' +
        '<div class="flex items-baseline gap-1 mt-2 mb-1">' +
          '<span class="text-3xl font-extrabold text-emerald-950">' + u.formatCurrency(plan.price, plan.currency) + '</span>' +
          '<span class="text-xs text-emerald-700">' + u.escapeHtml(plan.period) + '</span>' +
        '</div>' +
        '<p class="text-[11px] text-emerald-700 mb-4 min-h-[32px]">' + u.escapeHtml(plan.tagline) + '</p>' +
        '<ul class="space-y-2 mb-5 flex-1">' +
          plan.features.map(function (f) {
            return '<li class="text-xs text-emerald-900 flex items-start gap-2"><i class="fa-solid fa-check text-emerald-600 mt-0.5 text-[10px]"></i><span>' + u.escapeHtml(f) + '</span></li>';
          }).join('') +
        '</ul>' +
        '<button type="button" data-choose-plan="' + plan.id + '" class="w-full py-2.5 rounded-xl text-xs font-extrabold transition ' +
          (plan.popular ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg' : 'bg-green-100 hover:bg-green-200 text-emerald-900 border border-green-300') + '">Choose ' + u.escapeHtml(plan.name) + '</button>' +
      '</div>';
    }).join('');

    const freeReady = Boolean(auth.canUseFreeBrandedPdf && auth.canUseFreeBrandedPdf());
    const freeUsedNote = (auth.getCurrentUser() && !auth.canDownloadPdf() && !freeReady)
      ? '<div class="mb-3 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2"><i class="fa-solid fa-circle-info text-amber-600 shrink-0"></i><span>You’ve used your <strong>1 Free PDF</strong>. Unlock clean, unbranded PDFs with zero footer starting at <strong>₹19</strong>!</span></div>'
      : '';
    const freeCardHtml = freeReady
      ? '<div class="mb-4 p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 to-green-50 border-2 border-emerald-400 flex flex-col sm:flex-row sm:items-center justify-between gap-3">' +
          '<div class="flex items-start gap-2.5">' +
            '<span class="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0"><i class="fa-solid fa-gift"></i></span>' +
            '<div>' +
              '<div class="text-xs sm:text-sm font-extrabold text-emerald-950">1 Free PDF Download Ready!</div>' +
              '<div class="text-[11px] text-emerald-800">All 8 templates included, with a subtle <code>Built with AwsmResume</code> footer line. Upgrade below anytime to remove it.</div>' +
            '</div>' +
          '</div>' +
          '<button type="button" id="btn-download-free-branded" class="shrink-0 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow transition whitespace-nowrap"><i class="fa-solid fa-download mr-1"></i> Download Free PDF</button>' +
        '</div>'
      : freeUsedNote;

    body.innerHTML =
      freeCardHtml +
      '<div class="bg-emerald-50 border border-emerald-300 rounded-xl p-3 mb-4 flex flex-col sm:flex-row sm:items-center gap-2.5">' +
        '<div class="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2 text-xs font-bold text-emerald-900 shrink-0">' +
          '<i class="fa-solid fa-ticket text-emerald-600"></i>' +
          '<span class="whitespace-nowrap">Have a Coupon / Token?</span>' +
          '<span class="text-[10px] font-semibold text-emerald-700 bg-white border border-emerald-200 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">1 Clean PDF</span>' +
        '</div>' +
        '<div class="flex gap-2 flex-1">' +
          '<input id="pricing-token-input" class="rc-input font-mono uppercase text-xs py-1.5 flex-1" value="' + u.escapeHtml(state.pendingTokenCode || '') + '" placeholder="e.g. WELCOME-1PDF" />' +
          '<button type="button" id="btn-pricing-apply-token" class="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0">Apply</button>' +
        '</div>' +
        '<div id="pricing-token-msg" class="hidden text-[11px] font-medium"></div>' +
      '</div>' +
      '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">' + cards + '</div>' +
      '<div class="mt-4 text-center text-[11px] text-emerald-600/80">' +
        'Supports UPI QR (GPay, PhonePe, Paytm) • Admin verifies Payment ID &amp; unlocks clean unbranded PDFs!' +
      '</div>';

    const freeBrandedBtn = document.getElementById('btn-download-free-branded');
    if (freeBrandedBtn) {
      freeBrandedBtn.addEventListener('click', downloadFreeBrandedPdf);
    }

    const priceTokBtn = document.getElementById('btn-pricing-apply-token');
    if (priceTokBtn) {
      priceTokBtn.addEventListener('click', function () {
        const inp = document.getElementById('pricing-token-input');
        const msg = document.getElementById('pricing-token-msg');
        const code = (inp ? inp.value : '').trim().toUpperCase();
        if (!auth.getCurrentUser()) {
          const check = auth.validateTokenForRedeem(code, null);
          if (!check.ok) {
            msg.className = 'text-[11px] font-medium text-rose-600';
            msg.textContent = check.error;
            msg.classList.remove('hidden');
            return;
          }
          state.pendingTokenCode = check.token.code;
          document.getElementById('pricing-modal').classList.add('hidden');
          openAuthModal('signin', 'Token ' + check.token.code + ' verified! Sign in to unlock 1 free resume PDF.');
          return;
        }
        const res = auth.redeemToken(code);
        if (!res.ok) {
          msg.className = 'text-[11px] font-medium text-rose-600';
          msg.textContent = res.error;
          msg.classList.remove('hidden');
          return;
        }
        document.getElementById('pricing-modal').classList.add('hidden');
        updateAuthUI();
        u.toast('Token applied! Unlocked ' + res.benefit + '.', 'success', 4200);
      });
    }

    body.querySelectorAll('[data-choose-plan]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!auth.getCurrentUser()) {
          document.getElementById('pricing-modal').classList.add('hidden');
          openAuthModal('signin', 'Sign in to continue to checkout.');
          return;
        }
        state.checkoutPlanId = btn.getAttribute('data-choose-plan');
        renderPricingModal();
      });
    });
  }

  // ---------- ATS Shortlisting & Optimization Suite ----------
  function updateAtsBadge() {
    if (!ats) return;
    const btn = document.getElementById('btn-open-ats-suite');
    const txt = document.getElementById('ats-score-badge-text');
    if (!btn || !txt) return;
    const rep = ats.computeChecklistAndScore(state.resume);
    const tpl = tpls.getById(state.design.templateId);
    const isPhotoTpl = Boolean(tpl && tpl.hasPhoto);

    // Honest ATS labeling: literal "ATS XX%" only on single-column ATS No-Photo layouts
    if (isPhotoTpl) {
      txt.textContent = 'Score ' + rep.score + '%';
      btn.title = 'Content score: ' + rep.score + '% — Photo/2-column templates vary across ATS parsers. Switch to an ATS No-Photo template for maximum parser accuracy.';
    } else {
      txt.textContent = 'ATS ' + rep.score + '%';
      btn.title = 'ATS-friendly single-column layout — Content score: ' + rep.score + '%';
    }

    if (rep.score >= 75) {
      btn.className = isPhotoTpl
        ? 'inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-100 transition shrink-0 whitespace-nowrap'
        : 'inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition shrink-0 whitespace-nowrap';
    } else if (rep.score >= 50) {
      btn.className = 'inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition shrink-0 whitespace-nowrap';
    } else {
      btn.className = 'inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition shrink-0 whitespace-nowrap';
    }
  }

  function addSkillKeywordToResume(kw) {
    const clean = String(kw || '').trim();
    if (!clean) return false;
    state.resume.skills = state.resume.skills || [];
    const existsFlat = state.resume.skills.some(function (s) { return s.toLowerCase() === clean.toLowerCase(); });
    if (!existsFlat) state.resume.skills.push(clean);

    // Also sync into categorized skillGroups when present so categorized templates show it immediately
    if (Array.isArray(state.resume.skillGroups) && state.resume.skillGroups.length) {
      const existsInGroup = state.resume.skillGroups.some(function (g) {
        return (g.items || []).some(function (it) { return it.toLowerCase() === clean.toLowerCase(); });
      });
      if (!existsInGroup) {
        const lastGrp = state.resume.skillGroups[state.resume.skillGroups.length - 1];
        lastGrp.items = lastGrp.items || [];
        lastGrp.items.push(clean);
      }
    }
    saveResume();
    if (state.activeTab === 'content') renderContentTab();
    renderPreview();
    return true;
  }

  function renderRawAtsHtml(view) {
    const chips = view.checks.map(function (c) {
      return '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ' +
        (c.pass ? 'bg-emerald-900/50 text-emerald-300 border-emerald-600/60' : 'bg-amber-900/50 text-amber-300 border-amber-600/60') + '">' +
        '<i class="fa-solid ' + (c.pass ? 'fa-check' : 'fa-triangle-exclamation') + '"></i> ' + u.escapeHtml(c.label) +
      '</span>';
    }).join('');
    return '<div class="max-w-3xl mx-auto">' +
      '<div class="flex flex-wrap items-center justify-between gap-2 mb-3">' +
        '<div>' +
          '<h3 class="text-sm font-extrabold text-white flex items-center gap-2"><i class="fa-solid fa-robot text-emerald-400"></i> Raw ATS Bot View — Exact Plain Text</h3>' +
          '<p class="text-[11px] text-slate-300">This is how ATS software reads your resume (no colors, columns, icons, or photo).</p>' +
        '</div>' +
        '<button type="button" data-copy-raw-ats class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"><i class="fa-regular fa-copy mr-1.5"></i>Copy Text</button>' +
      '</div>' +
      '<div class="flex flex-wrap gap-1.5 mb-3">' + chips + '</div>' +
      '<pre translate="no" dir="ltr" class="notranslate bg-slate-950 border border-slate-700 rounded-xl p-4 sm:p-5 text-[12px] leading-relaxed font-mono text-emerald-100 whitespace-pre-wrap break-words shadow-inner">' + u.escapeHtml(view.text) + '</pre>' +
    '</div>';
  }

  function renderRawAtsPane() {
    if (!ats) return;
    const pane = document.getElementById('raw-ats-preview-pane');
    if (!pane) return;
    const view = ats.buildRawAtsView(state.resume);
    pane.innerHTML = renderRawAtsHtml(view);
    const copyBtn = pane.querySelector('[data-copy-raw-ats]');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(view.text).catch(function () {});
        }
        u.toast('Plain ATS resume text copied!', 'success', 2200);
      });
    }
  }

  function toggleRawAtsView() {
    state.rawAtsView = !state.rawAtsView;
    const canvas = document.getElementById('preview-canvas-bg');
    const rawPane = document.getElementById('raw-ats-preview-pane');
    const btn = document.getElementById('btn-toggle-ats-view');
    const txt = document.getElementById('ats-view-btn-text');
    if (canvas) canvas.classList.toggle('hidden', state.rawAtsView);
    if (rawPane) rawPane.classList.toggle('hidden', !state.rawAtsView);
    if (txt) txt.textContent = state.rawAtsView ? 'Visual A4' : 'Bot View';
    if (btn) {
      btn.className = state.rawAtsView
        ? 'inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-white border border-slate-800 hover:bg-slate-700 transition shrink-0'
        : 'inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-300 hover:bg-slate-200 transition shrink-0';
    }
    if (state.rawAtsView) renderRawAtsPane();
    else applyZoom();
  }

  function openAtsSuiteModal(tabId) {
    if (tabId) state.atsSuiteTab = tabId;
    renderAtsSuiteModal();
    document.getElementById('ats-suite-modal').classList.remove('hidden');
  }

  function renderAtsSuiteModal() {
    if (!ats) return;
    const body = document.getElementById('ats-suite-modal-body');
    if (!body) return;

    document.querySelectorAll('.ats-tab-btn').forEach(function (b) {
      const on = b.getAttribute('data-ats-tab') === state.atsSuiteTab;
      b.className = 'ats-tab-btn px-3 py-2.5 text-xs whitespace-nowrap inline-flex items-center gap-1.5 border-b-2 transition ' +
        (on ? 'font-bold border-emerald-600 text-emerald-950' : 'font-semibold border-transparent text-emerald-700 hover:text-emerald-950');
    });

    if (state.atsSuiteTab === 'checklist') {
      const rep = ats.computeChecklistAndScore(state.resume);
      const barClr = rep.score >= 75 ? 'bg-emerald-500' : (rep.score >= 50 ? 'bg-amber-500' : 'bg-rose-500');
      const badgeClr = rep.score >= 75 ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : (rep.score >= 50 ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-rose-100 text-rose-700 border-rose-300');
      body.innerHTML =
        '<div class="bg-green-50 border border-green-200 rounded-2xl p-4 mb-4 flex flex-col sm:flex-row sm:items-center gap-4">' +
          '<div class="w-20 h-20 rounded-2xl bg-white border-2 ' + (rep.score >= 75 ? 'border-emerald-500 text-emerald-700' : rep.score >= 50 ? 'border-amber-500 text-amber-700' : 'border-rose-500 text-rose-700') + ' flex flex-col items-center justify-center shrink-0 mx-auto sm:mx-0 shadow-sm">' +
            '<span class="text-2xl font-black leading-none">' + rep.score + '</span>' +
            '<span class="text-[10px] font-bold uppercase tracking-wider">/ 100</span>' +
          '</div>' +
          '<div class="flex-1 min-w-0">' +
            '<div class="flex items-center justify-between gap-2 mb-1.5 flex-wrap">' +
              '<h3 class="text-sm font-extrabold text-emerald-950">Resume Readiness &amp; Readability</h3>' +
              '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ' + badgeClr + '">' + u.escapeHtml(rep.grade) + '</span>' +
            '</div>' +
            '<div class="w-full h-2.5 rounded-full bg-green-200 overflow-hidden mb-2"><div class="h-full ' + barClr + ' transition-all duration-300" style="width:' + rep.score + '%"></div></div>' +
            '<div class="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-emerald-800">' +
              '<span>Summary: ' + rep.stats.summaryWords + ' words</span>' +
              '<span>Metrics: ' + rep.stats.metricBullets + '/' + rep.stats.totalBullets + ' bullets</span>' +
              '<span>Skills: ' + rep.stats.skillsCount + '</span>' +
              '<span>Weak starters: ' + rep.stats.weakCount + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="space-y-2">' +
          rep.items.map(function (it) {
            const ic = it.status === 'pass' ? 'fa-circle-check text-emerald-600' : (it.status === 'warn' ? 'fa-triangle-exclamation text-amber-500' : 'fa-circle-xmark text-rose-500');
            const bg = it.status === 'pass' ? 'bg-white border-green-200' : (it.status === 'warn' ? 'bg-amber-50/70 border-amber-200' : 'bg-rose-50/70 border-rose-200');
            return '<div class="border rounded-xl p-3 flex items-start gap-2.5 ' + bg + '">' +
              '<i class="fa-solid ' + ic + ' mt-0.5 shrink-0"></i>' +
              '<div class="min-w-0 flex-1">' +
                '<div class="text-xs font-bold text-emerald-950">' + u.escapeHtml(it.title) + '</div>' +
                '<div class="text-[11px] text-emerald-800/85 mt-0.5">' + u.escapeHtml(it.detail) + '</div>' +
              '</div>' +
              '<span class="text-[10px] font-mono text-emerald-700 shrink-0">' + it.weight + 'pt</span>' +
            '</div>';
          }).join('') +
        '</div>';
      return;
    }

    if (state.atsSuiteTab === 'jd') {
      const m = ats.matchJobDescription(state.atsJdText, state.resume);
      const pctClr = m.matchPct >= 75 ? 'text-emerald-700' : (m.matchPct >= 45 ? 'text-amber-700' : 'text-rose-700');
      const barClr = m.matchPct >= 75 ? 'bg-emerald-500' : (m.matchPct >= 45 ? 'bg-amber-500' : 'bg-rose-500');
      body.innerHTML =
        '<div class="space-y-3.5">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<label class="rc-label mb-0 font-bold text-emerald-950">Paste Job Description (Naukri, LinkedIn, Internshala)</label>' +
            '<button type="button" id="btn-jd-sample" class="text-[11px] font-bold text-emerald-600 hover:underline"><i class="fa-solid fa-flask mr-1"></i>Insert Sample JD</button>' +
          '</div>' +
          '<textarea id="jd-match-textarea" rows="5" class="rc-textarea text-xs font-mono" placeholder="Paste full job description requirements &amp; skills here...">' + u.escapeHtml(state.atsJdText) + '</textarea>' +
          '<div class="flex items-center gap-2">' +
            '<button type="button" id="btn-run-jd-match" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow transition"><i class="fa-solid fa-magnifying-glass-chart mr-1.5"></i>Analyze Match %</button>' +
            (state.atsJdText ? '<button type="button" id="btn-clear-jd" class="px-3 py-2 rounded-xl bg-green-100 hover:bg-green-200 text-emerald-900 text-xs font-bold">Clear</button>' : '') +
          '</div>' +
          (m.empty
            ? '<div class="bg-green-50 border border-green-200 rounded-xl p-5 text-center text-xs text-emerald-800">Paste any Job Description above to see your instant <strong>Match %</strong>, missing keywords, and <strong>1-Click Add to Skills</strong> suggestions.</div>'
            : '<div class="bg-green-50 border border-green-200 rounded-2xl p-4 space-y-4">' +
                '<div>' +
                  '<div class="flex items-center justify-between gap-2 mb-1.5">' +
                    '<span class="text-xs font-bold text-emerald-950">JD Keyword Match (' + m.matched.length + ' / ' + m.total + ' keywords found)</span>' +
                    '<span class="text-xl font-black ' + pctClr + '">' + m.matchPct + '%</span>' +
                  '</div>' +
                  '<div class="w-full h-2.5 rounded-full bg-green-200 overflow-hidden"><div class="h-full ' + barClr + ' transition-all" style="width:' + m.matchPct + '%"></div></div>' +
                '</div>' +
                '<div>' +
                  '<div class="flex items-center justify-between gap-2 mb-2 flex-wrap">' +
                    '<span class="text-xs font-extrabold text-amber-800"><i class="fa-solid fa-circle-plus mr-1"></i>Missing Keywords (' + m.missing.length + ') — Click to Add</span>' +
                    (m.missing.length > 1 ? '<button type="button" id="btn-add-all-missing" class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-extrabold">+ Add Top ' + Math.min(8, m.missing.length) + '</button>' : '') +
                  '</div>' +
                  (m.missing.length
                    ? '<div class="flex flex-wrap gap-1.5">' + m.missing.map(function (kw) {
                        return '<button type="button" data-add-jd-kw="' + u.escapeHtml(kw) + '" class="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-600 hover:text-white border border-amber-300 hover:border-emerald-600 text-amber-900 text-[11px] font-bold transition">+ ' + u.escapeHtml(kw) + '</button>';
                      }).join('') + '</div>'
                    : '<div class="text-xs font-bold text-emerald-700">Awesome! Every detected JD keyword is already in your resume ✓</div>') +
                '</div>' +
                '<div>' +
                  '<div class="text-xs font-extrabold text-emerald-800 mb-2"><i class="fa-solid fa-check mr-1"></i>Matched Keywords (' + m.matched.length + ')</div>' +
                  '<div class="flex flex-wrap gap-1.5">' + (m.matched.length ? m.matched.map(function (kw) {
                    return '<span class="px-2.5 py-1 rounded-lg bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-bold">✓ ' + u.escapeHtml(kw) + '</span>';
                  }).join('') : '<span class="text-xs text-emerald-700">None matched yet.</span>') + '</div>' +
                '</div>' +
              '</div>') +
        '</div>';

      const ta = document.getElementById('jd-match-textarea');
      if (ta) ta.addEventListener('input', function () { state.atsJdText = ta.value; });
      const smp = document.getElementById('btn-jd-sample');
      if (smp) smp.addEventListener('click', function () { state.atsJdText = ats.SAMPLE_JD; renderAtsSuiteModal(); });
      const run = document.getElementById('btn-run-jd-match');
      if (run) run.addEventListener('click', function () { if (ta) state.atsJdText = ta.value; renderAtsSuiteModal(); });
      const clr = document.getElementById('btn-clear-jd');
      if (clr) clr.addEventListener('click', function () { state.atsJdText = ''; renderAtsSuiteModal(); });
      body.querySelectorAll('[data-add-jd-kw]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const kw = btn.getAttribute('data-add-jd-kw');
          addSkillKeywordToResume(kw);
          u.toast('Added "' + kw + '" to Skills!', 'success', 2000);
          renderAtsSuiteModal();
        });
      });
      const addAll = document.getElementById('btn-add-all-missing');
      if (addAll) {
        addAll.addEventListener('click', function () {
          const batch = m.missing.slice(0, 8);
          batch.forEach(addSkillKeywordToResume);
          u.toast('Added ' + batch.length + ' missing keywords to Skills!', 'success', 2600);
          renderAtsSuiteModal();
        });
      }
      return;
    }

    if (state.atsSuiteTab === 'bullets') {
      const flagged = ats.scanWeakBullets(state.resume);
      const roles = Object.keys(ats.BULLET_TEMPLATES);
      const tplList = ats.BULLET_TEMPLATES[state.atsTemplateRole] || ats.BULLET_TEMPLATES['Fresher / General'];

      body.innerHTML =
        '<div class="space-y-5">' +
          // Interactive Quick Enhancer
          '<div class="bg-green-50 border border-green-200 rounded-2xl p-4">' +
            '<h3 class="text-xs font-extrabold uppercase tracking-wider text-emerald-950 mb-2"><i class="fa-solid fa-bolt text-amber-500 mr-1"></i> Instant Bullet Rewriter</h3>' +
            '<div class="flex flex-col sm:flex-row gap-2 mb-2.5">' +
              '<input id="enhancer-input" class="rc-input flex-1 text-xs" placeholder="e.g. Made a website in React" />' +
              '<button type="button" id="btn-run-enhancer" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0">Upgrade Line</button>' +
            '</div>' +
            '<div id="enhancer-output" class="space-y-2"></div>' +
          '</div>' +

          // Weak bullets detected in current resume
          '<div>' +
            '<h3 class="text-xs font-extrabold uppercase tracking-wider text-emerald-950 mb-2"><i class="fa-solid fa-list-check text-emerald-600 mr-1"></i> Weak / Unquantified Bullets in Your Resume (' + flagged.length + ')</h3>' +
            (flagged.length
              ? '<div class="space-y-3">' + flagged.slice(0, 6).map(function (f, i) {
                  return '<div class="bg-white border border-amber-200 rounded-xl p-3.5 space-y-2">' +
                    '<div class="flex items-start justify-between gap-2 flex-wrap">' +
                      '<div class="text-xs font-bold text-slate-900"><span class="text-emerald-700">[' + u.escapeHtml(f.entryTitle) + ']</span> ' + u.escapeHtml(f.original) + '</div>' +
                      '<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 shrink-0">' + u.escapeHtml(f.reasons.join(' • ')) + '</span>' +
                    '</div>' +
                    '<div class="space-y-1.5">' + f.suggestions.slice(0, 2).map(function (sg, sIdx) {
                      return '<div class="flex items-center justify-between gap-2 bg-green-50 border border-green-200 rounded-lg px-2.5 py-2 text-[11px] text-emerald-950">' +
                        '<span class="flex-1">' + u.escapeHtml(sg.text) + '</span>' +
                        '<button type="button" data-apply-bullet="' + i + '-' + sIdx + '" class="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold shrink-0">Use This</button>' +
                      '</div>';
                    }).join('') + '</div>' +
                  '</div>';
                }).join('') + '</div>'
              : '<div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs font-bold text-emerald-800">All bullets look strong with measurable impact ✓</div>') +
          '</div>' +

          // Role-wise Template Bank
          '<div class="bg-white border border-green-200 rounded-2xl p-4">' +
            '<div class="flex items-center justify-between gap-2 flex-wrap mb-3">' +
              '<h3 class="text-xs font-extrabold uppercase tracking-wider text-emerald-950"><i class="fa-solid fa-book-open text-sky-600 mr-1"></i> Role-Wise Bullet Template Bank</h3>' +
              '<select id="ats-role-tpl-select" class="rc-select w-full sm:w-48 py-1 text-xs font-semibold">' +
                roles.map(function (r) { return '<option value="' + u.escapeHtml(r) + '"' + (r === state.atsTemplateRole ? ' selected' : '') + '>' + u.escapeHtml(r) + '</option>'; }).join('') +
              '</select>' +
            '</div>' +
            '<div class="space-y-2">' + tplList.map(function (t, ti) {
              return '<div class="flex items-center justify-between gap-2 bg-green-50/80 border border-green-200 rounded-lg p-2.5 text-[11px] text-emerald-950">' +
                '<span class="flex-1">' + u.escapeHtml(t) + '</span>' +
                '<button type="button" data-copy-tpl-bullet="' + ti + '" class="px-2.5 py-1 rounded-md bg-white hover:bg-green-100 border border-green-300 text-emerald-900 text-[10px] font-bold shrink-0">Copy</button>' +
              '</div>';
            }).join('') + '</div>' +
          '</div>' +
        '</div>';

      const enhBtn = document.getElementById('btn-run-enhancer');
      const enhInp = document.getElementById('enhancer-input');
      const enhOut = document.getElementById('enhancer-output');
      function runQuickEnhancer() {
        const val = enhInp ? enhInp.value.trim() : '';
        if (!val) return;
        const upgrades = ats.enhanceBullet(val);
        enhOut.innerHTML = upgrades.map(function (up, idx) {
          return '<div class="flex items-center justify-between gap-2 bg-white border border-green-200 rounded-lg p-2.5 text-[11px] text-emerald-950">' +
            '<div class="flex-1"><span class="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 mr-1.5">' + u.escapeHtml(up.tag) + '</span>' + u.escapeHtml(up.text) + '</div>' +
            '<button type="button" data-copy-enh="' + idx + '" class="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold shrink-0">Copy</button>' +
          '</div>';
        }).join('');
        enhOut.querySelectorAll('[data-copy-enh]').forEach(function (b) {
          b.addEventListener('click', function () {
            const txt = upgrades[Number(b.getAttribute('data-copy-enh'))].text;
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(function () {});
            u.toast('Upgraded bullet copied! Paste into any role/project.', 'success', 2400);
          });
        });
      }
      if (enhBtn) enhBtn.addEventListener('click', runQuickEnhancer);
      if (enhInp) enhInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); runQuickEnhancer(); } });

      body.querySelectorAll('[data-apply-bullet]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const parts = btn.getAttribute('data-apply-bullet').split('-');
          const f = flagged[Number(parts[0])];
          const sg = f && f.suggestions[Number(parts[1])];
          if (!f || !sg) return;
          if (f.isDescription) {
            state.resume[f.section][f.entryIdx].description = sg.text;
          } else {
            state.resume[f.section][f.entryIdx].bullets[f.bulletIdx] = sg.text;
          }
          saveResume();
          if (state.activeTab === 'content') renderContentTab();
          renderPreview();
          u.toast('Bullet upgraded! Adjust numbers to match your real results.', 'success', 3200);
          renderAtsSuiteModal();
        });
      });

      const roleSel = document.getElementById('ats-role-tpl-select');
      if (roleSel) {
        roleSel.addEventListener('change', function () { state.atsTemplateRole = roleSel.value; renderAtsSuiteModal(); });
      }
      body.querySelectorAll('[data-copy-tpl-bullet]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const txt = tplList[Number(btn.getAttribute('data-copy-tpl-bullet'))];
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(function () {});
          u.toast('Template bullet copied!', 'success', 2000);
        });
      });
      return;
    }

    if (state.atsSuiteTab === 'bot') {
      const view = ats.buildRawAtsView(state.resume);
      body.innerHTML = renderRawAtsHtml(view).replace('max-w-3xl mx-auto', 'bg-slate-900 text-slate-100 rounded-2xl p-4');
      const copyBtn = body.querySelector('[data-copy-raw-ats]');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(view.text).catch(function () {});
          u.toast('Plain ATS resume text copied!', 'success', 2200);
        });
      }
    }
  }

  // ---------- Spell & Proofread Checker UI ----------
  function updateSpellBadge() {
    if (!spell) return;
    const btn = document.getElementById('btn-open-spellcheck');
    const txt = document.getElementById('spellcheck-badge-text');
    if (!btn || !txt) return;
    const issues = spell.scanResume(state.resume);
    const errCount = issues.length;
    if (errCount === 0) {
      txt.textContent = 'Spelling ✓';
      btn.className = 'inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200 transition shrink-0';
    } else {
      txt.textContent = errCount + ' Typo' + (errCount > 1 ? 's' : '');
      btn.className = 'inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-300 hover:bg-rose-200 transition shrink-0';
    }
  }

  function openSpellModal() {
    renderSpellModal();
    document.getElementById('spellcheck-modal').classList.remove('hidden');
  }

  function renderSpellModal() {
    if (!spell) return;
    const body = document.getElementById('spellcheck-modal-body');
    const footer = document.getElementById('spellcheck-modal-footer');
    if (!body || !footer) return;

    const issues = spell.scanResume(state.resume);
    updateSpellBadge();

    if (!issues.length) {
      body.innerHTML =
        '<div class="py-10 text-center">' +
          '<div class="w-12 h-12 mx-auto rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center mb-3">' +
            '<i class="fa-solid fa-check text-emerald-600 text-xl"></i>' +
          '</div>' +
          '<div class="text-sm font-bold text-emerald-950">No spelling mistakes found!</div>' +
          '<p class="text-xs text-emerald-700 mt-1">All scanned fields look clean, consistent, and recruiter-ready.</p>' +
          '<p class="text-[10px] text-emerald-600/80 mt-3">Tip: Browser red-underline spellcheck is also enabled on all text boxes while you type.</p>' +
        '</div>';
      footer.innerHTML =
        '<span class="text-[11px] text-emerald-700">Checks ' + spell.typoCount + '+ common typos + email &amp; spacing</span>' +
        '<button type="button" data-close-spell class="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">Done</button>';
      footer.querySelector('[data-close-spell]').addEventListener('click', function () {
        document.getElementById('spellcheck-modal').classList.add('hidden');
      });
      return;
    }

    body.innerHTML = '<div class="space-y-2.5">' + issues.map(function (iss, idx) {
      const toneCls = iss.severity === 'error'
        ? 'bg-rose-50 border-rose-200'
        : iss.severity === 'warning'
          ? 'bg-amber-50 border-amber-200'
          : 'bg-green-50 border-green-200';
      const badgeCls = iss.severity === 'error'
        ? 'bg-rose-100 text-rose-700 border-rose-300'
        : iss.severity === 'warning'
          ? 'bg-amber-100 text-amber-800 border-amber-300'
          : 'bg-emerald-100 text-emerald-800 border-emerald-300';
      return '<div class="border rounded-xl p-3 flex items-start justify-between gap-3 ' + toneCls + '">' +
        '<div class="min-w-0">' +
          '<div class="flex items-center gap-2 flex-wrap mb-1">' +
            '<span class="px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase ' + badgeCls + '">' + u.escapeHtml(iss.kind) + '</span>' +
            '<span class="text-[11px] font-bold text-emerald-950">' + u.escapeHtml(iss.fieldLabel) + '</span>' +
          '</div>' +
          '<div class="text-xs text-emerald-900">' + u.escapeHtml(iss.message) + '</div>' +
        '</div>' +
        '<div class="flex items-center gap-1.5 shrink-0">' +
          '<button type="button" data-spell-fix="' + idx + '" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition">Fix</button>' +
          '<button type="button" data-spell-ignore="' + idx + '" class="px-2 py-1 rounded-lg bg-white hover:bg-green-100 border border-green-300 text-emerald-800 text-[11px] font-semibold transition">Ignore</button>' +
        '</div>' +
      '</div>';
    }).join('') + '</div>';

    footer.innerHTML =
      '<span class="text-xs font-semibold text-emerald-900">' + issues.length + ' suggestion' + (issues.length > 1 ? 's' : '') + ' found</span>' +
      '<div class="flex items-center gap-2">' +
        '<button type="button" id="btn-spell-fix-all" class="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow">Fix All (' + issues.length + ')</button>' +
      '</div>';

    body.querySelectorAll('[data-spell-fix]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const iss = issues[Number(btn.getAttribute('data-spell-fix'))];
        if (iss && spell.applyFix(state.resume, iss)) {
          saveResume();
          if (state.activeTab === 'content') renderContentTab();
          renderPreview();
          renderSpellModal();
          u.toast('Fixed: "' + iss.wrong + '" → "' + iss.suggestion + '"', 'success', 2000);
        }
      });
    });

    body.querySelectorAll('[data-spell-ignore]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const iss = issues[Number(btn.getAttribute('data-spell-ignore'))];
        if (iss) {
          spell.ignoreIssue(iss);
          renderSpellModal();
        }
      });
    });

    const fixAllBtn = document.getElementById('btn-spell-fix-all');
    if (fixAllBtn) {
      fixAllBtn.addEventListener('click', function () {
        let fixed = 0;
        // Re-scan iteratively so indices remain consistent
        for (let guard = 0; guard < 100; guard++) {
          const cur = spell.scanResume(state.resume);
          if (!cur.length) break;
          if (spell.applyFix(state.resume, cur[0])) fixed++;
          else break;
        }
        saveResume();
        if (state.activeTab === 'content') renderContentTab();
        renderPreview();
        renderSpellModal();
        u.toast('Fixed ' + fixed + ' spelling/writing issue' + (fixed === 1 ? '' : 's') + '!', 'success', 2800);
      });
    }
  }

  // ---------- Arrange, Rename & Replace Sections ----------
  function moveSection(secKey, delta) {
    const order = tpls.getOrderedSectionKeys(state.resume);
    const idx = order.indexOf(secKey);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= order.length) return;
    const tmp = order[idx];
    order[idx] = order[nextIdx];
    order[nextIdx] = tmp;
    state.resume.sectionOrder = order;
    saveResume();
    if (state.activeTab === 'content') renderContentTab();
    renderPreview();
  }

  function swapSections(keyA, keyB) {
    if (!keyA || !keyB || keyA === keyB) return;
    const order = tpls.getOrderedSectionKeys(state.resume);
    const i = order.indexOf(keyA);
    const j = order.indexOf(keyB);
    if (i === -1 || j === -1) return;
    order[i] = keyB;
    order[j] = keyA;
    state.resume.sectionOrder = order;
    saveResume();
    if (state.activeTab === 'content') renderContentTab();
    renderPreview();
    renderArrangeModal();
    u.toast('Swapped section positions!', 'success', 1800);
  }

  function getSectionDisplayName(key) {
    const dept = depts.getById(state.resume.department);
    if (state.resume.sectionTitles && state.resume.sectionTitles[key]) {
      return state.resume.sectionTitles[key];
    }
    if (dept.labels[key]) return dept.labels[key];
    const cs = (state.resume.customSections || []).find(function (c) { return c.id === key; });
    return cs ? (cs.title || 'Custom Section') : key;
  }

  function openArrangeModal() {
    renderArrangeModal();
    document.getElementById('arrange-modal').classList.remove('hidden');
  }

  function renderArrangeModal() {
    const body = document.getElementById('arrange-modal-body');
    if (!body) return;
    const order = tpls.getOrderedSectionKeys(state.resume);
    const standardSet = new Set(['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'languages']);
    let draggedKey = null;

    const rowsHtml = order.map(function (key, idx) {
      const isStd = standardSet.has(key);
      const cs = !isStd ? (state.resume.customSections || []).find(function (c) { return c.id === key; }) : null;
      const visible = isStd ? (state.resume.visibility[key] !== false) : (cs ? cs.visible !== false : true);
      const title = getSectionDisplayName(key);
      const swapOpts = order.filter(function (k) { return k !== key; }).map(function (k) {
        return '<option value="' + u.escapeHtml(k) + '">Swap w/ ' + u.escapeHtml(getSectionDisplayName(k)) + '</option>';
      }).join('');

      return '<div draggable="true" data-drag-sec="' + u.escapeHtml(key) + '" class="rc-drag-item bg-green-50 border border-green-200 rounded-xl p-2.5 flex items-center gap-2 flex-wrap sm:flex-nowrap">' +
        '<span class="text-emerald-600/80 px-1 shrink-0" title="Drag to reorder"><i class="fa-solid fa-grip-vertical"></i></span>' +
        '<span class="text-[10px] font-mono font-bold text-emerald-700 w-5 text-center shrink-0">' + (idx + 1) + '</span>' +
        '<input type="text" data-rename-sec="' + u.escapeHtml(key) + '" value="' + u.escapeHtml(title) + '" class="rc-input font-bold flex-1 min-w-[140px] py-1.5 text-xs" title="Rename / Replace section heading" />' +
        '<select data-swap-sec="' + u.escapeHtml(key) + '" class="rc-select w-full sm:w-40 py-1.5 text-[11px] sm:shrink-0" title="Replace position with another section">' +
          '<option value="">Replace / Swap…</option>' + swapOpts +
        '</select>' +
        '<div class="flex items-center gap-1 shrink-0">' +
          '<button type="button" data-arr-move="' + u.escapeHtml(key) + '" data-dir="-1" ' + (idx === 0 ? 'disabled class="opacity-30 w-7 h-7 rounded-md bg-white border border-green-200 flex items-center justify-center text-[10px]"' : 'class="w-7 h-7 rounded-md bg-white hover:bg-green-100 border border-green-200 text-emerald-800 flex items-center justify-center text-[10px]"') + '><i class="fa-solid fa-arrow-up"></i></button>' +
          '<button type="button" data-arr-move="' + u.escapeHtml(key) + '" data-dir="1" ' + (idx === order.length - 1 ? 'disabled class="opacity-30 w-7 h-7 rounded-md bg-white border border-green-200 flex items-center justify-center text-[10px]"' : 'class="w-7 h-7 rounded-md bg-white hover:bg-green-100 border border-green-200 text-emerald-800 flex items-center justify-center text-[10px]"') + '><i class="fa-solid fa-arrow-down"></i></button>' +
          '<button type="button" data-arr-vis="' + u.escapeHtml(key) + '" title="' + (visible ? 'Hide' : 'Show') + '" class="w-7 h-7 rounded-md bg-white hover:bg-green-100 border border-green-200 flex items-center justify-center text-xs ' + (visible ? 'text-emerald-600' : 'text-emerald-600/50') + '"><i class="fa-solid ' + (visible ? 'fa-eye' : 'fa-eye-slash') + '"></i></button>' +
        '</div>' +
      '</div>';
    }).join('');

    body.innerHTML =
      '<div class="space-y-2">' + rowsHtml + '</div>' +
      '<p class="text-[11px] text-emerald-700 mt-3 bg-green-50 border border-green-200 rounded-xl p-2.5">' +
        '<i class="fa-solid fa-lightbulb text-amber-600 mr-1"></i>' +
        '<strong>Tip:</strong> All 4 ATS No-Photo templates and Elegant Portrait follow this exact order. Visual 2-column templates keep main &amp; sidebar sections ordered within their columns.' +
      '</p>';

    body.querySelectorAll('[data-drag-sec]').forEach(function (item) {
      item.addEventListener('dragstart', function (e) {
        draggedKey = item.getAttribute('data-drag-sec');
        item.style.opacity = '0.5';
        if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      });
      item.addEventListener('dragend', function () {
        item.style.opacity = '1';
        body.querySelectorAll('.rc-drag-over').forEach(function (el) { el.classList.remove('rc-drag-over'); });
      });
      item.addEventListener('dragover', function (e) {
        e.preventDefault();
        if (item.getAttribute('data-drag-sec') !== draggedKey) item.classList.add('rc-drag-over');
      });
      item.addEventListener('dragleave', function () {
        item.classList.remove('rc-drag-over');
      });
      item.addEventListener('drop', function (e) {
        e.preventDefault();
        item.classList.remove('rc-drag-over');
        const targetKey = item.getAttribute('data-drag-sec');
        if (!draggedKey || !targetKey || draggedKey === targetKey) return;
        const next = tpls.getOrderedSectionKeys(state.resume);
        const fromIdx = next.indexOf(draggedKey);
        const toIdx = next.indexOf(targetKey);
        if (fromIdx === -1 || toIdx === -1) return;
        next.splice(fromIdx, 1);
        next.splice(toIdx, 0, draggedKey);
        state.resume.sectionOrder = next;
        saveResume();
        if (state.activeTab === 'content') renderContentTab();
        renderPreview();
        renderArrangeModal();
      });
    });

    body.querySelectorAll('[data-rename-sec]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        const key = inp.getAttribute('data-rename-sec');
        if (standardSet.has(key)) {
          state.resume.sectionTitles = state.resume.sectionTitles || {};
          state.resume.sectionTitles[key] = inp.value;
        } else {
          const cs = (state.resume.customSections || []).find(function (c) { return c.id === key; });
          if (cs) cs.title = inp.value;
        }
        saveResume();
        if (state.activeTab === 'content') renderContentTab();
        debouncedPreview();
      });
    });

    body.querySelectorAll('[data-swap-sec]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const targetKey = sel.value;
        if (targetKey) swapSections(sel.getAttribute('data-swap-sec'), targetKey);
      });
    });

    body.querySelectorAll('[data-arr-move]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        moveSection(btn.getAttribute('data-arr-move'), Number(btn.getAttribute('data-dir')));
        renderArrangeModal();
      });
    });

    body.querySelectorAll('[data-arr-vis]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.getAttribute('data-arr-vis');
        if (standardSet.has(key)) {
          state.resume.visibility[key] = state.resume.visibility[key] === false ? true : false;
        } else {
          const cs = (state.resume.customSections || []).find(function (c) { return c.id === key; });
          if (cs) cs.visible = cs.visible === false ? true : false;
        }
        saveResume();
        if (state.activeTab === 'content') renderContentTab();
        renderPreview();
        renderArrangeModal();
      });
    });
  }

  // ---------- Inline ✓ Confirm Tick & Live ATS Delta Indicator ----------
  let deltaTimer = null;
  function showStrengthDelta(delta, prevScore, newScore) {
    const el = document.getElementById('resume-strength-delta');
    if (!el) return;
    clearTimeout(deltaTimer);
    if (delta > 0) {
      el.textContent = '+' + delta + '% ↑';
      el.className = 'text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0 rc-delta-pop';
      u.toast('Saved! ATS Strength: ' + prevScore + '% → ' + newScore + '% (+' + delta + '%)', 'success', 2600);
    } else if (delta < 0) {
      el.textContent = delta + '% ↓';
      el.className = 'text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 shrink-0 rc-delta-pop';
      u.toast('Saved. ATS Strength: ' + prevScore + '% → ' + newScore + '% (' + delta + '%)', 'warning', 2800);
    } else {
      el.textContent = 'Saved ✓';
      el.className = 'text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 shrink-0 rc-delta-pop';
    }
    deltaTimer = setTimeout(function () {
      el.classList.add('hidden');
    }, 2600);
  }

  function bindFieldConfirmTick() {
    const contentPanel = document.getElementById('tab-content-panel');
    if (!contentPanel) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'rc-field-confirm-btn';
    btn.className = 'rc-field-confirm-btn hidden';
    btn.title = 'Confirm & update ATS Strength';
    btn.setAttribute('aria-label', 'Confirm field and update ATS Strength');
    btn.innerHTML = '<i class="fa-solid fa-check"></i>';
    document.body.appendChild(btn);

    let activeField = null;
    let baseScore = 0;
    let baseValue = '';
    const scrollHost = contentPanel.parentElement;

    const EXCLUDED_IDS = {
      'skill-add-input': true,
      'pricing-token-input': true,
      'auth-token-input': true
    };

    function isConfirmableField(el) {
      if (!el || !contentPanel.contains(el)) return false;
      const tag = el.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') return false;
      if (tag === 'INPUT' && ['checkbox', 'radio', 'file', 'hidden', 'button', 'submit'].indexOf(el.type) !== -1) return false;
      if (el.id && (EXCLUDED_IDS[el.id] || el.id.indexOf('group-skill-input-') === 0)) return false;
      return true;
    }

    function positionTick() {
      if (!activeField || !document.body.contains(activeField) || activeField.value === baseValue) {
        btn.classList.add('hidden');
        return;
      }
      const rect = activeField.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        btn.classList.add('hidden');
        return;
      }
      if (scrollHost) {
        const sr = scrollHost.getBoundingClientRect();
        if (rect.bottom < sr.top + 8 || rect.top > sr.bottom - 8) {
          btn.classList.add('hidden');
          return;
        }
      }
      const isTextarea = activeField.tagName === 'TEXTAREA';
      const topPos = isTextarea ? (rect.top + 6) : (rect.top + (rect.height - 26) / 2);
      const leftPos = rect.right - 32;
      btn.style.top = Math.round(topPos) + 'px';
      btn.style.left = Math.round(leftPos) + 'px';
      btn.classList.remove('hidden');
    }

    function hideTick() {
      btn.classList.add('hidden');
      activeField = null;
    }

    function commitActiveField() {
      if (!activeField) return;
      const target = activeField;
      const prevScore = baseScore;
      // Trigger input sync just in case
      saveResume();
      renderPreview();
      renderAutofillBanner();
      updateSpellBadge();
      updateAtsBadge();
      updateStrengthBar();
      const newScore = (ats && typeof ats.computeChecklistAndScore === 'function')
        ? ats.computeChecklistAndScore(state.resume).score
        : prevScore;
      showStrengthDelta(newScore - prevScore, prevScore, newScore);

      // Brief emerald flash on the confirmed field
      target.classList.add('rc-field-saved-flash');
      setTimeout(function () { target.classList.remove('rc-field-saved-flash'); }, 900);
      baseValue = target.value;
      baseScore = newScore;
      hideTick();
      target.blur();
    }

    contentPanel.addEventListener('focusin', function (e) {
      if (!isConfirmableField(e.target)) return;
      if (activeField !== e.target) {
        activeField = e.target;
        baseValue = e.target.value;
        baseScore = (ats && typeof ats.computeChecklistAndScore === 'function' && state.resume)
          ? ats.computeChecklistAndScore(state.resume).score
          : 0;
        btn.classList.add('hidden');
      }
    });

    contentPanel.addEventListener('input', function (e) {
      if (!isConfirmableField(e.target)) return;
      if (activeField !== e.target) {
        activeField = e.target;
        baseValue = '';
        baseScore = (ats && typeof ats.computeChecklistAndScore === 'function' && state.resume)
          ? ats.computeChecklistAndScore(state.resume).score
          : 0;
      }
      if (e.target.value !== baseValue) {
        positionTick();
      } else {
        btn.classList.add('hidden');
      }
    });

    // Prevent blur before tick click runs!
    btn.addEventListener('mousedown', function (e) {
      e.preventDefault();
    });
    btn.addEventListener('touchstart', function (e) {
      e.preventDefault();
      commitActiveField();
    }, { passive: false });
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      commitActiveField();
    });

    // Pressing Enter on single-line inputs commits just like clicking ✓
    contentPanel.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && activeField && activeField.tagName === 'INPUT' && isConfirmableField(activeField)) {
        if (!btn.classList.contains('hidden')) {
          e.preventDefault();
          commitActiveField();
        }
      }
    });

    if (scrollHost) {
      scrollHost.addEventListener('scroll', positionTick, { passive: true });
    }
    window.addEventListener('resize', positionTick);
    document.addEventListener('click', function (e) {
      if (activeField && e.target !== btn && !btn.contains(e.target) && e.target !== activeField) {
        if (!contentPanel.contains(e.target)) hideTick();
      }
    });
  }

  // ---------- Global Events Wiring ----------
  function bindGlobalEvents() {
    // Primary tabs
    document.querySelectorAll('.editor-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-editor-tab'));
      });
    });

    // Editor tabs horizontal carousel arrows (mobile swipe + tap to slide)
    const tabStrip = document.getElementById('editor-tabs-strip');
    const tabPrev = document.getElementById('editor-tabs-prev');
    const tabNext = document.getElementById('editor-tabs-next');
    if (tabStrip) {
      tabStrip.addEventListener('scroll', updateEditorTabsArrows, { passive: true });
      window.addEventListener('resize', updateEditorTabsArrows);
      if (tabPrev) {
        tabPrev.addEventListener('click', function () {
          tabStrip.scrollBy({ left: -140, behavior: 'smooth' });
        });
      }
      if (tabNext) {
        tabNext.addEventListener('click', function () {
          tabStrip.scrollBy({ left: 140, behavior: 'smooth' });
        });
      }
      setTimeout(updateEditorTabsArrows, 120);
    }

    // Inline ✓ Confirm Tick button for every editable Content field (updates ATS bar + shows +/- delta!)
    bindFieldConfirmTick();

    // Header department select
    const hdrDept = document.getElementById('header-department-select');
    if (hdrDept) {
      hdrDept.addEventListener('change', function (e) {
        switchDepartment(e.target.value);
      });
    }

    // Bulletproof mobile switcher (event delegation + explicit !important display when switcher is visible)
    const mSwitcher = document.getElementById('mobile-view-switcher');
    const mEditor = document.getElementById('mobile-tab-editor');
    const mPreview = document.getElementById('mobile-tab-preview');
    const editorPane = document.getElementById('editor-pane');
    const previewPane = document.getElementById('preview-pane');
    function setMobilePane(mode) {
      if (!editorPane || !previewPane || !mEditor || !mPreview) return;
      state.mobileView = mode;
      const isMobileMode = mSwitcher ? (global.getComputedStyle(mSwitcher).display !== 'none') : (global.innerWidth < 1024);
      if (!isMobileMode) {
        editorPane.style.removeProperty('display');
        previewPane.style.removeProperty('display');
        editorPane.classList.remove('hidden');
        previewPane.classList.remove('hidden');
        previewPane.classList.add('flex');
        return;
      }
      const showPrev = mode === 'preview';
      if (showPrev) {
        editorPane.classList.add('hidden');
        editorPane.classList.remove('flex');
        editorPane.style.setProperty('display', 'none', 'important');
        previewPane.classList.remove('hidden');
        previewPane.classList.add('flex');
        previewPane.style.setProperty('display', 'flex', 'important');
        mPreview.setAttribute('aria-selected', 'true');
        mEditor.setAttribute('aria-selected', 'false');
        mPreview.className = 'flex-1 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white flex items-center justify-center gap-1.5 cursor-pointer';
        mEditor.className = 'flex-1 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 flex items-center justify-center gap-1.5 cursor-pointer';
        state.zoomMode = 'fit';
        applyZoom();
        requestAnimationFrame(applyZoom);
        setTimeout(applyZoom, 80);
      } else {
        editorPane.classList.remove('hidden');
        editorPane.classList.add('flex');
        editorPane.style.setProperty('display', 'flex', 'important');
        previewPane.classList.add('hidden');
        previewPane.classList.remove('flex');
        previewPane.style.setProperty('display', 'none', 'important');
        mEditor.setAttribute('aria-selected', 'true');
        mPreview.setAttribute('aria-selected', 'false');
        mEditor.className = 'flex-1 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white flex items-center justify-center gap-1.5 cursor-pointer';
        mPreview.className = 'flex-1 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 flex items-center justify-center gap-1.5 cursor-pointer';
      }
    }
    global.RC.setMobilePane = setMobilePane;
    document.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest) return;
      if (e.target.closest('#mobile-tab-preview')) {
        e.preventDefault();
        setMobilePane('preview');
      } else if (e.target.closest('#mobile-tab-editor')) {
        e.preventDefault();
        setMobilePane('editor');
      }
    });
    global.addEventListener('resize', function () {
      const isMobileNow = mSwitcher ? (global.getComputedStyle(mSwitcher).display !== 'none') : (global.innerWidth < 1024);
      if (!isMobileNow && editorPane && previewPane) {
        editorPane.style.removeProperty('display');
        previewPane.style.removeProperty('display');
      }
    });

    const resetOrderBtn = document.getElementById('btn-reset-section-order');
    if (resetOrderBtn) {
      resetOrderBtn.addEventListener('click', function () {
        state.resume.sectionOrder = ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'languages'].concat(
          (state.resume.customSections || []).map(function (c) { return c.id; })
        );
        state.resume.sectionTitles = {};
        saveResume();
        if (state.activeTab === 'content') renderContentTab();
        renderPreview();
        renderArrangeModal();
        u.toast('Section order & headings reset to default.', 'info');
      });
    }

    // Spell Check button
    const spellBtn = document.getElementById('btn-open-spellcheck');
    if (spellBtn) {
      spellBtn.addEventListener('click', openSpellModal);
    }

    // ATS Optimizer Suite & Raw Bot View toggle buttons
    const atsBtn = document.getElementById('btn-open-ats-suite');
    if (atsBtn) {
      atsBtn.addEventListener('click', function () { openAtsSuiteModal('checklist'); });
    }
    const botToggleBtn = document.getElementById('btn-toggle-ats-view');
    if (botToggleBtn) {
      botToggleBtn.addEventListener('click', toggleRawAtsView);
    }
    document.querySelectorAll('.ats-tab-btn').forEach(function (tb) {
      tb.addEventListener('click', function () {
        state.atsSuiteTab = tb.getAttribute('data-ats-tab');
        renderAtsSuiteModal();
      });
    });

    // 1-Page Auto-Fit toggle button
    const onePageBtn = document.getElementById('btn-toggle-onepage');
    if (onePageBtn) {
      onePageBtn.addEventListener('click', function () {
        state.design.autoFitOnePage = state.design.autoFitOnePage === false ? true : false;
        saveDesign();
        renderPreview();
        u.toast('1-Page Auto-Fit ' + (state.design.autoFitOnePage ? 'enabled.' : 'disabled (natural height).'), 'info', 2200);
      });
    }

    // Zoom controls
    document.getElementById('zoom-in').addEventListener('click', function () {
      const cur = state.zoomMode === 'fit' ? computeFitZoom() : state.zoomValue;
      state.zoomMode = 'manual';
      state.zoomValue = Math.min(1.4, cur + 0.1);
      applyZoom();
    });
    document.getElementById('zoom-out').addEventListener('click', function () {
      const cur = state.zoomMode === 'fit' ? computeFitZoom() : state.zoomValue;
      state.zoomMode = 'manual';
      state.zoomValue = Math.max(0.82, Number((cur - 0.1).toFixed(2)));
      applyZoom();
    });
    document.getElementById('zoom-fit').addEventListener('click', function () {
      state.zoomMode = 'fit';
      applyZoom();
    });
    window.addEventListener('resize', u.debounce(function () {
      applyZoom();
      if (state.activeTab === 'templates') scaleTemplateThumbnails();
    }, 80));

    // Utilities dropdown
    const utilBtn = document.getElementById('btn-utilities-menu');
    const utilDrop = document.getElementById('utilities-dropdown');
    if (utilBtn && utilDrop) {
      utilBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        utilDrop.classList.toggle('hidden');
      });
      document.addEventListener('click', function () {
        utilDrop.classList.add('hidden');
      });
    }
    document.getElementById('util-load-sample').addEventListener('click', loadDepartmentSample);
    const load3Btn = document.getElementById('util-load-3page');
    if (load3Btn) load3Btn.addEventListener('click', loadThreePageSample);
    document.getElementById('util-save-json').addEventListener('click', saveJsonBackup);
    document.getElementById('util-load-json').addEventListener('click', function () {
      document.getElementById('input-load-json').click();
    });
    document.getElementById('input-load-json').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) {
        loadJsonBackup(e.target.files[0]);
        e.target.value = '';
      }
    });
    document.getElementById('util-export-zip').addEventListener('click', exportSourceZip);
    const utilHelp = document.getElementById('util-open-help');
    if (utilHelp) utilHelp.addEventListener('click', function () { openHelpModal(''); });
    const strengthBtn = document.getElementById('resume-strength-bar');
    if (strengthBtn) {
      strengthBtn.addEventListener('click', function () { openAtsSuiteModal('checklist'); });
    }
    const undoBtn = document.getElementById('btn-undo');
    if (undoBtn) undoBtn.addEventListener('click', undoResume);
    const redoBtn = document.getElementById('btn-redo');
    if (redoBtn) redoBtn.addEventListener('click', redoResume);
    // Allow clicking the no-photo avatar camera hint in preview to jump straight to Design & Photo
    const previewRoot = document.getElementById('resume-preview-root');
    if (previewRoot) {
      previewRoot.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('.rc-avatar-empty')) {
          switchTab('design');
          u.toast('Upload your profile photo under Design & Photo!', 'info', 2600);
        }
      });
    }
    document.addEventListener('keydown', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return;
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      // Let native browser undo handle focused text typing; trigger global undo/redo outside inputs or on Shift+Z/Y
      if (e.key.toLowerCase() === 'y' && tag !== 'input' && tag !== 'textarea') {
        e.preventDefault();
        redoResume();
      } else if (e.key.toLowerCase() === 'z' && e.shiftKey && tag !== 'input' && tag !== 'textarea') {
        e.preventDefault();
        redoResume();
      } else if (e.key.toLowerCase() === 'z' && !e.shiftKey && tag !== 'input' && tag !== 'textarea') {
        e.preventDefault();
        undoResume();
      }
    });
    document.getElementById('util-clear-all').addEventListener('click', function () {
      document.getElementById('clear-modal').classList.remove('hidden');
    });
    document.getElementById('btn-confirm-clear').addEventListener('click', function () {
      state.resume = depts.emptyResume(state.resume.department);
      state.missingHighlight = null;
      saveResume();
      document.getElementById('clear-modal').classList.add('hidden');
      renderAutofillBanner();
      renderContentTab();
      renderPreview();
      u.toast('All resume fields cleared.', 'info');
    });

    // Header actions
    document.getElementById('btn-open-auth').addEventListener('click', function () {
      openAuthModal('signin');
    });
    document.getElementById('btn-open-pricing').addEventListener('click', openPricingModal);
    document.getElementById('btn-open-admin').addEventListener('click', function () {
      if (!auth.isAdmin()) {
        u.toast('Admin access required to view this dashboard.', 'error');
        return;
      }
      global.location.href = 'admin.html';
    });
    document.getElementById('btn-download-pdf').addEventListener('click', downloadPdf);

    // Paste modal
    document.getElementById('btn-fill-sample-paste').addEventListener('click', function () {
      document.getElementById('paste-resume-textarea').value = getAtsTestSampleText();
    });
    document.getElementById('btn-run-paste-parse').addEventListener('click', function () {
      const txt = document.getElementById('paste-resume-textarea').value;
      if (!txt || !txt.trim()) {
        u.toast('Please paste some resume text first.', 'warning');
        return;
      }
      document.getElementById('paste-modal').classList.add('hidden');
      applyParsedText(txt, 'Pasted Text');
    });

    // Generic modal close buttons & backdrop click
    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const el = document.getElementById(btn.getAttribute('data-close-modal'));
        if (el) el.classList.add('hidden');
      });
    });
    ['paste-modal', 'auth-modal', 'pricing-modal', 'clear-modal', 'spellcheck-modal', 'arrange-modal', 'help-modal', 'ats-suite-modal'].forEach(function (id) {
      const modal = document.getElementById(id);
      if (modal) {
        modal.addEventListener('click', function (e) {
          if (e.target === modal) modal.classList.add('hidden');
        });
      }
    });

    // Sync UI when auth/subscription changes
    auth.onChange(function () {
      updateAuthUI();
    });
  }

  // ---------- Help & Support Modal (Privacy-Safe, No Exposed Email) ----------
  function openHelpModal(prefillOrderRef) {
    const modal = document.getElementById('help-modal');
    if (!modal) return;
    renderHelpModal(prefillOrderRef || '');
    modal.classList.remove('hidden');
  }

  function renderHelpModal(prefillOrderRef, submittedTicket) {
    const body = document.getElementById('help-modal-body');
    if (!body) return;
    if (submittedTicket) {
      body.innerHTML =
        '<div class="text-center py-4">' +
          '<div class="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 border border-emerald-300 flex items-center justify-center mb-3">' +
            '<i class="fa-solid fa-circle-check text-2xl text-emerald-600"></i>' +
          '</div>' +
          '<h3 class="text-base font-extrabold text-emerald-950 mb-1">Help Request Sent!</h3>' +
          '<p class="text-xs text-emerald-700 mb-3">Your request has been logged for our team. Keep this Ticket ID for reference:</p>' +
          '<div class="inline-block px-4 py-2 rounded-xl bg-green-50 border border-green-300 font-mono font-extrabold text-emerald-950 text-sm mb-5">' + u.escapeHtml(submittedTicket.id) + '</div>' +
          '<div class="flex justify-center gap-2">' +
            '<button type="button" data-close-modal="help-modal" class="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow">Done</button>' +
          '</div>' +
        '</div>';
      const done = body.querySelector('[data-close-modal="help-modal"]');
      if (done) done.addEventListener('click', function () {
        document.getElementById('help-modal').classList.add('hidden');
      });
      return;
    }

    const user = auth.getCurrentUser();
    const telegramUrl = cfg.CUSTOM_RESUME_TELEGRAM_URL || 'https://t.me/awsm34';
    const telegramHandle = cfg.CUSTOM_RESUME_TELEGRAM_HANDLE || '@awsm34';
    body.innerHTML =
      '<div class="mb-3.5 p-3 rounded-xl bg-sky-50 border border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">' +
        '<div class="flex items-center gap-2.5 text-xs text-sky-950">' +
          '<span class="w-8 h-8 rounded-lg bg-sky-500 text-white flex items-center justify-center shrink-0"><i class="fa-brands fa-telegram text-base"></i></span>' +
          '<div><div class="font-extrabold leading-tight">Want a Custom Resume?</div><div class="text-[11px] text-sky-800">Contact us directly on Telegram for personalized resume creation.</div></div>' +
        '</div>' +
        '<a href="' + u.escapeHtml(telegramUrl) + '" target="_blank" rel="noopener noreferrer" class="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-bold shadow transition">' +
          '<i class="fa-brands fa-telegram"></i> ' + u.escapeHtml(telegramHandle) +
        '</a>' +
      '</div>' +
      '<div id="help-error" class="hidden mb-3 px-3 py-2 rounded-lg bg-rose-100 border border-rose-300 text-rose-700 text-xs font-medium"></div>' +
      '<form id="help-support-form" novalidate class="space-y-3">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
          '<div><label class="rc-label">Your Name</label><input id="help-name" class="rc-input" value="' + u.escapeHtml(user ? user.name : '') + '" placeholder="e.g. Aarav Sharma" /></div>' +
          '<div><label class="rc-label">Reply Email (Optional)</label><input id="help-email" type="email" class="rc-input" value="' + u.escapeHtml(user ? user.email : '') + '" placeholder="you@gmail.com" /></div>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
          '<div>' +
            '<label class="rc-label">Issue Type</label>' +
            '<select id="help-topic" class="rc-select">' +
              '<option value="Payment / UTR Verification">Payment / UTR Verification</option>' +
              '<option value="PDF Download Issue">PDF Download Issue</option>' +
              '<option value="Login / Access Token Issue">Login / Access Token Issue</option>' +
              '<option value="Refund Request">Refund Request</option>' +
              '<option value="General Help">General Help</option>' +
            '</select>' +
          '</div>' +
          '<div><label class="rc-label">Order / Ref ID (Optional)</label><input id="help-order-ref" class="rc-input font-mono uppercase" value="' + u.escapeHtml(prefillOrderRef || '') + '" placeholder="e.g. RC-123456" /></div>' +
        '</div>' +
        '<div>' +
          '<label class="rc-label">How can we help? <span class="text-rose-600">*</span></label>' +
          '<textarea id="help-message" rows="4" class="rc-textarea" placeholder="Describe your issue or paste your UTR/Order details here..." required></textarea>' +
        '</div>' +
        '<button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg transition">' +
          '<i class="fa-solid fa-paper-plane mr-1.5"></i> Submit Help Request' +
        '</button>' +
      '</form>' +
      '<div class="mt-3.5 pt-3 border-t border-green-200 text-[11px] text-emerald-700 flex items-center gap-2">' +
        '<i class="fa-solid fa-shield-halved text-emerald-600 shrink-0"></i>' +
        '<span>Your contact details stay private — requests go straight to the Admin Support Queue.</span>' +
      '</div>';

    document.getElementById('help-support-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const errBox = document.getElementById('help-error');
      const res = auth.submitSupportTicket({
        name: document.getElementById('help-name').value,
        email: document.getElementById('help-email').value,
        topic: document.getElementById('help-topic').value,
        orderRef: document.getElementById('help-order-ref').value,
        message: document.getElementById('help-message').value
      });
      if (!res.ok) {
        errBox.textContent = res.error;
        errBox.classList.remove('hidden');
        return;
      }
      u.toast('Help request submitted (' + res.ticket.id + ')!', 'success', 4000);
      renderHelpModal('', res.ticket);
    });
  }

  function applyQueryParams() {
    try {
      const qs = new URLSearchParams(global.location ? global.location.search : '');
      const tpl = qs.get('tpl');
      if (tpl && tpls.LIST.some(function (t) { return t.id === tpl; })) {
        state.design.templateId = tpl;
        saveDesign();
      }
      const dept = qs.get('dept');
      if (dept && depts.LIST.some(function (d) { return d.id === dept; })) {
        const dObj = depts.getById(dept);
        state.resume.department = dObj.id;
        state.design.accent = dObj.accent;
        saveResume();
        saveDesign();
      }
      const tab = qs.get('tab');
      if (tab && ['content', 'import', 'templates', 'design'].indexOf(tab) !== -1) {
        switchTab(tab);
      }
      const modal = qs.get('modal');
      if (modal === 'auth') setTimeout(function () { openAuthModal('signin'); }, 120);
      else if (modal === 'pricing') setTimeout(function () { openPricingModal(); }, 120);
      else if (modal === 'help') setTimeout(function () { openHelpModal(''); }, 120);

      if (qs.get('from') === 'ats-checker') {
        const rep = parser.computeFillReport(state.resume);
        state.missingHighlight = {
          fields: new Set(rep.missingFields.map(function (f) { return f.key; })),
          sections: new Set(rep.missingSections),
          report: rep
        };
        try {
          const pendingJd = global.sessionStorage.getItem('rc_ats_pending_jd');
          if (pendingJd) {
            state.atsJdText = pendingJd;
            global.sessionStorage.removeItem('rc_ats_pending_jd');
          }
        } catch (e) {}
        setTimeout(function () {
          renderAutofillBanner();
          renderContentTab();
          openAtsSuiteModal(state.atsJdText ? 'jd' : 'checklist');
          u.toast('Loaded from ATS Checker — fix issues & export clean PDF!', 'success', 4200);
        }, 160);
      }
    } catch (err) {}
  }

  function init() {
    loadInitialState();
    applyQueryParams();
    renderHeaderDeptSelect();
    bindGlobalEvents();
    sec.init();
    updateAuthUI();
    if (!global.location || !new URLSearchParams(global.location.search).get('tab')) {
      switchTab('content');
    }
    renderPreview();
    recordHistorySnapshot();
    updateStrengthBar();
  }

  global.RC.app = {
    init: init,
    openPricing: openPricingModal,
    openAuth: openAuthModal,
    openHelp: openHelpModal,
    handleBlockedExport: handleBlockedExport,
    downloadPdf: downloadPdf,
    _state: state
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
