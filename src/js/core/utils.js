/**
 * ResumeCraft Pro — Shared Safe Utilities
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url) {
    if (!url) return '';
    const trimmed = String(url).trim();
    if (!trimmed) return '';
    if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) {
      return 'https://' + trimmed;
    }
    return '';
  }

  function displayUrl(url) {
    if (!url) return '';
    return String(url)
      .trim()
      .replace(/^https?:\/\/(www\.)?/i, '')
      .replace(/\/+$/, '');
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function debounce(fn, delay) {
    let timer = null;
    return function () {
      const ctx = this;
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(ctx, args);
      }, delay || 150);
    };
  }

  function formatCurrency(amount, symbol) {
    const num = Number(amount) || 0;
    return (symbol || '₹') + num.toLocaleString('en-IN');
  }

  function formatDateShort(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) {
      return '—';
    }
  }

  function formatDateTimeShort(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    } catch (e) {
      return '—';
    }
  }

  function getInitials(name) {
    if (!name || !String(name).trim()) return 'YN';
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /**
   * Splits a string by a delimiter (default comma) while ignoring delimiters inside (), [], or quotes.
   */
  function splitRespectingParens(str, delimiter) {
    if (!str) return [];
    const sep = delimiter || ',';
    const out = [];
    let current = '';
    let depthParen = 0;
    let depthBracket = 0;
    let inQuote = false;

    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '"' && str[i - 1] !== '\\') {
        inQuote = !inQuote;
        current += ch;
      } else if (!inQuote && ch === '(') {
        depthParen++;
        current += ch;
      } else if (!inQuote && ch === ')') {
        if (depthParen > 0) depthParen--;
        current += ch;
      } else if (!inQuote && ch === '[') {
        depthBracket++;
        current += ch;
      } else if (!inQuote && ch === ']') {
        if (depthBracket > 0) depthBracket--;
        current += ch;
      } else if (!inQuote && depthParen === 0 && depthBracket === 0 && (ch === sep || (sep === ',' && ch === ';'))) {
        if (current.trim()) out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    if (current.trim()) out.push(current.trim());
    return out;
  }

  function getProficiencyPercent(level) {
    const map = {
      native: 100,
      bilingual: 98,
      fluent: 90,
      full: 88,
      professional: 75,
      proficient: 78,
      intermediate: 55,
      conversational: 55,
      basic: 35,
      elementary: 30,
      beginner: 25
    };
    const key = String(level || 'Professional').toLowerCase().trim();
    for (const k in map) {
      if (key.indexOf(k) !== -1) return map[k];
    }
    return 70;
  }

  function slugifyFilename(name) {
    const clean = String(name || 'Resume')
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return (clean || 'My') + ' - Resume.pdf';
  }

  function safeStorageGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function safeStorageSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function toast(message, type, duration) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const palette = {
      success: 'bg-emerald-600/95 border-emerald-400/40 text-white',
      error: 'bg-rose-600/95 border-rose-400/40 text-white',
      warning: 'bg-amber-600/95 border-amber-400/40 text-white',
      info: 'bg-emerald-800/95 border-emerald-500/50 text-white'
    };
    const icons = {
      success: 'fa-circle-check',
      error: 'fa-circle-exclamation',
      warning: 'fa-triangle-exclamation',
      info: 'fa-circle-info'
    };
    const t = type || 'info';
    const el = document.createElement('div');
    el.className = 'toast-item pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-xl border shadow-2xl text-xs font-medium backdrop-blur-md transition-all duration-300 opacity-0 translate-y-2 ' + (palette[t] || palette.info);
    el.innerHTML = '<i class="fa-solid ' + (icons[t] || icons.info) + ' text-sm"></i><span>' + escapeHtml(message) + '</span>';
    container.appendChild(el);

    requestAnimationFrame(function () {
      el.classList.remove('opacity-0', 'translate-y-2');
    });

    setTimeout(function () {
      el.classList.add('opacity-0', 'translate-y-2');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 300);
    }, duration || 3200);
  }

  /**
   * Simple non-cryptographic hash for localStorage demo password comparison.
   * Production MUST use Firebase Auth or server-side bcrypt/argon2.
   */
  function demoHash(str) {
    let h = 5381;
    const s = 'rc_salt_v1_' + String(str || '');
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) + h) + s.charCodeAt(i);
      h = h & h;
    }
    return 'dh_' + (h >>> 0).toString(16);
  }

  const EMAIL_DOMAIN_SUGGESTIONS = {
    'gmial.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gmal.com': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gmaill.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'gmail.con': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'yhoo.com': 'yahoo.com',
    'outlok.com': 'outlook.com',
    'outllok.com': 'outlook.com',
    'hotmial.com': 'hotmail.com',
    'hotmal.com': 'hotmail.com',
    'iclud.com': 'icloud.com'
  };

  function validateEmail(rawEmail) {
    const email = String(rawEmail || '').trim().toLowerCase();
    if (!email) {
      return { ok: false, email: '', error: 'Please enter an email address.' };
    }
    if (email.length > 254 || /\s/.test(email)) {
      return { ok: false, email: email, error: 'Email address cannot contain spaces.' };
    }
    const parts = email.split('@');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return { ok: false, email: email, error: 'Enter a valid email format (e.g. name@gmail.com).' };
    }
    const local = parts[0];
    const domain = parts[1];
    if (local.startsWith('.') || local.endsWith('.') || local.indexOf('..') !== -1) {
      return { ok: false, email: email, error: 'Invalid characters or dots in email address.' };
    }
    if (domain.startsWith('.') || domain.endsWith('.') || domain.indexOf('..') !== -1 || domain.indexOf('.') === -1) {
      return { ok: false, email: email, error: 'Enter a valid email domain (e.g. name@gmail.com).' };
    }
    const strictRe = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i;
    if (!strictRe.test(email)) {
      return { ok: false, email: email, error: 'Please enter a valid email address (e.g. name@gmail.com).' };
    }
    if (Object.prototype.hasOwnProperty.call(EMAIL_DOMAIN_SUGGESTIONS, domain)) {
      return {
        ok: false,
        email: email,
        suggestion: local + '@' + EMAIL_DOMAIN_SUGGESTIONS[domain],
        error: 'Did you mean "' + local + '@' + EMAIL_DOMAIN_SUGGESTIONS[domain] + '"?'
      };
    }
    return { ok: true, email: email };
  }

  function nameFromEmail(email) {
    const local = String(email || '').split('@')[0] || 'User';
    return local
      .replace(/[._+\-]+/g, ' ')
      .replace(/\d+/g, '')
      .trim()
      .replace(/\b\w/g, function (c) { return c.toUpperCase(); }) || 'Google User';
  }

  function hexToRgba(hex, alpha) {
    const h = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : '16a34a';
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + (alpha !== undefined ? alpha : 1) + ')';
  }

  global.RC.utils = {
    escapeHtml: escapeHtml,
    sanitizeUrl: sanitizeUrl,
    displayUrl: displayUrl,
    uid: uid,
    deepClone: deepClone,
    debounce: debounce,
    formatCurrency: formatCurrency,
    formatDateShort: formatDateShort,
    formatDateTimeShort: formatDateTimeShort,
    getInitials: getInitials,
    splitRespectingParens: splitRespectingParens,
    getProficiencyPercent: getProficiencyPercent,
    slugifyFilename: slugifyFilename,
    safeStorageGet: safeStorageGet,
    safeStorageSet: safeStorageSet,
    toast: toast,
    demoHash: demoHash,
    hexToRgba: hexToRgba,
    validateEmail: validateEmail,
    nameFromEmail: nameFromEmail
  };
})(window);
