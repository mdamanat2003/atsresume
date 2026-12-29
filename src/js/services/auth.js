/**
 * ResumeCraft Pro — Authentication, Subscription & Payment Gate
 * ------------------------------------------------------------------
 * Local mode works out-of-the-box with localStorage persistence &
 * pre-seeded Admin/User accounts for immediate testing.
 * Ready to wire to Firebase Auth + Firestore + Razorpay webhooks.
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  const u = global.RC.utils;
  const cfg = global.RC.CONFIG;

  function isCloudEnabled() {
    return Boolean(cfg.FIREBASE_CONFIG && cfg.FIREBASE_CONFIG.apiKey && cfg.FIREBASE_CONFIG.projectId);
  }

  function cloudReady() {
    return Boolean(global.RC.cloud && global.RC.cloud.isReady());
  }

  function seedInitialData() {
    // When Firebase Cloud mode is configured, never inject fake demo accounts/payments/tokens
    if (isCloudEnabled()) {
      if (!u.safeStorageGet(cfg.STORAGE_KEYS.USERS, null)) u.safeStorageSet(cfg.STORAGE_KEYS.USERS, []);
      if (!u.safeStorageGet(cfg.STORAGE_KEYS.PAYMENTS, null)) u.safeStorageSet(cfg.STORAGE_KEYS.PAYMENTS, []);
      if (!u.safeStorageGet(cfg.STORAGE_KEYS.TOKENS, null)) u.safeStorageSet(cfg.STORAGE_KEYS.TOKENS, []);
      if (!u.safeStorageGet(cfg.STORAGE_KEYS.SETTINGS, null)) {
        u.safeStorageSet(cfg.STORAGE_KEYS.SETTINGS, {
          watermarkEnabled: true,
          blurShieldEnabled: true,
          upiId: '',
          payeeName: 'ResumeCraft Pro',
          adminWhatsapp: '',
          upiQrImage: cfg.DEFAULT_UPI_QR_IMAGE || 'assets/payments/upi-qr.jpg'
        });
      }
      return;
    }

    let users = u.safeStorageGet(cfg.STORAGE_KEYS.USERS, null);
    if (!users || !Array.isArray(users) || !users.length) {
      const now = Date.now();
      const day = 86400000;
      users = [
        {
          id: 'usr_admin_1',
          name: 'Admin Director',
          email: 'admin@resumecraft.pro',
          passwordHash: u.demoHash('Admin@123'),
          provider: 'email',
          role: 'admin',
          plan: 'yearly',
          planLabel: 'Admin Unlimited',
          credits: 999,
          subscriptionExpiry: new Date(now + 3650 * day).toISOString(),
          downloads: 18,
          createdAt: new Date(now - 90 * day).toISOString()
        },
        {
          id: 'usr_demo_1',
          name: 'Kavya Menon',
          email: 'kavya.menon@example.com',
          passwordHash: u.demoHash('Demo@123'),
          provider: 'google',
          role: 'user',
          plan: 'monthly',
          planLabel: 'Pro Monthly',
          credits: 0,
          subscriptionExpiry: new Date(now + 22 * day).toISOString(),
          downloads: 6,
          createdAt: new Date(now - 14 * day).toISOString()
        },
        {
          id: 'usr_demo_2',
          name: 'Arjun Patel',
          email: 'arjun.patel@example.com',
          passwordHash: u.demoHash('Demo@123'),
          provider: 'email',
          role: 'user',
          plan: 'yearly',
          planLabel: 'Pro Yearly',
          credits: 0,
          subscriptionExpiry: new Date(now + 310 * day).toISOString(),
          downloads: 12,
          createdAt: new Date(now - 55 * day).toISOString()
        },
        {
          id: 'usr_demo_3',
          name: 'Neha Verma',
          email: 'neha.verma@example.com',
          passwordHash: u.demoHash('Demo@123'),
          provider: 'google',
          role: 'user',
          plan: 'free',
          planLabel: 'Free',
          credits: 0,
          subscriptionExpiry: null,
          downloads: 0,
          createdAt: new Date(now - 5 * day).toISOString()
        },
        {
          id: 'usr_demo_4',
          name: 'Ritesh Kumar',
          email: 'ritesh.k@example.com',
          passwordHash: u.demoHash('Demo@123'),
          provider: 'email',
          role: 'user',
          plan: 'single',
          planLabel: 'Single Pass',
          credits: 1,
          subscriptionExpiry: null,
          downloads: 1,
          createdAt: new Date(now - 2 * day).toISOString()
        }
      ];
      u.safeStorageSet(cfg.STORAGE_KEYS.USERS, users);
    }

    let payments = u.safeStorageGet(cfg.STORAGE_KEYS.PAYMENTS, null);
    if (!payments || !Array.isArray(payments)) {
      const now = Date.now();
      const day = 86400000;
      payments = [
        {
          id: 'TXN_RC_908142',
          userId: 'usr_demo_4',
          userEmail: 'ritesh.k@example.com',
          planId: 'single',
          planName: 'Single Resume Pass',
          method: 'UPI (GPay)',
          amount: 19,
          status: 'paid',
          createdAt: new Date(now - 2 * day).toISOString()
        },
        {
          id: 'TXN_RC_907881',
          userId: 'usr_demo_1',
          userEmail: 'kavya.menon@example.com',
          planId: 'monthly',
          planName: '1 Month Unlimited',
          method: 'UPI (PhonePe)',
          amount: 99,
          status: 'paid',
          createdAt: new Date(now - 8 * day).toISOString()
        },
        {
          id: 'TXN_RC_904215',
          userId: 'usr_demo_2',
          userEmail: 'arjun.patel@example.com',
          planId: 'yearly',
          planName: '1 Year Unlimited',
          method: 'Card (•••• 4242)',
          amount: 399,
          status: 'paid',
          createdAt: new Date(now - 55 * day).toISOString()
        }
      ];
      u.safeStorageSet(cfg.STORAGE_KEYS.PAYMENTS, payments);
    }

    let settings = u.safeStorageGet(cfg.STORAGE_KEYS.SETTINGS, null);
    if (!settings) {
      settings = {
        watermarkEnabled: true,
        blurShieldEnabled: true,
        upiId: '',
        payeeName: 'ResumeCraft Pro',
        adminWhatsapp: '',
        upiQrImage: cfg.DEFAULT_UPI_QR_IMAGE || 'assets/payments/upi-qr.jpg'
      };
      u.safeStorageSet(cfg.STORAGE_KEYS.SETTINGS, settings);
    }

    let tokens = u.safeStorageGet(cfg.STORAGE_KEYS.TOKENS, null);
    if (!tokens || !Array.isArray(tokens)) {
      const now = Date.now();
      tokens = [
        {
          id: 'tok_seed_1',
          code: 'WELCOME-1PDF',
          label: 'Welcome Free Resume (1 PDF)',
          planType: 'single',
          creditsGranted: 1,
          durationDays: 0,
          expiresAt: new Date(now + 30 * 86400000).toISOString(),
          maxUses: 25,
          usedCount: 0,
          usedBy: [],
          active: true,
          createdBy: 'admin@resumecraft.pro',
          createdAt: new Date(now).toISOString()
        }
      ];
      u.safeStorageSet(cfg.STORAGE_KEYS.TOKENS, tokens);
    }
  }

  function getUsers() {
    seedInitialData();
    return u.safeStorageGet(cfg.STORAGE_KEYS.USERS, []);
  }

  function saveUsers(users) {
    u.safeStorageSet(cfg.STORAGE_KEYS.USERS, users);
  }

  function getPayments() {
    seedInitialData();
    return u.safeStorageGet(cfg.STORAGE_KEYS.PAYMENTS, []);
  }

  function savePayments(payments) {
    u.safeStorageSet(cfg.STORAGE_KEYS.PAYMENTS, payments);
  }

  function getSettings() {
    seedInitialData();
    const raw = u.safeStorageGet(cfg.STORAGE_KEYS.SETTINGS, {}) || {};
    const merged = Object.assign({
      watermarkEnabled: true,
      blurShieldEnabled: true,
      upiId: '',
      payeeName: 'ResumeCraft Pro',
      adminWhatsapp: '',
      upiQrImage: cfg.DEFAULT_UPI_QR_IMAGE || 'assets/payments/upi-qr.jpg'
    }, raw);
    // Automatically hide legacy placeholder values & fall back to bundled QR image
    if (merged.upiId === 'resumecraft@okaxis') merged.upiId = '';
    if (merged.adminWhatsapp === '919876543210') merged.adminWhatsapp = '';
    if (!merged.upiQrImage || merged.upiQrImage === 'assets/upi-qr.jpg') {
      merged.upiQrImage = cfg.DEFAULT_UPI_QR_IMAGE || 'assets/payments/upi-qr.jpg';
    }
    return merged;
  }

  function updateSettings(patch) {
    const next = Object.assign({}, getSettings(), patch);
    u.safeStorageSet(cfg.STORAGE_KEYS.SETTINGS, next);
    if (cloudReady()) global.RC.cloud.syncSettingsDoc(next);
    if (global.RC.security) global.RC.security.apply();
    return next;
  }

  // ---- Internal Cloud Sync Bridges (called by firebase-sync.js) ----
  function _upsertCloudUser(usr, setAsCurrent) {
    if (!usr || !usr.id) return;
    const users = getUsers().slice();
    const idx = users.findIndex(function (x) { return x.id === usr.id; });
    if (idx === -1) users.unshift(usr);
    else users[idx] = Object.assign({}, users[idx], usr);
    saveUsers(users);
    if (setAsCurrent) {
      u.safeStorageSet(cfg.STORAGE_KEYS.SESSION, { userId: usr.id, loginAt: new Date().toISOString() });
    }
    notifyChange();
  }

  function _clearSessionOnly() {
    localStorage.removeItem(cfg.STORAGE_KEYS.SESSION);
    notifyChange();
  }

  function _setCloudCollection(kind, list) {
    const safeList = Array.isArray(list) ? list : [];
    if (kind === 'users') saveUsers(safeList);
    else if (kind === 'payments') savePayments(safeList);
    else if (kind === 'tokens') saveTokens(safeList);
    else if (kind === 'tickets') saveSupportTickets(safeList);
    notifyChange();
  }

  function _applyCloudSettings(data) {
    if (!data || typeof data !== 'object') return;
    const next = Object.assign({}, getSettings(), data);
    u.safeStorageSet(cfg.STORAGE_KEYS.SETTINGS, next);
    if (global.RC.security) global.RC.security.apply();
    notifyChange();
  }

  function getCurrentUser() {
    seedInitialData();
    const session = u.safeStorageGet(cfg.STORAGE_KEYS.SESSION, null);
    if (!session || !session.userId) return null;
    const users = getUsers();
    return users.find(function (usr) { return usr.id === session.userId; }) || null;
  }

  function setSession(userId) {
    if (!userId) {
      localStorage.removeItem(cfg.STORAGE_KEYS.SESSION);
    } else {
      u.safeStorageSet(cfg.STORAGE_KEYS.SESSION, { userId: userId, loginAt: new Date().toISOString() });
    }
    notifyChange();
  }

  function isSubscriptionActive(user) {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if ((user.plan === 'weekly' || user.plan === 'monthly' || user.plan === 'yearly') && user.subscriptionExpiry) {
      return new Date(user.subscriptionExpiry).getTime() > Date.now();
    }
    return false;
  }

  function hasCredits(user) {
    if (!user) return false;
    return Number(user.credits || 0) > 0;
  }

  function canDownloadPdf(user) {
    const target = user !== undefined ? user : getCurrentUser();
    if (!target) return false;
    if (target.role === 'admin') return true;
    if (isSubscriptionActive(target)) return true;
    if (hasCredits(target)) return true;
    return false;
  }

  function isPreviewUnlocked() {
    return canDownloadPdf(getCurrentUser());
  }

  function isAdmin() {
    const usr = getCurrentUser();
    return Boolean(usr && usr.role === 'admin');
  }

  function getStatusLabel(user) {
    if (!user) return { text: 'Guest (Locked)', tone: 'locked' };
    if (user.role === 'admin') return { text: 'Admin', tone: 'admin' };
    if (isSubscriptionActive(user)) {
      if (user.plan === 'yearly') return { text: '1 Year Pro', tone: 'pro' };
      if (user.plan === 'weekly') return { text: '1 Week Pro', tone: 'pro' };
      return { text: '1 Month Pro', tone: 'pro' };
    }
    if (hasCredits(user)) {
      return { text: user.credits + ' PDF Credit' + (user.credits > 1 ? 's' : ''), tone: 'credit' };
    }
    return { text: 'Free Plan', tone: 'free' };
  }

  function recordLogin(users, userId) {
    const usr = users.find(function (x) { return x.id === userId; });
    if (!usr) return;
    usr.lastLoginAt = new Date().toISOString();
    usr.loginCount = (Number(usr.loginCount) || 0) + 1;
    saveUsers(users);
  }

  function loginWithEmail(email, password) {
    const emailCheck = u.validateEmail(email);
    if (!emailCheck.ok) {
      return { ok: false, error: emailCheck.error, suggestion: emailCheck.suggestion || '' };
    }
    if (!password) {
      return { ok: false, error: 'Please enter your password.' };
    }
    const cleanEmail = emailCheck.email;
    const users = getUsers();
    const user = users.find(function (usr) { return usr.email.toLowerCase() === cleanEmail; });
    if (!user) {
      return { ok: false, error: 'No account found with that email. Try signing up.' };
    }
    if (user.provider === 'google' && !user.passwordHash) {
      return { ok: false, error: 'This account uses Google Sign-In. Please click "Continue with Google".' };
    }
    if (user.passwordHash !== u.demoHash(password)) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }
    recordLogin(users, user.id);
    setSession(user.id);
    return { ok: true, user: user };
  }

  function signupWithEmail(name, email, password) {
    const cleanName = String(name || '').trim();
    if (!cleanName || cleanName.length < 2) {
      return { ok: false, error: 'Please enter your full name.' };
    }
    const emailCheck = u.validateEmail(email);
    if (!emailCheck.ok) {
      return { ok: false, error: emailCheck.error, suggestion: emailCheck.suggestion || '' };
    }
    if (!password || String(password).length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    const cleanEmail = emailCheck.email;
    const users = getUsers();
    if (users.some(function (usr) { return usr.email.toLowerCase() === cleanEmail; })) {
      return { ok: false, error: 'An account with this email already exists. Please sign in.' };
    }
    const newUser = {
      id: u.uid('usr'),
      name: cleanName,
      email: cleanEmail,
      passwordHash: u.demoHash(password),
      provider: 'email',
      role: 'user',
      plan: 'free',
      planLabel: 'Free',
      credits: 0,
      subscriptionExpiry: null,
      downloads: 0,
      loginCount: 1,
      lastLoginAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };
    users.unshift(newUser);
    saveUsers(users);
    setSession(newUser.id);
    return { ok: true, user: newUser };
  }

  function continueWithGoogle(customEmail, customName) {
    const emailCheck = u.validateEmail(customEmail);
    if (!emailCheck.ok) {
      return { ok: false, error: emailCheck.error, suggestion: emailCheck.suggestion || '' };
    }
    const email = emailCheck.email;
    const name = String(customName || '').trim() || u.nameFromEmail(email);
    if (name.length < 2) {
      return { ok: false, error: 'Please enter a valid name (at least 2 characters).' };
    }
    const users = getUsers();
    let user = users.find(function (usr) { return usr.email.toLowerCase() === email; });
    if (!user) {
      user = {
        id: u.uid('usr'),
        name: name,
        email: email,
        passwordHash: '',
        provider: 'google',
        role: 'user',
        plan: 'free',
        planLabel: 'Free',
        credits: 0,
        subscriptionExpiry: null,
        downloads: 0,
        loginCount: 1,
        lastLoginAt: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };
      users.unshift(user);
      saveUsers(users);
    } else {
      recordLogin(users, user.id);
    }
    setSession(user.id);
    return { ok: true, user: user };
  }

  function logout() {
    setSession(null);
  }

  function activatePlan(planId, paymentMethodLabel) {
    const current = getCurrentUser();
    if (!current) return { ok: false, error: 'Please sign in first.' };
    const plan = cfg.PLANS.find(function (p) { return p.id === planId; });
    if (!plan) return { ok: false, error: 'Invalid subscription plan.' };

    const users = getUsers();
    const idx = users.findIndex(function (usr) { return usr.id === current.id; });
    if (idx === -1) return { ok: false, error: 'User record not found.' };

    const now = Date.now();
    const user = users[idx];
    if (plan.id === 'single') {
      user.credits = (Number(user.credits) || 0) + 1;
      if (!isSubscriptionActive(user)) {
        user.plan = 'single';
        user.planLabel = 'Single Pass';
      }
    } else {
      const baseTime = (user.subscriptionExpiry && new Date(user.subscriptionExpiry).getTime() > now)
        ? new Date(user.subscriptionExpiry).getTime()
        : now;
      user.plan = plan.id;
      user.planLabel = plan.name;
      user.subscriptionExpiry = new Date(baseTime + plan.durationDays * 86400000).toISOString();
    }
    saveUsers(users);

    const payments = getPayments();
    const txn = {
      id: 'TXN_RC_' + Math.floor(100000 + Math.random() * 899999),
      userId: user.id,
      userEmail: user.email,
      planId: plan.id,
      planName: plan.name,
      method: paymentMethodLabel || 'UPI',
      amount: plan.price,
      status: 'paid',
      createdAt: new Date().toISOString()
    };
    payments.unshift(txn);
    savePayments(payments);

    notifyChange();
    return { ok: true, user: user, transaction: txn };
  }

  function recordDownload() {
    const current = getCurrentUser();
    if (!current) return;
    const users = getUsers();
    const idx = users.findIndex(function (usr) { return usr.id === current.id; });
    if (idx === -1) return;
    const user = users[idx];
    user.downloads = (Number(user.downloads) || 0) + 1;

    // Consume 1 credit if user is not admin and not on active unlimited subscription
    if (user.role !== 'admin' && !isSubscriptionActive(user) && Number(user.credits) > 0) {
      user.credits = Math.max(0, Number(user.credits) - 1);
      if (user.credits === 0 && user.plan === 'single') {
        user.plan = 'free';
        user.planLabel = 'Free';
      }
    }
    saveUsers(users);
    if (cloudReady()) {
      global.RC.cloud.syncUserPatch(user.id, { downloads: user.downloads });
    }
    notifyChange();
  }

  // ---- Admin Operations ----

  function adminGrantPro(targetUserId) {
    if (!isAdmin()) return { ok: false, error: 'Admin access required.' };
    const users = getUsers();
    const usr = users.find(function (x) { return x.id === targetUserId; });
    if (!usr) return { ok: false, error: 'User not found.' };
    usr.plan = 'monthly';
    usr.planLabel = 'Pro Monthly (Admin)';
    usr.subscriptionExpiry = new Date(Date.now() + 30 * 86400000).toISOString();
    saveUsers(users);

    const payments = getPayments();
    const admTxn = {
      id: 'ADM_' + Math.floor(100000 + Math.random() * 899999),
      userId: usr.id,
      userEmail: usr.email,
      planId: 'monthly',
      planName: 'Pro Monthly (Granted)',
      method: 'Admin Grant',
      amount: 0,
      status: 'granted',
      createdAt: new Date().toISOString()
    };
    payments.unshift(admTxn);
    savePayments(payments);
    if (cloudReady()) {
      global.RC.cloud.syncUserPatch(usr.id, { plan: usr.plan, planLabel: usr.planLabel, subscriptionExpiry: usr.subscriptionExpiry });
      global.RC.cloud.syncPaymentDoc(admTxn);
    }
    notifyChange();
    return { ok: true, user: usr };
  }

  function adminRevoke(targetUserId) {
    if (!isAdmin()) return { ok: false, error: 'Admin access required.' };
    const users = getUsers();
    const usr = users.find(function (x) { return x.id === targetUserId; });
    if (!usr) return { ok: false, error: 'User not found.' };
    usr.plan = 'free';
    usr.planLabel = 'Free';
    usr.credits = 0;
    usr.subscriptionExpiry = null;
    saveUsers(users);
    if (cloudReady()) {
      global.RC.cloud.syncUserPatch(usr.id, { plan: 'free', planLabel: 'Free', credits: 0, subscriptionExpiry: null });
    }
    notifyChange();
    return { ok: true, user: usr };
  }

  function adminToggleRole(targetUserId) {
    if (!isAdmin()) return { ok: false, error: 'Admin access required.' };
    const current = getCurrentUser();
    const users = getUsers();
    const usr = users.find(function (x) { return x.id === targetUserId; });
    if (!usr) return { ok: false, error: 'User not found.' };
    if (usr.id === current.id) {
      const adminCount = users.filter(function (x) { return x.role === 'admin'; }).length;
      if (adminCount <= 1) {
        return { ok: false, error: 'Cannot demote the only remaining Admin account.' };
      }
    }
    usr.role = usr.role === 'admin' ? 'user' : 'admin';
    saveUsers(users);
    if (cloudReady()) {
      global.RC.cloud.syncUserPatch(usr.id, { role: usr.role });
    }
    notifyChange();
    return { ok: true, user: usr };
  }

  // ---- Access Tokens (Issue, Validate, Redeem) ----

  function getTokens() {
    seedInitialData();
    return u.safeStorageGet(cfg.STORAGE_KEYS.TOKENS, []);
  }

  function saveTokens(tokens) {
    u.safeStorageSet(cfg.STORAGE_KEYS.TOKENS, tokens);
  }

  function generateTokenCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    function chunk(n) {
      let s = '';
      for (let i = 0; i < n; i++) s += chars[Math.floor(Math.random() * chars.length)];
      return s;
    }
    return 'RCPRO-' + chunk(4) + '-' + chunk(4);
  }

  function getTokenStatus(tok) {
    if (!tok) return { key: 'invalid', text: 'Invalid' };
    if (!tok.active) return { key: 'revoked', text: 'Revoked' };
    if (tok.expiresAt && new Date(tok.expiresAt).getTime() < Date.now()) {
      return { key: 'expired', text: 'Expired' };
    }
    if (Number(tok.maxUses) > 0 && Number(tok.usedCount || 0) >= Number(tok.maxUses)) {
      return { key: 'exhausted', text: 'Limit Reached' };
    }
    return { key: 'active', text: 'Active' };
  }

  function validateTokenForRedeem(rawCode, userId) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) return { ok: false, error: 'Please enter a token code.' };
    const tokens = getTokens();
    const tok = tokens.find(function (t) { return String(t.code || '').toUpperCase() === code; });
    if (!tok) return { ok: false, error: 'Invalid token code. Please check spelling.' };
    const st = getTokenStatus(tok);
    if (st.key === 'revoked') return { ok: false, error: 'This token has been revoked by Admin.' };
    if (st.key === 'expired') return { ok: false, error: 'This token expired on ' + u.formatDateShort(tok.expiresAt) + '.' };
    if (st.key === 'exhausted') return { ok: false, error: 'This token has reached its maximum use limit (' + tok.maxUses + ').' };
    if (userId && (tok.usedBy || []).some(function (x) { return x.userId === userId; })) {
      return { ok: false, error: 'You have already used this token on your account.' };
    }
    return { ok: true, token: tok };
  }

  function adminIssueToken(opts) {
    if (!isAdmin()) return { ok: false, error: 'Admin access required.' };
    const o = opts || {};
    const tokens = getTokens();
    const customCode = String(o.code || '').trim().toUpperCase().replace(/[^A-Z0-9\-_]/g, '');
    const code = customCode || generateTokenCode();
    if (code.length < 4) return { ok: false, error: 'Token code must be at least 4 characters.' };
    if (tokens.some(function (t) { return String(t.code).toUpperCase() === code; })) {
      return { ok: false, error: 'Token code "' + code + '" already exists.' };
    }

    // Policy: Access Tokens strictly unlock ONLY 1 single resume PDF credit!
    const planType = 'single';
    const creditsGranted = 1;
    const durationDays = 0;

    let expiresIso;
    if (o.expiryDate) {
      // End of chosen local day so selecting today remains valid until 23:59:59
      const d = new Date(o.expiryDate + 'T23:59:59');
      if (isNaN(d.getTime())) return { ok: false, error: 'Invalid expiry date.' };
      if (d.getTime() < Date.now()) return { ok: false, error: 'Expiry date must be today or in the future.' };
      expiresIso = d.toISOString();
    } else {
      expiresIso = new Date(Date.now() + 30 * 86400000).toISOString();
    }

    const maxUsesNum = Number(o.maxUses);
    if (isNaN(maxUsesNum) || maxUsesNum < 0) {
      return { ok: false, error: 'Use limit must be 0 (unlimited) or a positive number.' };
    }

    const adminUser = getCurrentUser();
    const newTok = {
      id: u.uid('tok'),
      code: code,
      label: String(o.label || '').trim(),
      planType: planType,
      creditsGranted: creditsGranted,
      durationDays: durationDays,
      expiresAt: expiresIso,
      maxUses: Math.floor(maxUsesNum),
      usedCount: 0,
      usedBy: [],
      active: true,
      createdBy: adminUser ? adminUser.email : 'admin',
      createdAt: new Date().toISOString()
    };
    tokens.unshift(newTok);
    saveTokens(tokens);
    if (cloudReady()) global.RC.cloud.syncTokenDoc(newTok);
    return { ok: true, token: newTok };
  }

  function adminToggleToken(tokenId) {
    if (!isAdmin()) return { ok: false, error: 'Admin access required.' };
    const tokens = getTokens();
    const tok = tokens.find(function (t) { return t.id === tokenId; });
    if (!tok) return { ok: false, error: 'Token not found.' };
    tok.active = !tok.active;
    saveTokens(tokens);
    if (cloudReady()) global.RC.cloud.syncTokenDoc(tok);
    return { ok: true, token: tok };
  }

  function adminDeleteToken(tokenId) {
    if (!isAdmin()) return { ok: false, error: 'Admin access required.' };
    const tokens = getTokens().filter(function (t) { return t.id !== tokenId; });
    saveTokens(tokens);
    if (cloudReady()) global.RC.cloud.deleteTokenDoc(tokenId);
    return { ok: true };
  }

  function getTokenBenefitText() {
    return '1 Resume PDF Credit';
  }

  function redeemToken(rawCode) {
    const current = getCurrentUser();
    if (!current) {
      return { ok: false, error: 'Please sign in first to apply this token.' };
    }
    const check = validateTokenForRedeem(rawCode, current.id);
    if (!check.ok) return check;

    const tokens = getTokens();
    const tok = tokens.find(function (t) { return t.id === check.token.id; });
    const users = getUsers();
    const usr = users.find(function (x) { return x.id === current.id; });
    if (!tok || !usr) return { ok: false, error: 'Account or token not found.' };

    // Strictly apply 1 resume PDF credit per token redemption
    usr.credits = (Number(usr.credits) || 0) + 1;
    if (!isSubscriptionActive(usr)) {
      usr.plan = 'single';
      usr.planLabel = 'Token Pass (' + usr.credits + ' resume)';
    }

    tok.usedCount = (Number(tok.usedCount) || 0) + 1;
    tok.usedBy = tok.usedBy || [];
    tok.usedBy.push({ userId: usr.id, email: usr.email, usedAt: new Date().toISOString() });

    saveUsers(users);
    saveTokens(tokens);

    const payments = getPayments();
    payments.unshift({
      id: 'TOK_' + Math.floor(100000 + Math.random() * 899999),
      userId: usr.id,
      userEmail: usr.email,
      planId: tok.planType,
      planName: getTokenBenefitText(tok),
      method: 'Access Token (' + tok.code + ')',
      amount: 0,
      status: 'token',
      createdAt: new Date().toISOString()
    });
    savePayments(payments);

    notifyChange();
    return { ok: true, user: usr, token: tok, benefit: getTokenBenefitText(tok) };
  }

  // ---- Pending Manual UPI QR Payment Verification Queue ----

  function submitPendingUpiPayment(planId, utrOrPaymentId, orderId) {
    const current = getCurrentUser();
    if (!current) return { ok: false, error: 'Please sign in first.' };
    const plan = cfg.PLANS.find(function (p) { return p.id === planId; });
    if (!plan) return { ok: false, error: 'Invalid plan selected.' };

    const cleanUtr = String(utrOrPaymentId || '').trim().replace(/\s+/g, '');
    if (cleanUtr.length < 6) {
      return { ok: false, error: 'Please enter a valid UTR / Payment ID (minimum 6 characters).' };
    }

    const payments = getPayments();
    if (payments.some(function (p) { return p.utr && String(p.utr).toLowerCase() === cleanUtr.toLowerCase() && p.status !== 'rejected'; })) {
      return { ok: false, error: 'This UTR / Payment ID has already been submitted.' };
    }

    const txn = {
      id: 'TXN_RC_' + Math.floor(100000 + Math.random() * 899999),
      orderId: orderId || ('RC-' + Math.floor(100000 + Math.random() * 899999)),
      utr: cleanUtr,
      userId: current.id,
      userEmail: current.email,
      userName: current.name,
      planId: plan.id,
      planName: plan.name,
      method: 'UPI QR',
      amount: plan.price,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    payments.unshift(txn);
    savePayments(payments);
    if (cloudReady()) global.RC.cloud.syncPaymentDoc(txn);
    notifyChange();
    return { ok: true, transaction: txn };
  }

  function getPendingPaymentsCount() {
    return getPayments().filter(function (p) { return p.status === 'pending'; }).length;
  }

  function getUserPendingPayments(userId) {
    if (!userId) return [];
    return getPayments().filter(function (p) { return p.userId === userId && p.status === 'pending'; });
  }

  function adminApprovePayment(txnId) {
    if (!isAdmin()) return { ok: false, error: 'Admin access required.' };
    const payments = getPayments();
    const txn = payments.find(function (p) { return p.id === txnId; });
    if (!txn) return { ok: false, error: 'Payment record not found.' };
    if (txn.status !== 'pending') return { ok: false, error: 'This payment is already ' + txn.status + '.' };

    const plan = cfg.PLANS.find(function (p) { return p.id === txn.planId; });
    if (!plan) return { ok: false, error: 'Plan not found.' };

    const users = getUsers();
    const usr = users.find(function (u2) { return u2.id === txn.userId; });
    if (!usr) return { ok: false, error: 'User account not found.' };

    const now = Date.now();
    if (plan.id === 'single') {
      usr.credits = (Number(usr.credits) || 0) + 1;
      if (!isSubscriptionActive(usr)) {
        usr.plan = 'single';
        usr.planLabel = 'Single Resume Pass';
      }
    } else {
      const baseTime = (usr.subscriptionExpiry && new Date(usr.subscriptionExpiry).getTime() > now)
        ? new Date(usr.subscriptionExpiry).getTime()
        : now;
      usr.plan = plan.id;
      usr.planLabel = plan.name;
      usr.subscriptionExpiry = new Date(baseTime + plan.durationDays * 86400000).toISOString();
    }

    txn.status = 'paid';
    txn.verifiedAt = new Date().toISOString();
    txn.verifiedBy = (getCurrentUser() || {}).email || 'admin';

    saveUsers(users);
    savePayments(payments);
    if (cloudReady()) {
      global.RC.cloud.syncUserPatch(usr.id, { plan: usr.plan, planLabel: usr.planLabel, credits: usr.credits, subscriptionExpiry: usr.subscriptionExpiry });
      global.RC.cloud.syncPaymentDoc(txn);
    }
    notifyChange();
    return { ok: true, user: usr, transaction: txn, plan: plan };
  }

  function adminRejectPayment(txnId) {
    if (!isAdmin()) return { ok: false, error: 'Admin access required.' };
    const payments = getPayments();
    const txn = payments.find(function (p) { return p.id === txnId; });
    if (!txn) return { ok: false, error: 'Payment record not found.' };
    if (txn.status !== 'pending') return { ok: false, error: 'Already ' + txn.status + '.' };
    txn.status = 'rejected';
    txn.verifiedAt = new Date().toISOString();
    txn.verifiedBy = (getCurrentUser() || {}).email || 'admin';
    savePayments(payments);
    if (cloudReady()) global.RC.cloud.syncPaymentDoc(txn);
    notifyChange();
    return { ok: true, transaction: txn };
  }

  // ---- Change Listeners ----
  const listeners = [];
  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }
  function notifyChange() {
    listeners.forEach(function (fn) {
      try { fn(getCurrentUser()); } catch (e) {}
    });
  }

  // ---------- In-App Help & Support Tickets (hides public email) ----------
  function getSupportTickets() {
    return u.safeStorageGet(cfg.STORAGE_KEYS.SUPPORT_TICKETS, []);
  }

  function saveSupportTickets(list) {
    u.safeStorageSet(cfg.STORAGE_KEYS.SUPPORT_TICKETS, list);
  }

  function submitSupportTicket(payload) {
    const p = payload || {};
    const topic = String(p.topic || 'General Help').trim();
    const message = String(p.message || '').trim();
    const orderRef = String(p.orderRef || '').trim().toUpperCase();
    const name = String(p.name || '').trim();
    const email = String(p.email || '').trim().toLowerCase();

    if (message.length < 8) {
      return { ok: false, error: 'Please write at least a short message (8+ characters) so we can help.' };
    }
    if (email) {
      const em = u.validateEmail(email);
      if (!em.ok) return { ok: false, error: em.error };
    }
    const curUser = getCurrentUser();
    const ticket = {
      id: 'HLP-' + Math.floor(100000 + Math.random() * 899999),
      name: name || (curUser ? curUser.name : 'Guest User'),
      email: email || (curUser ? curUser.email : ''),
      topic: topic,
      orderRef: orderRef,
      message: message,
      status: 'open',
      createdAt: new Date().toISOString()
    };
    const list = getSupportTickets();
    list.unshift(ticket);
    saveSupportTickets(list);
    if (cloudReady()) global.RC.cloud.syncTicketDoc(ticket);
    return { ok: true, ticket: ticket };
  }

  function adminResolveTicket(ticketId, status) {
    const cur = getCurrentUser();
    if (!isAdmin(cur)) return { ok: false, error: 'Admin access required.' };
    const list = getSupportTickets();
    const t = list.find(function (x) { return x.id === ticketId; });
    if (!t) return { ok: false, error: 'Ticket not found.' };
    t.status = status === 'open' ? 'open' : 'resolved';
    saveSupportTickets(list);
    if (cloudReady()) global.RC.cloud.syncTicketDoc(t);
    return { ok: true, ticket: t };
  }

  function adminDeleteTicket(ticketId) {
    const cur = getCurrentUser();
    if (!isAdmin(cur)) return { ok: false, error: 'Admin access required.' };
    const list = getSupportTickets().filter(function (x) { return x.id !== ticketId; });
    saveSupportTickets(list);
    if (cloudReady()) global.RC.cloud.deleteTicketDoc(ticketId);
    return { ok: true };
  }

  seedInitialData();

  global.RC.auth = {
    isCloudEnabled: isCloudEnabled,
    getUsers: getUsers,
    getPayments: getPayments,
    getSettings: getSettings,
    updateSettings: updateSettings,
    getCurrentUser: getCurrentUser,
    isSubscriptionActive: isSubscriptionActive,
    hasCredits: hasCredits,
    canDownloadPdf: canDownloadPdf,
    isPreviewUnlocked: isPreviewUnlocked,
    isAdmin: isAdmin,
    getStatusLabel: getStatusLabel,
    loginWithEmail: loginWithEmail,
    signupWithEmail: signupWithEmail,
    continueWithGoogle: continueWithGoogle,
    logout: logout,
    activatePlan: activatePlan,
    recordDownload: recordDownload,
    adminGrantPro: adminGrantPro,
    adminRevoke: adminRevoke,
    adminToggleRole: adminToggleRole,
    getTokens: getTokens,
    getTokenStatus: getTokenStatus,
    getTokenBenefitText: getTokenBenefitText,
    validateTokenForRedeem: validateTokenForRedeem,
    adminIssueToken: adminIssueToken,
    adminToggleToken: adminToggleToken,
    adminDeleteToken: adminDeleteToken,
    redeemToken: redeemToken,
    submitPendingUpiPayment: submitPendingUpiPayment,
    getPendingPaymentsCount: getPendingPaymentsCount,
    getUserPendingPayments: getUserPendingPayments,
    adminApprovePayment: adminApprovePayment,
    adminRejectPayment: adminRejectPayment,
    getSupportTickets: getSupportTickets,
    submitSupportTicket: submitSupportTicket,
    adminResolveTicket: adminResolveTicket,
    adminDeleteTicket: adminDeleteTicket,
    _upsertCloudUser: _upsertCloudUser,
    _clearSessionOnly: _clearSessionOnly,
    _setCloudCollection: _setCloudCollection,
    _applyCloudSettings: _applyCloudSettings,
    onChange: onChange
  };
})(window);
