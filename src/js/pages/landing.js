/**
 * AwsmResume — Homepage / Landing Page Controller
 * ------------------------------------------------------------------
 * Renders live filled mini A4 previews (hero + 8 template cards),
 * industry chips, synced pricing cards, scroll-spy navbar, and
 * OPTIONAL skippable product tour (never traps first-time visitors!).
 */
(function () {
  'use strict';

  const u = window.RC.utils;
  const cfg = window.RC.CONFIG;
  const depts = window.RC.departments;
  const tpls = window.RC.templates;

  const sampleData = depts.getById('it').sample;
  let activeFilter = 'all';

  const yr = document.getElementById('lp-year');
  if (yr) yr.textContent = new Date().getFullYear();

  // Hero live A4 mockup
  const heroScaler = document.getElementById('hero-resume-scaler');
  if (heroScaler) {
    heroScaler.innerHTML = tpls.render('modern-split', sampleData, {
      accent: '#059669',
      font: 'inter',
      density: 'compact'
    });
  }

  // Department chips
  const deptBox = document.getElementById('lp-dept-chips');
  if (deptBox) {
    deptBox.innerHTML = depts.LIST.map(function (d) {
      return '<a href="builder.html?dept=' + encodeURIComponent(d.id) + '" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-600 border border-slate-200 hover:border-emerald-600 text-slate-700 hover:text-white text-xs font-semibold shadow-sm transition group">' +
        '<i class="fa-solid ' + u.escapeHtml(d.icon) + ' text-emerald-600 group-hover:text-white"></i>' +
        '<span>' + u.escapeHtml(d.shortName) + '</span>' +
      '</a>';
    }).join('');
  }

  // Pricing cards (synced directly with RC.CONFIG.PLANS)
  const pricingBox = document.getElementById('lp-pricing-grid');
  if (pricingBox) {
    pricingBox.innerHTML = cfg.PLANS.map(function (plan) {
      return '<div class="min-w-0 rounded-2xl border p-5 flex flex-col bg-white ' +
        (plan.popular ? 'border-emerald-600 ring-2 ring-emerald-500/15 shadow-xl' : 'border-slate-200 shadow-sm hover:border-slate-300') + ' transition">' +
        '<span class="self-start text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-3 ' +
          (plan.popular ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700') + '">' + u.escapeHtml(plan.badge) + '</span>' +
        '<h3 class="text-base font-bold text-slate-900">' + u.escapeHtml(plan.name) + '</h3>' +
        '<div class="flex items-baseline gap-1 mt-2 mb-1">' +
          '<span class="text-3xl font-black text-slate-900">' + u.formatCurrency(plan.price, plan.currency) + '</span>' +
          '<span class="text-xs font-medium text-slate-500">' + u.escapeHtml(plan.period) + '</span>' +
        '</div>' +
        '<p class="text-xs text-slate-500 mb-5 min-h-[32px]">' + u.escapeHtml(plan.tagline) + '</p>' +
        '<ul class="space-y-2.5 mb-6 flex-1">' +
          plan.features.map(function (f) {
            return '<li class="text-xs text-slate-700 flex items-start gap-2"><i class="fa-solid fa-check text-emerald-600 mt-0.5 text-[10px]"></i><span>' + u.escapeHtml(f) + '</span></li>';
          }).join('') +
        '</ul>' +
        '<a href="builder.html?modal=pricing" class="text-center w-full py-2.5 rounded-xl text-xs font-bold transition ' +
          (plan.popular ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md' : 'bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 hover:border-emerald-600') + '">Get Started</a>' +
      '</div>';
    }).join('');
  }

  // Template Showcase Gallery (all 8 live sample resumes)
  function renderGallery() {
    const grid = document.getElementById('lp-templates-grid');
    if (!grid) return;
    const list = tpls.LIST.filter(function (t) {
      return activeFilter === 'all' || t.category === activeFilter;
    });
    grid.innerHTML = list.map(function (t) {
      return '<div class="group rc-saas-card rounded-2xl overflow-hidden flex flex-col">' +
        '<div class="p-3 bg-slate-100/90 border-b border-slate-200 relative">' +
          '<div class="rc-lp-thumb-stage">' +
            '<div class="rc-lp-thumb-scaler notranslate" translate="no" dir="ltr">' +
              tpls.render(t.id, sampleData, { accent: '#059669', font: 'inter', density: 'compact' }) +
            '</div>' +
          '</div>' +
          '<a href="builder.html?tpl=' + encodeURIComponent(t.id) + '" class="absolute inset-0 flex items-center justify-center bg-slate-950/0 group-hover:bg-slate-950/35 transition">' +
            '<span class="opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-xl">Use Template <i class="fa-solid fa-arrow-right ml-1"></i></span>' +
          '</a>' +
        '</div>' +
        '<div class="p-4 flex-1 flex flex-col">' +
          '<div class="flex items-center justify-between gap-2 mb-1">' +
            '<h3 class="text-sm font-bold text-slate-900 truncate">' + u.escapeHtml(t.name) + '</h3>' +
            '<span class="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ' + (t.hasPhoto ? 'bg-slate-100 text-slate-700' : 'bg-emerald-50 text-emerald-700 border border-emerald-200') + '">' + (t.hasPhoto ? 'Photo' : 'ATS') + '</span>' +
          '</div>' +
          '<p class="text-xs text-slate-500 leading-snug mb-3 flex-1">' + u.escapeHtml(t.description) + '</p>' +
          '<a href="builder.html?tpl=' + encodeURIComponent(t.id) + '" class="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 transition">Edit Template <i class="fa-solid fa-arrow-right text-[10px]"></i></a>' +
        '</div>' +
      '</div>';
    }).join('');
    scaleAll();
  }

  function scaleAll() {
    const heroMock = document.querySelector('.rc-hero-mockup');
    if (heroMock && heroScaler && heroMock.clientWidth > 0) {
      heroScaler.style.transform = 'scale(' + (heroMock.clientWidth / 794).toFixed(4) + ')';
    }
    document.querySelectorAll('.rc-lp-thumb-stage').forEach(function (st) {
      const sc = st.querySelector('.rc-lp-thumb-scaler');
      if (sc && st.clientWidth > 0) {
        sc.style.transform = 'scale(' + (st.clientWidth / 794).toFixed(4) + ')';
      }
    });
  }

  document.querySelectorAll('[data-lp-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeFilter = btn.getAttribute('data-lp-filter');
      document.querySelectorAll('[data-lp-filter]').forEach(function (b) {
        const on = b.getAttribute('data-lp-filter') === activeFilter;
        b.className = 'lp-filter-btn px-3.5 py-2 rounded-lg text-xs transition ' +
          (on ? 'font-bold bg-white text-slate-900 shadow-sm' : 'font-semibold text-slate-600 hover:text-slate-900');
      });
      renderGallery();
    });
  });

  renderGallery();
  window.addEventListener('resize', u.debounce(scaleAll, 80));
  setTimeout(scaleAll, 120);

  // Mobile navigation drawer toggle
  const menuBtn = document.getElementById('lp-menu-toggle');
  const mobileMenu = document.getElementById('lp-mobile-menu');
  const menuIcon = document.getElementById('lp-menu-icon');
  if (menuBtn && mobileMenu) {
    function setMenu(open) {
      mobileMenu.classList.toggle('hidden', !open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (menuIcon) menuIcon.className = open ? 'fa-solid fa-xmark text-base' : 'fa-solid fa-bars text-sm';
    }
    menuBtn.addEventListener('click', function () { setMenu(mobileMenu.classList.contains('hidden')); });
    mobileMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
  }

  // Strict fixed navbar scroll-spy
  const navbar = document.getElementById('lp-navbar');
  const progressBar = document.getElementById('lp-scroll-progress');
  const navLinks = Array.prototype.slice.call(document.querySelectorAll('a[data-section]'));
  const sectionIds = Array.from(new Set(navLinks.map(function (a) { return a.getAttribute('data-section'); })));
  const sections = sectionIds.map(function (id) { return document.getElementById(id); }).filter(Boolean);

  function setActiveSection(activeId) {
    navLinks.forEach(function (link) {
      const isMatch = Boolean(activeId) && link.getAttribute('data-section') === activeId;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  let spyTicking = false;
  function updateScrollSpy() {
    spyTicking = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const navH = navbar ? navbar.offsetHeight : 72;
    if (navbar) navbar.classList.toggle('rc-nav-scrolled', scrollY > 10);
    if (progressBar) {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      progressBar.style.width = Math.min(100, Math.max(0, (scrollY / maxScroll) * 100)).toFixed(2) + '%';
    }
    if (!sections.length) return;
    const ordered = sections.slice().sort(function (a, b) { return a.offsetTop - b.offsetTop; });
    const probeY = scrollY + navH + 90;
    let current = '';
    if ((window.innerHeight + scrollY) >= (document.documentElement.scrollHeight - 8)) {
      current = ordered[ordered.length - 1].id;
    } else {
      for (let i = 0; i < ordered.length; i++) {
        if (probeY >= ordered[i].offsetTop) current = ordered[i].id;
      }
    }
    setActiveSection(current);
  }

  function requestSpyUpdate() {
    if (!spyTicking) {
      spyTicking = true;
      window.requestAnimationFrame(updateScrollSpy);
    }
  }

  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      const id = link.getAttribute('data-section');
      if (id) setActiveSection(id);
    });
  });

  window.addEventListener('scroll', requestSpyUpdate, { passive: true });
  window.addEventListener('resize', requestSpyUpdate, { passive: true });
  updateScrollSpy();
})();
