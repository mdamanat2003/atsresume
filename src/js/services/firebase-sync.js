/**
 * ResumeCraft Pro — Firebase Auth & Cloud Firestore Live Sync Bridge
 * ------------------------------------------------------------------
 * Uses Firebase v10 Compat CDN SDK (zero build step, works on Spark Free tier).
 * Automatically falls back to localStorage mode if SDK/config is unavailable.
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  const cfg = global.RC.CONFIG || {};
  const u = global.RC.utils;

  let app = null;
  let fbAuth = null;
  let db = null;
  let initialized = false;
  let adminUnsubs = [];
  let userUnsub = null;
  let userPaymentsUnsub = null;
  let settingsUnsub = null;
  let lastOwnUserSnapshot = null;
  let ownPayMap = {};
  let ownPayFirstLoad = true;

  function hasConfig() {
    return Boolean(cfg.FIREBASE_CONFIG && cfg.FIREBASE_CONFIG.apiKey && cfg.FIREBASE_CONFIG.projectId);
  }

  function isReady() {
    return Boolean(initialized && fbAuth && db);
  }

  function isAdminEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    const list = Array.isArray(cfg.ADMIN_EMAILS) ? cfg.ADMIN_EMAILS : [];
    return Boolean(clean && list.some(function (e) { return String(e).trim().toLowerCase() === clean; }));
  }

  function friendlyAuthError(err) {
    const code = (err && err.code) || '';
    if (code === 'auth/email-already-in-use') return 'An account with this email already exists. Please sign in.';
    if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
    if (code === 'auth/weak-password') return 'Password must be at least 6 characters.';
    if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
      return 'Incorrect email or password. Please try again.';
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return 'Google Sign-In popup was closed before completing.';
    }
    if (code === 'auth/popup-blocked') {
      return 'Popup blocked by browser. Please allow popups for this site and try again.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'This domain is not authorized in Firebase Console → Authentication → Settings → Authorized domains.';
    }
    if (code === 'auth/network-request-failed') {
      return 'Network error. Please check your internet connection.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many attempts. Please wait a minute and try again.';
    }
    return (err && err.message) ? err.message : 'Authentication failed. Please try again.';
  }

  function docToObj(doc) {
    const data = doc.data() || {};
    return Object.assign({ id: doc.id }, data);
  }

  function subscribeGlobalSettings() {
    if (!db || settingsUnsub) return;
    settingsUnsub = db.collection('settings').doc('global').onSnapshot(function (snap) {
      if (!snap.exists || !global.RC.auth) return;
      global.RC.auth._applyCloudSettings(snap.data() || {});
    }, function () {});
  }

  function subscribeOwnPayments(uid) {
    if (!db || !uid) return;
    if (userPaymentsUnsub) { userPaymentsUnsub(); userPaymentsUnsub = null; }
    ownPayMap = {};
    ownPayFirstLoad = true;

    userPaymentsUnsub = db.collection('payments').where('userId', '==', uid).onSnapshot(function (snap) {
      const list = snap.docs.map(docToObj).sort(function (a, b) {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });

      if (!ownPayFirstLoad && global.RC.notify && typeof snap.docChanges === 'function') {
        snap.docChanges().forEach(function (change) {
          const pay = docToObj(change.doc);
          const prevStatus = ownPayMap[pay.id];
          if (change.type === 'modified' && prevStatus === 'pending' && pay.status === 'paid') {
            global.RC.notify.send({
              title: 'Payment Approved!',
              body: (pay.planName || 'Your plan') + ' is now unlocked. Download your clean PDF!',
              tag: 'pay-ok-' + pay.id,
              url: 'builder.html',
              kind: 'success'
            });
          } else if (change.type === 'modified' && prevStatus === 'pending' && pay.status === 'rejected') {
            global.RC.notify.send({
              title: 'Payment Could Not Be Verified',
              body: 'Order ' + (pay.orderId || pay.id) + ' was rejected. Tap Help if you paid.',
              tag: 'pay-rej-' + pay.id,
              url: 'builder.html?modal=help',
              kind: 'warn'
            });
          }
        });
      }

      const nextMap = {};
      list.forEach(function (p) { nextMap[p.id] = p.status; });
      ownPayMap = nextMap;
      ownPayFirstLoad = false;

      if (global.RC.auth && !document.getElementById('admin-page-root')) {
        global.RC.auth._setCloudCollection('payments', list);
      }
    }, function () {});
  }

  function subscribeOwnUser(uid) {
    if (!db) return;
    if (userUnsub) { userUnsub(); userUnsub = null; }
    lastOwnUserSnapshot = null;

    userUnsub = db.collection('users').doc(uid).onSnapshot(function (snap) {
      if (!snap.exists || !global.RC.auth) return;
      const usr = docToObj(snap);

      // Notify user in real time if Admin granted Pro / credits (ignore initial load)
      if (lastOwnUserSnapshot && global.RC.notify && !document.getElementById('admin-page-root')) {
        const prev = lastOwnUserSnapshot;
        const grewCredits = Number(usr.credits || 0) > Number(prev.credits || 0);
        const expNow = usr.subscriptionExpiry ? new Date(usr.subscriptionExpiry).getTime() : 0;
        const expPrev = prev.subscriptionExpiry ? new Date(prev.subscriptionExpiry).getTime() : 0;
        const grewSub = expNow > expPrev && usr.plan !== 'free';
        if (grewSub) {
          global.RC.notify.send({
            title: 'Pro Access Unlocked!',
            body: (usr.planLabel || usr.plan) + ' is now active. Watermark removed!',
            tag: 'plan-active-' + uid,
            url: 'builder.html',
            kind: 'success'
          });
        } else if (grewCredits && !grewSub) {
          global.RC.notify.send({
            title: 'PDF Credit Added!',
            body: 'You now have ' + usr.credits + ' clean PDF credit(s).',
            tag: 'credit-ok-' + uid,
            url: 'builder.html',
            kind: 'success'
          });
        }
      }
      lastOwnUserSnapshot = usr;

      global.RC.auth._upsertCloudUser(usr, true);
      if (global.RC.auth.isAdmin(usr) && document.getElementById('admin-page-root')) {
        subscribeAdminData();
      }
    }, function () {});

    if (!document.getElementById('admin-page-root')) {
      subscribeOwnPayments(uid);
    }
  }

  function unsubscribeAdminData() {
    adminUnsubs.forEach(function (fn) { try { fn(); } catch (e) {} });
    adminUnsubs = [];
  }

  function subscribeAdminData() {
    if (!isReady() || adminUnsubs.length > 0) return;

    const refreshAdminUi = function () {
      if (global.RC.admin && document.getElementById('admin-page-root')) {
        global.RC.admin.render();
      }
    };

    let usersFirst = true;
    adminUnsubs.push(
      db.collection('users').onSnapshot(function (snap) {
        if (!usersFirst && global.RC.notify && typeof snap.docChanges === 'function') {
          snap.docChanges().forEach(function (change) {
            if (change.type === 'added') {
              const usr = docToObj(change.doc);
              global.RC.notify.send({
                title: 'New User Joined',
                body: (usr.name || usr.email || 'A user') + ' (' + (usr.provider || 'email') + ')',
                tag: 'new-user-' + usr.id,
                url: 'admin.html',
                kind: 'admin'
              });
            }
          });
        }
        usersFirst = false;
        const list = snap.docs.map(docToObj);
        global.RC.auth._setCloudCollection('users', list);
        refreshAdminUi();
      }, function () {})
    );

    let payFirst = true;
    adminUnsubs.push(
      db.collection('payments').onSnapshot(function (snap) {
        if (!payFirst && global.RC.notify && typeof snap.docChanges === 'function') {
          snap.docChanges().forEach(function (change) {
            if (change.type === 'added') {
              const pay = docToObj(change.doc);
              if (pay.status === 'pending') {
                global.RC.notify.send({
                  title: 'New UPI Payment Pending!',
                  body: (pay.planName || 'Plan') + ' ₹' + (pay.amount || 0) + ' • UTR: ' + (pay.utr || pay.orderId || pay.id),
                  tag: 'new-pay-' + pay.id,
                  url: 'admin.html',
                  kind: 'admin'
                });
              }
            }
          });
        }
        payFirst = false;
        const list = snap.docs.map(docToObj).sort(function (a, b) {
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        });
        global.RC.auth._setCloudCollection('payments', list);
        refreshAdminUi();
      }, function () {})
    );

    adminUnsubs.push(
      db.collection('tokens').onSnapshot(function (snap) {
        const list = snap.docs.map(docToObj).sort(function (a, b) {
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        });
        global.RC.auth._setCloudCollection('tokens', list);
        refreshAdminUi();
      }, function () {})
    );

    let ticketsFirst = true;
    adminUnsubs.push(
      db.collection('tickets').onSnapshot(function (snap) {
        if (!ticketsFirst && global.RC.notify && typeof snap.docChanges === 'function') {
          snap.docChanges().forEach(function (change) {
            if (change.type === 'added') {
              const tkt = docToObj(change.doc);
              if (tkt.status === 'open') {
                global.RC.notify.send({
                  title: 'New Help Ticket',
                  body: (tkt.topic || 'Support') + ' — ' + (tkt.name || 'User'),
                  tag: 'new-tkt-' + tkt.id,
                  url: 'admin.html',
                  kind: 'admin'
                });
              }
            }
          });
        }
        ticketsFirst = false;
        const list = snap.docs.map(docToObj).sort(function (a, b) {
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        });
        global.RC.auth._setCloudCollection('tickets', list);
        refreshAdminUi();
      }, function () {})
    );
  }

  async function refreshAdminData() {
    if (!isReady()) return false;
    try {
      const [uSnap, pSnap, tSnap, kSnap, sSnap] = await Promise.all([
        db.collection('users').get(),
        db.collection('payments').get(),
        db.collection('tokens').get(),
        db.collection('tickets').get(),
        db.collection('settings').doc('global').get()
      ]);
      global.RC.auth._setCloudCollection('users', uSnap.docs.map(docToObj));
      global.RC.auth._setCloudCollection('payments', pSnap.docs.map(docToObj).sort(function (a, b) {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }));
      global.RC.auth._setCloudCollection('tokens', tSnap.docs.map(docToObj).sort(function (a, b) {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }));
      global.RC.auth._setCloudCollection('tickets', kSnap.docs.map(docToObj).sort(function (a, b) {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }));
      if (sSnap.exists) global.RC.auth._applyCloudSettings(sSnap.data() || {});
      if (global.RC.admin && document.getElementById('admin-page-root')) global.RC.admin.render();
      return true;
    } catch (e) {
      return false;
    }
  }

  async function upsertUserProfile(fbUser, provider, displayNameOverride, incrementLogin) {
    const ref = db.collection('users').doc(fbUser.uid);
    const nowIso = new Date().toISOString();
    const snap = await ref.get();
    let profile;

    if (!snap.exists) {
      const cleanName = String(displayNameOverride || fbUser.displayName || '').trim() ||
        (u && u.nameFromEmail ? u.nameFromEmail(fbUser.email || '') : 'User');
      profile = {
        id: fbUser.uid,
        name: cleanName,
        email: String(fbUser.email || '').toLowerCase(),
        provider: provider || 'email',
        role: 'user',
        plan: 'free',
        planLabel: 'Free',
        credits: 0,
        subscriptionExpiry: null,
        downloads: 0,
        loginCount: 1,
        lastLoginAt: nowIso,
        createdAt: nowIso
      };
      await ref.set(profile);
    } else {
      const existing = snap.data() || {};
      const patch = { lastLoginAt: nowIso };
      if (incrementLogin) {
        patch.loginCount = (Number(existing.loginCount) || 0) + 1;
      }
      if (displayNameOverride && !existing.name) {
        patch.name = displayNameOverride;
      }
      await ref.update(patch);
      profile = Object.assign({ id: fbUser.uid }, existing, patch);
    }

    global.RC.auth._upsertCloudUser(profile, true);
    subscribeOwnUser(fbUser.uid);
    if (global.RC.auth.isAdmin(profile) && document.getElementById('admin-page-root')) {
      subscribeAdminData();
    }
    return profile;
  }

  async function signUpWithEmail(name, email, password) {
    const cleanName = String(name || '').trim();
    if (cleanName.length < 2) return { ok: false, error: 'Please enter your full name.' };
    const emailCheck = u.validateEmail(email);
    if (!emailCheck.ok) return { ok: false, error: emailCheck.error, suggestion: emailCheck.suggestion || '' };
    if (!password || String(password).length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };

    try {
      const cred = await fbAuth.createUserWithEmailAndPassword(emailCheck.email, password);
      try { await cred.user.updateProfile({ displayName: cleanName }); } catch (e) {}
      const profile = await upsertUserProfile(cred.user, 'email', cleanName, false);
      return { ok: true, user: profile };
    } catch (err) {
      return { ok: false, error: friendlyAuthError(err) };
    }
  }

  async function signInWithEmail(email, password) {
    const emailCheck = u.validateEmail(email);
    if (!emailCheck.ok) return { ok: false, error: emailCheck.error, suggestion: emailCheck.suggestion || '' };
    if (!password) return { ok: false, error: 'Please enter your password.' };

    try {
      const cred = await fbAuth.signInWithEmailAndPassword(emailCheck.email, password);
      const profile = await upsertUserProfile(cred.user, 'email', '', true);
      return { ok: true, user: profile };
    } catch (err) {
      return { ok: false, error: friendlyAuthError(err) };
    }
  }

  async function signInWithGoogle() {
    try {
      const provider = new global.firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await fbAuth.signInWithPopup(provider);
      const profile = await upsertUserProfile(cred.user, 'google', cred.user.displayName || '', true);
      return { ok: true, user: profile };
    } catch (err) {
      return { ok: false, error: friendlyAuthError(err) };
    }
  }

  async function signOut() {
    unsubscribeAdminData();
    if (userUnsub) { userUnsub(); userUnsub = null; }
    if (userPaymentsUnsub) { userPaymentsUnsub(); userPaymentsUnsub = null; }
    lastOwnUserSnapshot = null;
    ownPayMap = {};
    if (fbAuth) {
      try { await fbAuth.signOut(); } catch (e) {}
    }
    global.RC.auth._clearSessionOnly();
  }

  // ---- Firestore Write Mirrors (called by auth.js on mutations) ----
  function syncUserPatch(uid, patch) {
    if (!isReady() || !uid) return;
    db.collection('users').doc(uid).set(patch, { merge: true }).catch(function () {});
  }

  function syncPaymentDoc(txn) {
    if (!isReady() || !txn || !txn.id) return;
    db.collection('payments').doc(txn.id).set(txn, { merge: true }).catch(function () {});
  }

  function syncTokenDoc(tok) {
    if (!isReady() || !tok || !tok.id) return;
    db.collection('tokens').doc(tok.id).set(tok, { merge: true }).catch(function () {});
  }

  function deleteTokenDoc(tokenId) {
    if (!isReady() || !tokenId) return;
    db.collection('tokens').doc(tokenId).delete().catch(function () {});
  }

  function syncTicketDoc(ticket) {
    if (!isReady() || !ticket || !ticket.id) return;
    db.collection('tickets').doc(ticket.id).set(ticket, { merge: true }).catch(function () {});
  }

  function deleteTicketDoc(ticketId) {
    if (!isReady() || !ticketId) return;
    db.collection('tickets').doc(ticketId).delete().catch(function () {});
  }

  function syncSettingsDoc(settingsObj) {
    if (!isReady() || !settingsObj) return;
    db.collection('settings').doc('global').set(settingsObj, { merge: true }).catch(function () {});
  }

  function init() {
    if (initialized || !hasConfig() || !global.firebase || !global.firebase.initializeApp) return false;
    try {
      app = global.firebase.apps && global.firebase.apps.length
        ? global.firebase.app()
        : global.firebase.initializeApp(cfg.FIREBASE_CONFIG);
      fbAuth = global.firebase.auth();
      db = global.firebase.firestore();
      initialized = true;

      subscribeGlobalSettings();

      fbAuth.onAuthStateChanged(function (fbUser) {
        if (!fbUser) {
          unsubscribeAdminData();
          if (userUnsub) { userUnsub(); userUnsub = null; }
          if (userPaymentsUnsub) { userPaymentsUnsub(); userPaymentsUnsub = null; }
          lastOwnUserSnapshot = null;
          ownPayMap = {};
          if (global.RC.auth) global.RC.auth._clearSessionOnly();
          if (global.RC.admin && document.getElementById('admin-page-root')) global.RC.admin.render();
          return;
        }
        // Refresh own user doc without inflating loginCount on simple page reload
        upsertUserProfile(
          fbUser,
          fbUser.providerData && fbUser.providerData[0] && fbUser.providerData[0].providerId === 'google.com' ? 'google' : 'email',
          '',
          false
        ).catch(function () {});
      });

      return true;
    } catch (err) {
      initialized = false;
      return false;
    }
  }

  init();

  global.RC.cloud = {
    isConfigured: hasConfig,
    isReady: isReady,
    init: init,
    signUpWithEmail: signUpWithEmail,
    signInWithEmail: signInWithEmail,
    signInWithGoogle: signInWithGoogle,
    signOut: signOut,
    subscribeAdminData: subscribeAdminData,
    unsubscribeAdminData: unsubscribeAdminData,
    refreshAdminData: refreshAdminData,
    syncUserPatch: syncUserPatch,
    syncPaymentDoc: syncPaymentDoc,
    syncTokenDoc: syncTokenDoc,
    deleteTokenDoc: deleteTokenDoc,
    syncTicketDoc: syncTicketDoc,
    deleteTicketDoc: deleteTicketDoc,
    syncSettingsDoc: syncSettingsDoc
  };
})(window);
