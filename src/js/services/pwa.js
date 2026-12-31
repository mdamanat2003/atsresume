/**
 * AwsmResume — Smart Mobile & Desktop PWA Install Banner
 * ------------------------------------------------------------------
 * - Registers ./sw.js on HTTPS / localhost
 * - Android / Chrome / Edge: captures `beforeinstallprompt` & shows custom
 *   bottom banner with 1-tap native Install button
 * - iPhone / iPad Safari: detects iOS & shows clean "Share -> Add to Home Screen" guide
 * - Auto-hides when already installed or dismissed (7-day cooldown)
 */
(function (global) {
  'use strict';

  const DISMISS_KEY = 'rc_pwa_dismiss_until';
  const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
  let deferredPrompt = null;
  let bannerEl = null;

  function isStandalone() {
    try {
      return (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) ||
        global.navigator.standalone === true;
    } catch (e) {
      return false;
    }
  }

  function isDismissed() {
    try {
      const until = Number(global.localStorage.getItem(DISMISS_KEY) || 0);
      return until > Date.now();
    } catch (e) {
      return false;
    }
  }

  function setDismissed() {
    try {
      global.localStorage.setItem(DISMISS_KEY, String(Date.now() + COOLDOWN_MS));
    } catch (e) {}
  }

  function isIosSafari() {
    const ua = String((global.navigator && global.navigator.userAgent) || '').toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios|opios/.test(ua);
    return isIos && isSafari;
  }

  function removeBanner() {
    if (bannerEl && bannerEl.parentNode) {
      bannerEl.parentNode.removeChild(bannerEl);
    }
    bannerEl = null;
  }

  function showBanner(mode) {
    if (bannerEl || isStandalone() || isDismissed()) return;

    const el = document.createElement('div');
    el.id = 'rc-install-banner';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Install AwsmResume App');
    const isDesktop = window.innerWidth >= 768;
    el.style.cssText =
      'position:fixed;bottom:14px;z-index:55;max-width:' + (isDesktop ? '350px' : '440px') + ';' +
      (isDesktop ? 'right:16px;left:auto;' : 'left:12px;right:12px;margin:0 auto;') +
      'background:#ffffff;border:1.5px solid #86efac;border-radius:16px;' +
      'box-shadow:0 18px 45px rgba(6,78,59,0.24);padding:12px 14px;' +
      'display:flex;align-items:center;gap:12px;font-family:Inter,system-ui,sans-serif;' +
      'transition:transform 0.25s ease,opacity 0.25s ease;opacity:0;transform:translateY(16px);';

    const actionHtml = mode === 'android'
      ? '<button type="button" id="rc-pwa-install-btn" style="background:#16a34a;color:#ffffff;border:none;border-radius:10px;padding:8px 14px;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;box-shadow:0 4px 12px rgba(22,163,74,0.3);">Install</button>'
      : '';

    const subText = mode === 'android'
      ? 'Quick launch • Works like a native app'
      : 'Tap <strong>Share</strong> <span style="font-size:12px;">⎋</span> → <strong>Add to Home Screen</strong>';

    el.innerHTML =
      '<img src="assets/icons/icon-192.png?v=3.6" alt="AwsmResume" width="44" height="44" style="width:44px;height:44px;border-radius:12px;flex-shrink:0;border:1px solid #bbf7d0;display:block;object-fit:cover;" />' +
      '<div style="flex:1;min-width:0;">' +
        '<div style="font-size:13px;font-weight:800;color:#052e16;line-height:1.2;">Install AwsmResume App</div>' +
        '<div style="font-size:11px;color:#166534;margin-top:2px;line-height:1.3;">' + subText + '</div>' +
      '</div>' +
      actionHtml +
      '<button type="button" id="rc-pwa-close-btn" aria-label="Dismiss install banner" style="background:#f0fdf4;color:#166534;border:1px solid #bbf7d0;border-radius:8px;width:28px;height:28px;cursor:pointer;font-size:14px;line-height:1;display:flex;align-items:center;justify-content:center;flex-shrink:0;">✕</button>';

    document.body.appendChild(el);
    bannerEl = el;

    requestAnimationFrame(function () {
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    });

    const closeBtn = document.getElementById('rc-pwa-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        setDismissed();
        removeBanner();
      });
    }

    const installBtn = document.getElementById('rc-pwa-install-btn');
    if (installBtn) {
      installBtn.addEventListener('click', async function () {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        try {
          const choice = await deferredPrompt.userChoice;
          if (choice && choice.outcome === 'accepted') {
            removeBanner();
          }
        } catch (err) {}
        deferredPrompt = null;
      });
    }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in global.navigator)) return;
    const proto = global.location && global.location.protocol;
    if (proto !== 'https:' && proto !== 'http:') return;
    global.addEventListener('load', function () {
      global.navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  function init() {
    registerServiceWorker();
    if (isStandalone()) return;

    global.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      if (!isDismissed()) {
        setTimeout(function () { showBanner('android'); }, 1200);
      }
    });

    global.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      removeBanner();
    });

    // iOS Safari fallback banner
    if (isIosSafari() && !isDismissed()) {
      setTimeout(function () { showBanner('ios'); }, 2200);
    }
  }

  init();

  global.RC = global.RC || {};
  global.RC.pwa = {
    showBanner: showBanner,
    removeBanner: removeBanner,
    isStandalone: isStandalone
  };
})(window);
