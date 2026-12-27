/**
 * ResumeCraft Pro — Multi-Layer Anti-Screenshot & Unpaid Preview Protection
 * --------------------------------------------------------------------------
 * Active for free/unauthenticated users (controlled globally by Admin toggles):
 *   1. Dynamic diagonal SVG watermark across the A4 preview
 *   2. Disabled right-click context menu, text selection, drag & copy on preview
 *   3. Shortcut blocking (PrintScreen, Ctrl/Cmd+P, Ctrl/Cmd+S, Ctrl+Shift+S)
 *   4. Automatic blur shield on window blur / tab visibilitychange
 *   5. Print-CSS blocking (@media print hides resume when locked)
 * Immediately removed once the user activates a subscription, holds credits, or signs in as Admin.
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  let initialized = false;
  let flashTimer = null;
  let blurActive = false;

  function buildWatermarkSvg(labelText) {
    const safe = String(labelText || 'RESUMECRAFT PRO • PREVIEW ONLY')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="340" height="220" viewBox="0 0 340 220">' +
        '<g transform="rotate(-28 170 110)">' +
          '<text x="170" y="96" text-anchor="middle" fill="rgba(6,78,59,0.12)" font-family="Inter,Arial,sans-serif" font-size="14" font-weight="800" letter-spacing="1.6">' + safe + '</text>' +
          '<text x="170" y="118" text-anchor="middle" fill="rgba(22,163,74,0.14)" font-family="Inter,Arial,sans-serif" font-size="10.5" font-weight="700" letter-spacing="2">UPGRADE TO DOWNLOAD CLEAN PDF</text>' +
        '</g>' +
      '</svg>';
    return 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
  }

  function isLocked() {
    if (!global.RC.auth) return true;
    return !global.RC.auth.isPreviewUnlocked();
  }

  function apply() {
    const auth = global.RC.auth;
    if (!auth) return;
    const settings = auth.getSettings();
    const user = auth.getCurrentUser();
    const locked = !auth.isPreviewUnlocked();

    const previewPane = document.getElementById('preview-stage');
    const wmOverlay = document.getElementById('preview-watermark');
    const blurShield = document.getElementById('preview-blur-shield');
    const statusChip = document.getElementById('security-status-chip');

    // Toggle global body class for @media print lock
    document.body.classList.toggle('rc-print-locked', locked);

    if (previewPane) {
      previewPane.classList.toggle('rc-protected-preview', locked);
      previewPane.classList.toggle('rc-unlocked-preview', !locked);
    }

    if (wmOverlay) {
      if (locked && settings.watermarkEnabled) {
        const tag = user ? ('PREVIEW • ' + user.email.toUpperCase()) : 'RESUMECRAFT PRO • UNPAID PREVIEW';
        wmOverlay.style.backgroundImage = buildWatermarkSvg(tag);
        wmOverlay.classList.remove('hidden');
      } else {
        wmOverlay.classList.add('hidden');
      }
    }

    if (blurShield) {
      if (locked && settings.blurShieldEnabled && blurActive) {
        blurShield.classList.remove('hidden');
      } else {
        blurShield.classList.add('hidden');
      }
    }

    if (statusChip) {
      if (!locked) {
        statusChip.innerHTML = '<i class="fa-solid fa-lock-open text-emerald-600"></i><span class="text-emerald-800">Clean PDF Unlocked</span>';
        statusChip.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-100 border border-emerald-300';
      } else {
        statusChip.innerHTML = '<i class="fa-solid fa-shield-halved text-amber-600"></i><span class="text-amber-800">Protected Preview</span>';
        statusChip.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-100 border border-amber-300';
      }
    }
  }

  function triggerTemporaryShield(reason) {
    const auth = global.RC.auth;
    if (!auth || auth.isPreviewUnlocked()) return;
    if (!auth.getSettings().blurShieldEnabled) return;
    blurActive = true;
    apply();
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () {
      if (document.hasFocus() && !document.hidden) {
        blurActive = false;
        apply();
      }
    }, 1800);
    if (reason && global.RC.utils) {
      global.RC.utils.toast(reason, 'warning', 2800);
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;

    const previewPane = document.getElementById('preview-stage');
    const blockPreviewEvent = function (e) {
      if (!isLocked()) return;
      e.preventDefault();
      e.stopPropagation();
      global.RC.utils.toast('Protected preview: Upgrade to copy, save, or export cleanly.', 'warning', 2400);
    };

    if (previewPane) {
      previewPane.addEventListener('contextmenu', blockPreviewEvent);
      previewPane.addEventListener('copy', blockPreviewEvent);
      previewPane.addEventListener('cut', blockPreviewEvent);
      previewPane.addEventListener('dragstart', function (e) {
        if (isLocked()) e.preventDefault();
      });
    }

    // Intercept shortcuts globally when locked
    document.addEventListener('keydown', function (e) {
      if (!isLocked()) return;
      const key = String(e.key || '').toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // PrintScreen
      if (key === 'printscreen' || e.keyCode === 44) {
        e.preventDefault();
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText('ResumeCraft Pro — Upgrade to download watermark-free PDF.');
          }
        } catch (err) {}
        triggerTemporaryShield('Screenshots are restricted on unpaid previews. Upgrade for clean PDF export.');
        return;
      }

      // Ctrl/Cmd + P (Print)
      if (ctrlOrMeta && key === 'p') {
        e.preventDefault();
        e.stopPropagation();
        global.RC.utils.toast('Direct printing is locked. Use Download PDF after upgrading.', 'warning', 3000);
        if (global.RC.app && global.RC.app.handleBlockedExport) {
          global.RC.app.handleBlockedExport();
        }
        return;
      }

      // Ctrl/Cmd + S or Ctrl+Shift+S (Save / Screenshot)
      if (ctrlOrMeta && key === 's') {
        e.preventDefault();
        e.stopPropagation();
        global.RC.utils.toast('Saving preview is disabled for free plans. Upgrade to download PDF.', 'warning', 2800);
        return;
      }

      // Win+Shift+S / Cmd+Shift+3/4/5 deterrence
      if ((e.metaKey && e.shiftKey && ['3', '4', '5', 's'].indexOf(key) !== -1) || (e.ctrlKey && e.shiftKey && key === 's')) {
        triggerTemporaryShield('Screen capture shortcut detected. Preview temporarily shielded.');
      }
    }, true);

    // Block Ctrl+P via beforeprint safety net
    window.addEventListener('beforeprint', function () {
      if (isLocked()) {
        global.RC.utils.toast('Printing is blocked on unpaid previews.', 'error', 3000);
      }
    });

    // Blur shield on window blur / tab switch
    window.addEventListener('blur', function () {
      if (!isLocked()) return;
      const settings = global.RC.auth.getSettings();
      if (!settings.blurShieldEnabled) return;
      // Don't blur if user is interacting with a browser prompt/modal inside the app or file picker
      blurActive = true;
      apply();
    });

    window.addEventListener('focus', function () {
      if (blurActive) {
        blurActive = false;
        apply();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (!isLocked()) return;
      const settings = global.RC.auth.getSettings();
      if (!settings.blurShieldEnabled) return;
      blurActive = document.hidden;
      apply();
    });

    apply();
  }

  global.RC.security = {
    init: init,
    apply: apply,
    isLocked: isLocked
  };
})(window);
