/**
 * AwsmResume — Interactive Guided Product Tour (All Features)
 * ------------------------------------------------------------------
 * - Auto-launches on a user's first visit to builder.html (mandatory
 *   step-by-step completion: no accidental dismiss/backdrop close).
 * - Can be re-launched anytime from Header "Tour" or Tools menu
 *   (in replay mode, users can close early via ✕ or Esc).
 * - Smartly switches Editor tabs & Mobile Editor/Preview tabs so
 *   every spotlighted feature is visible on desktop and mobile.
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  const STORAGE_KEY = 'rc_pro_tour_done_v1';
  const HOME_STORAGE_KEY = 'rc_pro_home_tour_done_v1';

  const HOME_STEPS = [
    {
      id: 'home-welcome',
      title: 'Welcome to AwsmResume!',
      badge: 'Quick Tour',
      icon: 'fa-hand-sparkles',
      target: null,
      body: 'Let’s take a 30-second tour of our homepage so you know where to find templates, free ATS checking, pricing & custom resume help.',
      tip: 'Complete these quick steps once — you can replay this guide anytime from the Tour button in the bottom bar.'
    },
    {
      id: 'home-ctas',
      title: '3 Ways to Get Started',
      badge: 'Step 1 • Start',
      icon: 'fa-rocket',
      target: '#lp-hero-ctas',
      body: 'Create a fresh resume free, upload your old PDF/DOCX/Scanned resume to auto-fill, or test your current resume in our Free ATS Score Checker.',
      tip: 'Editing, importing & previewing are completely free — zero login needed to try!'
    },
    {
      id: 'home-templates',
      title: '8 Recruiter-Approved A4 Templates',
      badge: 'Step 2 • Templates',
      icon: 'fa-layer-group',
      target: '#templates',
      body: 'Browse 4 With-Photo and 4 ATS No-Photo live sample resumes. Filter cleanly and click any card to open it straight inside the Builder.',
      tip: 'All 8 layouts export 100% text-selectable vector A4 PDFs with clickable links.'
    },
    {
      id: 'home-features',
      title: 'Built to Beat ATS Filters',
      badge: 'Step 3 • Features',
      icon: 'fa-bullseye',
      target: '#features',
      body: 'Smart 2–3 page PDF/DOCX/OCR auto-fill, categorized ATS skills, drag-and-drop section ordering, built-in spell check & preview protection.',
      tip: 'Everything runs privately inside your browser.'
    },
    {
      id: 'home-how',
      title: 'Simple 3-Step Workflow',
      badge: 'Step 4 • Process',
      icon: 'fa-list-ol',
      target: '#how-it-works',
      body: '1. Upload your old resume or pick a preset. 2. Customize sections & check ATS score. 3. Download your clean, clickable A4 PDF.',
      tip: 'Supports both 1-Page Auto-Fit and 2–3 Page multi-page resumes.'
    },
    {
      id: 'home-pricing',
      title: 'Affordable Plans & Access Tokens',
      badge: 'Step 5 • Pricing',
      icon: 'fa-crown',
      target: '#pricing',
      body: 'Start at just ₹19 for 1 clean PDF, ₹49/week, ₹99/month, or ₹399/year unlimited — no auto-renewal! Have an Admin Access Token? Redeem it in Sign In for 1 free PDF.',
      tip: 'Need a personalized resume designed for you? Contact us on Telegram (@awsm34) right below Pricing!'
    },
    {
      id: 'home-faq',
      title: 'Questions & Quick Answers',
      badge: 'Step 6 • FAQ',
      icon: 'fa-circle-question',
      target: '#faq',
      body: 'Check answers about ATS readability, clickable hyperlinks, 1-page vs multi-page support, access tokens & data privacy.',
      tip: 'Still have a question? Use the Help button in the bottom bar anytime.'
    },
    {
      id: 'home-footer',
      title: 'Footer Navigation & Policies',
      badge: 'Step 7 • Footer',
      icon: 'fa-compass',
      target: '#lp-footer',
      scrollEnd: true,
      preferTop: true,
      body: 'Find quick links to the Free ATS Checker, Resume Builder, Privacy Policy, Terms of Service, Refund Policy, and your Language Switcher here.',
      tip: 'Everything stays transparent and privacy-first.'
    },
    {
      id: 'home-footer-telegram',
      title: 'Custom Resume on Telegram',
      badge: 'Step 8 • Custom',
      icon: 'fa-paper-plane',
      target: '#lp-footer a[href*="t.me/awsm34"]',
      scrollEnd: true,
      preferTop: true,
      body: 'Want a personally designed & edited resume? Tap Custom Resume anytime to message us directly on Telegram (@awsm34).',
      tip: 'Fast 1-on-1 help for fresher, experienced, or Gulf CVs.'
    },
    {
      id: 'home-footer-help',
      title: 'Help & Support Button',
      badge: 'Step 9 • Support',
      icon: 'fa-life-ring',
      target: '#lp-footer a[href*="modal=help"]',
      scrollEnd: true,
      preferTop: true,
      body: 'Stuck with a payment UTR, login, or PDF download? Open Help & Support to send a private ticket straight to our Admin queue.',
      tip: 'Your personal contact details remain hidden and private.'
    },
    {
      id: 'home-footer-tour',
      title: 'Replay This Tour Anytime',
      badge: 'Step 10 • Ready',
      icon: 'fa-route',
      target: '#lp-btn-home-tour',
      scrollEnd: true,
      preferTop: true,
      body: 'Need a quick refresher later? Click this Tour button in the footer anytime to replay the homepage guide.',
      tip: 'Tap "Finish Tour" and start building your job-winning resume!'
    }
  ];

  const STEPS = [
    {
      id: 'welcome',
      title: 'Welcome to AwsmResume!',
      badge: 'Start Here',
      icon: 'fa-hand-sparkles',
      target: null,
      pane: 'editor',
      tab: 'content',
      body: 'Let’s take a quick 1-minute guided tour of every feature so you can build an ATS-ready, selectable PDF resume with confidence.',
      tip: 'Complete these 10 quick steps once — you can replay this guide anytime from the Tools menu.'
    },
    {
      id: 'content-editor',
      title: 'Structured Content Editor',
      badge: 'Step 1 • Build',
      icon: 'fa-list-check',
      target: '[data-editor-tab="content"]',
      pane: 'editor',
      tab: 'content',
      body: 'Fill your Personal Details, Summary, Categorized Skills (Frontend, Backend, DB, Tools), Experience, Education, Projects, Certifications, Languages & Custom Sections here.',
      tip: 'Use the Department Preset (8 industries) to auto-load matching headings, skill chips & sample data.'
    },
    {
      id: 'autofill-parser',
      title: 'Smart Auto-Fill Parser (PDF / DOCX / OCR)',
      badge: 'Step 2 • Import',
      icon: 'fa-wand-magic-sparkles',
      target: '[data-editor-tab="import"]',
      pane: 'editor',
      tab: 'import',
      body: 'Already have an old resume? Upload .PDF (even 2-column or scanned image via OCR), .DOCX, .TXT, or paste text — AwsmResume extracts sections automatically and highlights any missing fields in amber.',
      tip: 'For heavily designed Canva PDFs, convert them to Word (.DOCX) for the best auto-fill accuracy.'
    },
    {
      id: 'templates',
      title: '8 Photo & ATS Templates',
      badge: 'Step 3 • Layout',
      icon: 'fa-layer-group',
      target: '[data-editor-tab="templates"]',
      pane: 'editor',
      tab: 'templates',
      body: 'Instantly switch between 4 With-Photo visual templates and 4 clean ATS No-Photo templates — your content stays intact while layouts update live.',
      tip: 'Filter easily by All (8), With Photo (4), or ATS No-Photo (4).'
    },
    {
      id: 'design-photo',
      title: 'Design, Photo & Section Controls',
      badge: 'Step 4 • Customize',
      icon: 'fa-palette',
      target: '[data-editor-tab="design"]',
      pane: 'editor',
      tab: 'design',
      body: 'Customize Accent Color, choose from 4 Fonts, adjust Spacing Density (Compact / Standard / Spacious), and upload your Profile Photo (Circle, Rounded, Square, or Initials Avatar).',
      tip: 'Use Arrange / Rename / Replace Sections inside Content to drag-and-drop reorder any section.'
    },
    {
      id: 'onepage-fit',
      title: 'Live A4 Preview & 1-Page Auto-Fit',
      badge: 'Step 5 • Preview',
      icon: 'fa-file-lines',
      target: '#btn-toggle-onepage',
      pane: 'preview',
      body: 'Toggle between automatic 1-Page A4 Fit (scales smoothly for concise fresher resumes) and Multi-Page Mode (ideal for 2–3 page experienced CVs with page-break guides).',
      tip: 'You can inspect every layout free with zoom controls before downloading.'
    },
    {
      id: 'spellcheck',
      title: 'Spelling & Proofread Checker',
      badge: 'Step 6 • Proofread',
      icon: 'fa-spell-check',
      target: '#btn-open-spellcheck',
      pane: 'preview',
      body: 'Detects common resume typos, email domain slips (like gmial.com), repeated prose words & extra spaces — with 1-click Fix / Fix All.',
      tip: 'Smartly ignores valid Indian college & place names like "Budge Budge" or "Dum Dum".'
    },
    {
      id: 'ats-suite',
      title: 'ATS Score, JD Matcher & Bullet Enhancer',
      badge: 'Step 7 • Shortlist',
      icon: 'fa-bullseye',
      target: '#btn-open-ats-suite',
      pane: 'preview',
      body: 'See your live 0–100 ATS score, paste any Naukri/LinkedIn Job Description to find missing keywords, and upgrade weak bullets ("made", "worked on") into action-verb + metric lines.',
      tip: 'Check the Checklist tab to fix missing links, numbers, or summary length in minutes.'
    },
    {
      id: 'bot-view',
      title: 'Raw ATS Bot View',
      badge: 'Step 8 • Verify',
      icon: 'fa-robot',
      target: '#btn-toggle-ats-view',
      pane: 'preview',
      body: 'Strip all styling in one click to preview the exact plain text ATS bots extract — verifying your Name, Email, Phone, Dates, Skills & Sections are 100% readable.',
      tip: 'If it reads cleanly in Bot View, it will parse cleanly on recruiter portals.'
    },
    {
      id: 'tools-export',
      title: 'Tools, Sign In & Selectable A4 PDF',
      badge: 'Step 9 • Export',
      icon: 'fa-file-arrow-down',
      target: '#btn-download-pdf',
      pane: 'preview',
      body: 'Click Download PDF to export a TRUE text-selectable vector A4 PDF with clickable Email, Phone, LinkedIn, GitHub & Project links. Use Tools for Sample Data, JSON Backup, Language, Help & Custom Resume on Telegram.',
      tip: 'Sign in & unlock via ₹19 Single Pass, Unlimited Plans, or an Admin Access Token when ready!'
    }
  ];

  const state = {
    active: false,
    mandatory: false,
    steps: STEPS,
    storageKey: STORAGE_KEY,
    finishToast: 'Tour complete! You can replay it anytime from Tools → Take Guided Tour.',
    lastBtnLabel: 'Finish Tour ✓',
    onComplete: null,
    index: 0,
    hooks: {},
    styleInjected: false,
    backdropEl: null,
    spotlightEl: null,
    cardEl: null,
    arrowEl: null,
    repositionTimer: null
  };

  function isCompleted(key) {
    try {
      return global.localStorage.getItem(key || STORAGE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function markCompleted(key) {
    try {
      global.localStorage.setItem(key || STORAGE_KEY, '1');
    } catch (e) {}
  }

  function injectStyles() {
    if (state.styleInjected || typeof document === 'undefined') return;
    state.styleInjected = true;
    const style = document.createElement('style');
    style.id = 'rc-tour-styles';
    style.textContent =
      '#rc-tour-backdrop{position:fixed;inset:0;z-index:70;background:rgba(2,44,34,0.62);transition:opacity 0.2s ease;}' +
      '#rc-tour-backdrop.has-spotlight{background:transparent;pointer-events:auto;}' +
      '#rc-tour-spotlight{position:fixed;z-index:72;border-radius:14px;border:2.5px solid #22c55e;box-shadow:0 0 0 9999px rgba(2,44,34,0.62),0 0 0 5px rgba(34,197,94,0.22),0 0 28px rgba(34,197,94,0.55);pointer-events:none;transition:top 0.22s cubic-bezier(.22,1,.36,1),left 0.22s cubic-bezier(.22,1,.36,1),width 0.22s cubic-bezier(.22,1,.36,1),height 0.22s cubic-bezier(.22,1,.36,1);}' +
      '#rc-tour-card{position:fixed;z-index:75;width:min(360px,calc(100vw - 24px));background:#ffffff;border:2px solid #22c55e;border-radius:18px;box-shadow:0 24px 60px rgba(2,44,34,0.38);padding:16px 17px 14px;font-family:Inter,system-ui,sans-serif;color:#052e16;overflow:visible;}' +
      '#rc-tour-arrow{position:absolute;width:16px;height:16px;background:#ffffff;border:2px solid #22c55e;border-radius:3px;transform:rotate(45deg);pointer-events:none;z-index:1;display:none;}' +
      '#rc-tour-arrow.dir-top{top:-9px;border-right:none;border-bottom:none;}' +
      '#rc-tour-arrow.dir-bottom{bottom:-9px;border-left:none;border-top:none;}' +
      '#rc-tour-arrow.dir-left{left:-9px;border-top:none;border-right:none;}' +
      '#rc-tour-arrow.dir-right{right:-9px;border-bottom:none;border-left:none;}' +
      '@media (max-width:639px){#rc-tour-card{left:12px !important;right:12px !important;bottom:max(12px,env(safe-area-inset-bottom)) !important;top:auto !important;transform:none !important;width:auto !important;padding:15px 15px 13px;}#rc-tour-card.is-mobile-top{top:82px !important;bottom:auto !important;}}' +
      '.rc-tour-dot{width:7px;height:7px;border-radius:999px;background:#dcfce7;transition:all 0.2s ease;}' +
      '.rc-tour-dot.is-done{background:#4ade80;}' +
      '.rc-tour-dot.is-active{width:20px;background:#16a34a;}';
    document.head.appendChild(style);
  }

  function ensureElements() {
    if (!state.backdropEl) {
      state.backdropEl = document.createElement('div');
      state.backdropEl.id = 'rc-tour-backdrop';
      state.backdropEl.addEventListener('click', function () {
        // First-time tour is mandatory — do not dismiss on backdrop click
        if (!state.mandatory) {
          stop(false);
        } else if (state.cardEl) {
          state.cardEl.animate([
            { transform: state.cardEl.style.transform || 'none' },
            { transform: (state.cardEl.style.transform || '') + ' scale(1.02)' },
            { transform: state.cardEl.style.transform || 'none' }
          ], { duration: 180 });
        }
      });
      document.body.appendChild(state.backdropEl);
    }
    if (!state.spotlightEl) {
      state.spotlightEl = document.createElement('div');
      state.spotlightEl.id = 'rc-tour-spotlight';
      state.spotlightEl.style.display = 'none';
      document.body.appendChild(state.spotlightEl);
    }
    if (!state.cardEl) {
      state.cardEl = document.createElement('div');
      state.cardEl.id = 'rc-tour-card';
      state.cardEl.setAttribute('role', 'dialog');
      state.cardEl.setAttribute('aria-modal', 'true');
      document.body.appendChild(state.cardEl);
    }
  }

  function switchAppViewForStep(step) {
    if (step.pane && typeof state.hooks.switchPane === 'function') {
      state.hooks.switchPane(step.pane);
    }
    if (step.tab && typeof state.hooks.switchTab === 'function') {
      state.hooks.switchTab(step.tab);
    }
  }

  function isElementVisible(el) {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function scrollInstantTo(y) {
    const docEl = document.documentElement;
    const prev = docEl.style.scrollBehavior;
    docEl.style.scrollBehavior = 'auto';
    global.scrollTo(0, Math.max(0, y));
    // Force reflow so getBoundingClientRect reads the FINAL settled coordinates immediately
    void docEl.offsetHeight;
    docEl.style.scrollBehavior = prev;
  }

  function scrollTargetIntoViewInstant(el, alignStart) {
    const docEl = document.documentElement;
    const prev = docEl.style.scrollBehavior;
    docEl.style.scrollBehavior = 'auto';
    const r = el.getBoundingClientRect();
    const absTop = r.top + (global.scrollY || global.pageYOffset || 0);
    const navOffset = 88;
    const targetY = alignStart
      ? Math.max(0, absTop - navOffset)
      : Math.max(0, absTop - Math.max(navOffset, (global.innerHeight - r.height) * 0.4));
    global.scrollTo(0, targetY);
    void docEl.offsetHeight;
    docEl.style.scrollBehavior = prev;
  }

  function updateArrow(dir, offsetPx) {
    const arrow = state.arrowEl || document.getElementById('rc-tour-arrow');
    if (!arrow) return;
    if (!dir) {
      arrow.style.display = 'none';
      arrow.className = '';
      return;
    }
    arrow.style.display = 'block';
    arrow.className = 'dir-' + dir;
    arrow.style.left = '';
    arrow.style.right = '';
    arrow.style.top = '';
    arrow.style.bottom = '';
    if (dir === 'top' || dir === 'bottom') {
      arrow.style.left = Math.round(offsetPx) + 'px';
    } else {
      arrow.style.top = Math.round(offsetPx) + 'px';
    }
  }

  function positionForStep(step, doScroll) {
    const card = state.cardEl;
    const spot = state.spotlightEl;
    const backdrop = state.backdropEl;
    if (!card || !spot || !backdrop) return;

    const targetEl = step.target ? document.querySelector(step.target) : null;
    if (targetEl && isElementVisible(targetEl)) {
      if (doScroll !== false) {
        if (step.scrollEnd) {
          scrollInstantTo(document.documentElement.scrollHeight - global.innerHeight);
        } else {
          const isTallPre = targetEl.getBoundingClientRect().height > global.innerHeight * 0.65;
          scrollTargetIntoViewInstant(targetEl, isTallPre);
        }
      }

      const rect = targetEl.getBoundingClientRect();
      const vw = global.innerWidth;
      const vh = global.innerHeight;
      const isTallSection = rect.height > vh * 0.65;
      const pad = 6;
      const top = Math.max(4, Math.min(vh - 20, rect.top - pad));
      const left = Math.max(4, Math.min(vw - 20, rect.left - pad));
      const width = Math.max(24, Math.min(vw - left - 4, rect.width + pad * 2));
      const height = Math.max(24, Math.min(vh - top - 4, rect.height + pad * 2));

      spot.style.display = 'block';
      spot.style.top = Math.round(top) + 'px';
      spot.style.left = Math.round(left) + 'px';
      spot.style.width = Math.round(width) + 'px';
      spot.style.height = Math.round(height) + 'px';
      backdrop.classList.add('has-spotlight');

      const nearBottom = step.preferTop || rect.bottom > vh - 170;
      card.classList.toggle('is-mobile-top', Boolean(nearBottom));

      // Compute card & arrow position
      const cw = Math.min(360, vw - 24);
      const ch = card.offsetHeight || 235;
      const targetCenterX = rect.left + rect.width * 0.5;
      const targetCenterY = rect.top + Math.min(rect.height, vh) * 0.5;

      if (vw < 640) {
        // Mobile sheet (top or bottom) — rounded arrow points straight toward highlighted feature!
        const arrowX = Math.max(20, Math.min(vw - 44, targetCenterX - 12 - 8));
        if (isTallSection) {
          updateArrow('top', Math.min(vw - 60, Math.max(24, (vw - 24) * 0.5 - 8)));
        } else {
          updateArrow(nearBottom ? 'bottom' : 'top', arrowX);
        }
      } else {
        card.style.transform = 'none';
        let ct = 90;
        let cl = 20;
        let arrowDir = '';
        let arrowPos = 24;

        if (isTallSection) {
          // Tall section: dock neatly inside bottom-right with arrow pointing UP into section
          ct = Math.max(92, vh - ch - 36);
          cl = Math.max(16, vw - cw - 28);
          arrowDir = 'top';
          arrowPos = cw * 0.5 - 8;
        } else if (step.preferTop || (rect.bottom + ch + 22 > vh && rect.top - ch - 22 >= 76)) {
          // Place ABOVE target — arrow on BOTTOM edge pointing DOWN at target!
          ct = rect.top - ch - 18;
          cl = targetCenterX - Math.min(110, cw * 0.35);
          cl = Math.max(14, Math.min(vw - cw - 14, cl));
          arrowDir = 'bottom';
          arrowPos = Math.max(20, Math.min(cw - 36, targetCenterX - cl - 8));
        } else if (rect.bottom + ch + 22 <= vh) {
          // Place BELOW target — arrow on TOP edge pointing UP at target!
          ct = rect.bottom + 18;
          cl = targetCenterX - Math.min(110, cw * 0.35);
          cl = Math.max(14, Math.min(vw - cw - 14, cl));
          arrowDir = 'top';
          arrowPos = Math.max(20, Math.min(cw - 36, targetCenterX - cl - 8));
        } else if (rect.right + cw + 22 <= vw) {
          // Place RIGHT of target — arrow on LEFT edge pointing LEFT at target!
          cl = rect.right + 18;
          ct = targetCenterY - ch * 0.35;
          arrowDir = 'left';
          arrowPos = Math.max(20, Math.min(ch - 36, targetCenterY - ct - 8));
        } else {
          // Place LEFT of target — arrow on RIGHT edge pointing RIGHT at target!
          cl = rect.left - cw - 18;
          ct = targetCenterY - ch * 0.35;
          arrowDir = 'right';
          arrowPos = Math.max(20, Math.min(ch - 36, targetCenterY - ct - 8));
        }

        // Strict final safety clamp — card can NEVER disappear off-screen!
        ct = Math.max(76, Math.min(vh - ch - 14, ct));
        cl = Math.max(14, Math.min(vw - cw - 14, cl));
        card.style.top = Math.round(ct) + 'px';
        card.style.left = Math.round(cl) + 'px';
        updateArrow(arrowDir, arrowPos);
      }
    } else {
      card.classList.remove('is-mobile-top');
      updateArrow('', 0);
      // Centered welcome / fallback card
      spot.style.display = 'none';
      backdrop.classList.remove('has-spotlight');
      if (global.innerWidth >= 640) {
        card.style.top = '50%';
        card.style.left = '50%';
        card.style.transform = 'translate(-50%, -50%)';
      }
    }
  }

  function renderStep() {
    if (!state.active || !state.cardEl) return;
    const stepList = state.steps;
    const step = stepList[state.index];
    const total = stepList.length;
    const isFirst = state.index === 0;
    const isLast = state.index === total - 1;
    const pct = Math.round(((state.index + 1) / total) * 100);
    const esc = (global.RC.utils && global.RC.utils.escapeHtml) || function (s) { return String(s || ''); };

    switchAppViewForStep(step);

    const dotsHtml = stepList.map(function (_, i) {
      const cls = i === state.index ? 'rc-tour-dot is-active' : (i < state.index ? 'rc-tour-dot is-done' : 'rc-tour-dot');
      return '<span class="' + cls + '"></span>';
    }).join('');

    state.cardEl.innerHTML =
      '<div id="rc-tour-arrow" aria-hidden="true"></div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">' +
        '<span style="display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;background:#ecfdf5;border:1px solid #86efac;color:#15803d;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;">' +
          '<i class="fa-solid ' + esc(step.icon) + '"></i> ' + esc(step.badge) +
        '</span>' +
        '<div style="display:flex;align-items:center;gap:8px;">' +
          '<span style="font-size:11px;font-weight:800;color:#166534;">' + (state.index + 1) + ' / ' + total + '</span>' +
          (!state.mandatory
            ? '<button type="button" id="rc-tour-close" aria-label="Close tour" style="width:26px;height:26px;border-radius:8px;border:1px solid #bbf7d0;background:#f0fdf4;color:#065f46;cursor:pointer;font-size:12px;display:inline-flex;align-items:center;justify-content:center;"><i class="fa-solid fa-xmark"></i></button>'
            : '') +
        '</div>' +
      '</div>' +
      '<div style="height:4px;border-radius:999px;background:#dcfce7;overflow:hidden;margin-bottom:12px;">' +
        '<div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#10b981,#16a34a);transition:width 0.25s ease;"></div>' +
      '</div>' +
      '<h3 style="margin:0 0 6px;font-size:16px;font-weight:900;color:#052e16;line-height:1.25;">' + esc(step.title) + '</h3>' +
      '<p style="margin:0 0 10px;font-size:12.5px;line-height:1.55;color:#14532d;">' + esc(step.body) + '</p>' +
      (step.tip
        ? '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:11px;padding:8px 10px;font-size:11px;line-height:1.45;color:#166534;margin-bottom:13px;display:flex;gap:7px;align-items:flex-start;">' +
            '<i class="fa-solid fa-lightbulb" style="color:#d97706;margin-top:2px;flex-shrink:0;"></i>' +
            '<span>' + esc(step.tip) + '</span>' +
          '</div>'
        : '') +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
        '<div style="display:flex;align-items:center;gap:4px;">' + dotsHtml + '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;">' +
          (!isFirst
            ? '<button type="button" id="rc-tour-prev" style="padding:8px 12px;border-radius:10px;border:1px solid #86efac;background:#f0fdf4;color:#065f46;font-size:12px;font-weight:700;cursor:pointer;">Back</button>'
            : '') +
          '<button type="button" id="rc-tour-next" style="padding:8px 16px;border-radius:10px;border:none;background:#16a34a;color:#ffffff;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 6px 16px rgba(22,163,74,0.28);">' +
            (isLast ? state.lastBtnLabel : (isFirst ? 'Start Tour →' : 'Next →')) +
          '</button>' +
        '</div>' +
      '</div>' +
      (state.mandatory
        ? '<div style="margin-top:9px;text-align:center;font-size:10px;color:#166534;opacity:0.85;"><i class="fa-solid fa-lock" style="margin-right:3px;"></i> Complete all steps to unlock your workspace</div>'
        : '');

    const closeBtn = document.getElementById('rc-tour-close');
    if (closeBtn) closeBtn.addEventListener('click', function () { stop(false); });
    const prevBtn = document.getElementById('rc-tour-prev');
    if (prevBtn) prevBtn.addEventListener('click', function () {
      if (state.index > 0) {
        state.index--;
        renderStep();
      }
    });
    const nextBtn = document.getElementById('rc-tour-next');
    if (nextBtn) nextBtn.addEventListener('click', function () {
      if (state.index < state.steps.length - 1) {
        state.index++;
        renderStep();
      } else {
        stop(true);
      }
    });

    state.arrowEl = document.getElementById('rc-tour-arrow');

    // Measure immediately + re-check after layout/images settle so card & arrow never drift
    positionForStep(step, true);
    if (state.repositionTimer) clearTimeout(state.repositionTimer);
    state.repositionTimer = global.setTimeout(function () {
      if (state.active) positionForStep(step, false);
    }, 180);
  }

  function onResize() {
    if (state.active) positionForStep(state.steps[state.index], false);
  }

  function onKeydown(e) {
    if (!state.active) return;
    if (e.key === 'Escape' && !state.mandatory) {
      stop(false);
    } else if (e.key === 'ArrowRight') {
      if (state.index < state.steps.length - 1) {
        state.index++;
        renderStep();
      }
    } else if (e.key === 'ArrowLeft') {
      if (state.index > 0) {
        state.index--;
        renderStep();
      }
    }
  }

  function start(opts) {
    if (typeof document === 'undefined') return;
    const o = opts || {};
    state.mandatory = Boolean(o.mandatory);
    state.steps = Array.isArray(o.steps) && o.steps.length ? o.steps : STEPS;
    state.storageKey = o.storageKey || STORAGE_KEY;
    state.finishToast = o.finishToast || 'Tour complete! You can replay it anytime.';
    state.lastBtnLabel = o.lastBtnLabel || 'Finish Tour ✓';
    state.onComplete = typeof o.onComplete === 'function' ? o.onComplete : null;
    if (o.hooks) state.hooks = o.hooks;
    state.index = 0;
    state.active = true;
    injectStyles();
    ensureElements();
    state.backdropEl.style.display = 'block';
    state.cardEl.style.display = 'block';
    global.addEventListener('resize', onResize);
    document.addEventListener('keydown', onKeydown);
    renderStep();
  }

  function stop(completed) {
    state.active = false;
    if (state.repositionTimer) { clearTimeout(state.repositionTimer); state.repositionTimer = null; }
    global.removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKeydown);
    if (state.backdropEl) state.backdropEl.style.display = 'none';
    if (state.spotlightEl) state.spotlightEl.style.display = 'none';
    if (state.cardEl) state.cardEl.style.display = 'none';
    if (completed) {
      markCompleted(state.storageKey);
      const cb = state.onComplete;
      state.onComplete = null;
      if (typeof state.hooks.switchTab === 'function') state.hooks.switchTab('content');
      if (typeof state.hooks.switchPane === 'function') state.hooks.switchPane('editor');
      if (typeof cb === 'function') {
        cb();
        return;
      }
      if (state.storageKey === HOME_STORAGE_KEY && typeof global.scrollTo === 'function') {
        global.scrollTo({ top: 0, behavior: 'smooth' });
      }
      if (global.RC.utils && global.RC.utils.toast) {
        global.RC.utils.toast(state.finishToast, 'success', 4000);
      }
    }
  }

  function maybeAutoStart(hooks, opts) {
    const o = opts || {};
    const key = o.storageKey || STORAGE_KEY;
    state.hooks = hooks || {};
    if (isCompleted(key)) return false;
    start(Object.assign({ mandatory: true, hooks: state.hooks, storageKey: key }, o));
    return true;
  }

  global.RC.tour = {
    STEPS: STEPS,
    HOME_STEPS: HOME_STEPS,
    HOME_STORAGE_KEY: HOME_STORAGE_KEY,
    STORAGE_KEY: STORAGE_KEY,
    start: start,
    stop: stop,
    maybeAutoStart: maybeAutoStart,
    isCompleted: isCompleted,
    reset: function (key) {
      try { global.localStorage.removeItem(key || STORAGE_KEY); } catch (e) {}
    }
  };
})(window);
