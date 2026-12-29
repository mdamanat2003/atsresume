/**
 * ResumeCraft Pro — Real-Time Browser & Mobile Notification Service
 * ------------------------------------------------------------------
 * - Uses Service Worker `showNotification()` first (required for Android Chrome!)
 *   with automatic fallback to Desktop `new Notification()`.
 * - Plays subtle synthesized Web Audio chimes (zero external mp3 files).
 * - Always pairs with in-app toast so notifications work even if OS alerts are blocked.
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  let audioCtx = null;

  function isSupported() {
    return typeof global.Notification !== 'undefined';
  }

  function getPermission() {
    if (!isSupported()) return 'unsupported';
    return global.Notification.permission; // 'default' | 'granted' | 'denied'
  }

  async function requestPermission() {
    if (!isSupported()) {
      return { ok: false, permission: 'unsupported', error: 'Notifications are not supported on this browser. On iPhone/iPad, install the app to Home Screen first.' };
    }
    try {
      const res = await global.Notification.requestPermission();
      if (res === 'granted') {
        playTone('success');
        return { ok: true, permission: 'granted' };
      }
      return {
        ok: false,
        permission: res,
        error: res === 'denied'
          ? 'Notifications are blocked in browser settings. Enable them from the address bar lock icon.'
          : 'Permission dismissed.'
      };
    } catch (err) {
      return { ok: false, permission: getPermission(), error: 'Could not request notification permission.' };
    }
  }

  function playTone(kind) {
    try {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});

      const now = audioCtx.currentTime;
      const notes = kind === 'success'
        ? [{ f: 587.33, t: 0, d: 0.14 }, { f: 880, t: 0.12, d: 0.22 }]
        : kind === 'warn'
          ? [{ f: 330, t: 0, d: 0.18 }, { f: 261.63, t: 0.16, d: 0.22 }]
          : [{ f: 659.25, t: 0, d: 0.12 }, { f: 987.77, t: 0.13, d: 0.16 }];

      notes.forEach(function (n) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        gain.gain.setValueAtTime(0.0001, now + n.t);
        gain.gain.exponentialRampToValueAtTime(0.11, now + n.t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.03);
      });
    } catch (e) {}
  }

  async function showOsNotification(title, options) {
    if (getPermission() !== 'granted') return false;
    const opts = Object.assign({
      icon: 'assets/icons/icon-192.png',
      badge: 'assets/icons/icon-192.png',
      vibrate: [160, 80, 160],
      renotify: true
    }, options || {});

    // Android Chrome requires ServiceWorkerRegistration.showNotification()
    try {
      if (global.navigator && global.navigator.serviceWorker) {
        const reg = await global.navigator.serviceWorker.getRegistration();
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, opts);
          return true;
        }
      }
    } catch (e) {}

    // Fallback for desktop browsers without active SW
    try {
      const n = new global.Notification(title, opts);
      n.onclick = function () {
        try { global.focus(); } catch (e) {}
        if (opts.data && opts.data.url && global.location.href.indexOf(opts.data.url) === -1) {
          global.location.href = opts.data.url;
        }
        n.close();
      };
      return true;
    } catch (e) {
      return false;
    }
  }

  async function send(opts) {
    const o = opts || {};
    const title = String(o.title || 'ResumeCraft Pro');
    const body = String(o.body || '');
    const kind = o.kind || 'admin'; // 'admin' | 'success' | 'warn'
    const toastType = kind === 'success' ? 'success' : (kind === 'warn' ? 'warning' : 'info');

    // In-app toast + subtle chime
    if (global.RC.utils && typeof global.RC.utils.toast === 'function') {
      global.RC.utils.toast(title + (body ? ' — ' + body : ''), toastType, 5200);
    }
    if (o.sound !== false) {
      playTone(kind);
    }

    // OS / Mobile notification
    await showOsNotification(title, {
      body: body,
      tag: o.tag || ('rc-' + Date.now()),
      data: { url: o.url || 'builder.html' }
    });
  }

  global.RC.notify = {
    isSupported: isSupported,
    getPermission: getPermission,
    requestPermission: requestPermission,
    playTone: playTone,
    send: send
  };
})(window);
