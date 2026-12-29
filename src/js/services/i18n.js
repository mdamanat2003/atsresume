/**
 * ResumeCraft Pro — Default Mobile Language Support (Auto-Detect + Switcher)
 * ------------------------------------------------------------------
 * - Auto-detects the device/browser language (navigator.languages / navigator.language)
 * - Supports instant core UI labels (English, Hindi, Bengali, Marathi, Tamil, Telugu)
 * - Optionally activates Google Website Translator ONLY for non-English languages
 *   so every modal/FAQ/paragraph translates cleanly without bloating English loads
 * - Protects the live A4 resume preview, inputs, emails & brand name with `notranslate`
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  const STORAGE_KEY = 'rc_ui_lang_v1';

  const LANGUAGES = [
    { code: 'auto', label: 'Auto (Phone)', native: 'Auto' },
    { code: 'en', label: 'English', native: 'English' },
    { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
    { code: 'bn', label: 'Bengali', native: 'বাংলা' },
    { code: 'mr', label: 'Marathi', native: 'मराठी' },
    { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
    { code: 'te', label: 'Telugu', native: 'తెలుగు' },
    { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
    { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
    { code: 'ml', label: 'Malayalam', native: 'മലയാളം' },
    { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
    { code: 'ur', label: 'Urdu', native: 'اردو' },
    { code: 'ar', label: 'Arabic', native: 'العربية' },
    { code: 'es', label: 'Spanish', native: 'Español' },
    { code: 'fr', label: 'French', native: 'Français' },
    { code: 'de', label: 'German', native: 'Deutsch' }
  ];

  const SUPPORTED_CODES = LANGUAGES.map(function (l) { return l.code; }).filter(function (c) { return c !== 'auto'; });

  // Instant offline translations for core high-traffic UI labels (zero flicker!)
  const CORE_DICT = {
    hi: {
      downloadPdf: 'PDF डाउनलोड',
      signIn: 'साइन इन',
      upgrade: 'अपग्रेड',
      tools: 'टूल्स',
      editor: 'एडिटर',
      preview: 'लाइव A4 प्रीव्यू',
      content: 'कंटेंट',
      parser: 'ऑटो-फिल पार्सर',
      templates: 'टेम्पलेट्स (8)',
      design: 'डिज़ाइन और फ़ोटो'
    },
    bn: {
      downloadPdf: 'PDF ডাউনলোড',
      signIn: 'সাইন ইন',
      upgrade: 'আপগ্রেড',
      tools: 'টুলস',
      editor: 'এডিটর',
      preview: 'লাইভ A4 প্রিভিউ',
      content: 'কন্টেন্ট',
      parser: 'অটো-ফিল পার্সার',
      templates: 'টেমপ্লেট (8)',
      design: 'ডিজাইন ও ছবি'
    },
    mr: {
      downloadPdf: 'PDF डाउनलोड',
      signIn: 'साइन इन',
      upgrade: 'अपग्रेड',
      tools: 'टूल्स',
      editor: 'एडिटर',
      preview: 'लाइव्ह A4 प्रिव्ह्यू',
      content: 'कंटेंट',
      parser: 'ऑटो-फिल पार्सर',
      templates: 'टेम्पलेट्स (8)',
      design: 'डिझाइन व फोटो'
    },
    ta: {
      downloadPdf: 'PDF பதிவிறக்கம்',
      signIn: 'உள்நுழைக',
      upgrade: 'மேம்படுத்து',
      tools: 'கருவிகள்',
      editor: 'திருத்தி',
      preview: 'A4 முன்னோட்டம்',
      content: 'உள்ளடக்கம்',
      parser: 'தானியங்கி நிரப்பி',
      templates: 'வார்ப்புருக்கள் (8)',
      design: 'வடிவமைப்பு & படம்'
    },
    te: {
      downloadPdf: 'PDF డౌన్‌లోడ్',
      signIn: 'సైన్ ఇన్',
      upgrade: 'అప్‌గ్రేడ్',
      tools: 'టూల్స్',
      editor: 'ఎడిటర్',
      preview: 'లైవ్ A4 ప్రివ్యూ',
      content: 'కంటెంట్',
      parser: 'ఆటో-ఫిల్ పార్సర్',
      templates: 'టెంప్లేట్లు (8)',
      design: 'డిజైన్ & ఫోటో'
    }
  };

  function normalizeCode(raw) {
    if (!raw) return '';
    const base = String(raw).trim().toLowerCase().split(/[-_]/)[0];
    return SUPPORTED_CODES.indexOf(base) !== -1 ? base : '';
  }

  function detectDeviceLang() {
    try {
      const nav = global.navigator || {};
      const candidates = Array.isArray(nav.languages) && nav.languages.length
        ? nav.languages
        : (nav.language ? [nav.language] : []);
      for (let i = 0; i < candidates.length; i++) {
        const hit = normalizeCode(candidates[i]);
        if (hit) return hit;
      }
    } catch (e) {}
    return 'en';
  }

  function getSavedPreference() {
    try {
      const v = global.localStorage.getItem(STORAGE_KEY);
      if (v === 'auto' || SUPPORTED_CODES.indexOf(v) !== -1) return v;
    } catch (e) {}
    return 'auto';
  }

  function getActiveLang() {
    const pref = getSavedPreference();
    return pref === 'auto' ? detectDeviceLang() : pref;
  }

  function setGoogTransCookie(lang) {
    try {
      const val = lang === 'en' ? '' : '/en/' + lang;
      if (!val) {
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      } else {
        document.cookie = 'googtrans=' + val + '; path=/';
      }
    } catch (e) {}
  }

  function applyCoreDict(lang) {
    const d = CORE_DICT[lang];
    if (!d) return;
    const setLabel = function (selector, text) {
      const el = document.querySelector(selector);
      if (el && text) el.textContent = text;
    };
    setLabel('#btn-download-pdf span', d.downloadPdf);
    setLabel('#auth-btn-label', d.signIn);
    setLabel('#pricing-btn-label', d.upgrade);
    setLabel('#btn-utilities-menu span', d.tools);
  }

  function protectNonTranslatable() {
    const selectors = [
      '#resume-preview-root',
      '#hero-resume-scaler',
      '.rc-lp-thumb-scaler',
      '.rc-tpl-thumb-scaler',
      'code',
      'pre'
    ];
    selectors.forEach(function (sel) {
      try {
        document.querySelectorAll(sel).forEach(function (el) {
          el.setAttribute('translate', 'no');
          el.classList.add('notranslate');
          el.setAttribute('dir', 'ltr');
        });
      } catch (e) {}
    });
  }

  function loadGoogleTranslateWidget(targetLang) {
    if (!targetLang || targetLang === 'en' || typeof document === 'undefined') return;
    if (document.getElementById('rc-google-translate-script')) {
      const combo = document.querySelector('.goog-te-combo');
      if (combo && combo.value !== targetLang) {
        combo.value = targetLang;
        combo.dispatchEvent(new Event('change'));
      }
      return;
    }

    let holder = document.getElementById('rc-google-translate-el');
    if (!holder) {
      holder = document.createElement('div');
      holder.id = 'rc-google-translate-el';
      holder.style.display = 'none';
      document.body.appendChild(holder);
    }

    global.rcGoogleTranslateInit = function () {
      try {
        if (global.google && global.google.translate) {
          new global.google.translate.TranslateElement({
            pageLanguage: 'en',
            includedLanguages: SUPPORTED_CODES.join(','),
            autoDisplay: false
          }, 'rc-google-translate-el');
          setTimeout(function () {
            const combo = document.querySelector('.goog-te-combo');
            if (combo && combo.value !== targetLang) {
              combo.value = targetLang;
              combo.dispatchEvent(new Event('change'));
            }
          }, 350);
        }
      } catch (e) {}
    };

    const s = document.createElement('script');
    s.id = 'rc-google-translate-script';
    s.src = 'https://translate.google.com/translate_a/element.js?cb=rcGoogleTranslateInit';
    s.async = true;
    s.defer = true;
    document.head.appendChild(s);
  }

  function setLanguage(code, reloadIfClearing) {
    const clean = (code === 'auto' || SUPPORTED_CODES.indexOf(code) !== -1) ? code : 'auto';
    try { global.localStorage.setItem(STORAGE_KEY, clean); } catch (e) {}
    const active = clean === 'auto' ? detectDeviceLang() : clean;
    document.documentElement.setAttribute('lang', active);
    setGoogTransCookie(active);
    syncSelects(clean);

    if (active === 'en') {
      if (reloadIfClearing && document.querySelector('.goog-te-combo')) {
        global.location.reload();
      }
      return active;
    }
    protectNonTranslatable();
    applyCoreDict(active);
    loadGoogleTranslateWidget(active);
    return active;
  }

  function buildSelectHtml(id) {
    const pref = getSavedPreference();
    const detected = detectDeviceLang();
    const detectedObj = LANGUAGES.find(function (l) { return l.code === detected; });
    const detectedHint = detectedObj ? detectedObj.native : 'English';
    return '<select id="' + id + '" data-rc-lang-select aria-label="App Language" class="rc-lang-select notranslate" translate="no">' +
      LANGUAGES.map(function (l) {
        const text = l.code === 'auto' ? ('Auto (' + detectedHint + ')') : (l.native + (l.code !== 'en' ? ' — ' + l.label : ''));
        return '<option value="' + l.code + '"' + (pref === l.code ? ' selected' : '') + '>' + text + '</option>';
      }).join('') +
    '</select>';
  }

  function syncSelects(val) {
    document.querySelectorAll('[data-rc-lang-select]').forEach(function (sel) {
      if (sel.value !== val) sel.value = val;
    });
  }

  function mountSwitchers() {
    // 1. Builder Tools dropdown slot
    const builderSlot = document.getElementById('rc-lang-slot-builder');
    if (builderSlot && !builderSlot.querySelector('[data-rc-lang-select]')) {
      builderSlot.innerHTML =
        '<label for="rc-lang-builder" class="text-[10px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5 mb-1">' +
          '<i class="fa-solid fa-language text-emerald-600"></i> Language' +
        '</label>' + buildSelectHtml('rc-lang-builder');
    }

    // 2. Homepage footer slot
    const homeSlot = document.getElementById('rc-lang-slot-home');
    if (homeSlot && !homeSlot.querySelector('[data-rc-lang-select]')) {
      homeSlot.innerHTML = buildSelectHtml('rc-lang-home');
    }

    document.querySelectorAll('[data-rc-lang-select]').forEach(function (sel) {
      if (sel.getAttribute('data-bound')) return;
      sel.setAttribute('data-bound', '1');
      sel.addEventListener('change', function (e) {
        setLanguage(e.target.value, true);
      });
    });
  }

  function init() {
    const active = getActiveLang();
    document.documentElement.setAttribute('lang', active);
    protectNonTranslatable();
    mountSwitchers();
    if (active !== 'en') {
      setGoogTransCookie(active);
      applyCoreDict(active);
      loadGoogleTranslateWidget(active);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  global.RC.i18n = {
    LANGUAGES: LANGUAGES,
    detectDeviceLang: detectDeviceLang,
    getSavedPreference: getSavedPreference,
    getActiveLang: getActiveLang,
    setLanguage: setLanguage,
    protectNonTranslatable: protectNonTranslatable,
    init: init
  };
})(window);
