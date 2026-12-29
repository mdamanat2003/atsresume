/**
 * ResumeCraft Pro — Admin Control Dashboard
 * Accessible strictly to users with role === 'admin'.
 */
(function (global) {
  'use strict';

  global.RC = global.RC || {};

  let searchQuery = '';
  let planFilter = 'all'; // all | subscribed | free | logged_in
  let pageInitialized = false;

  function getContainer() {
    return document.getElementById('admin-page-root') || document.getElementById('admin-modal-body');
  }

  function isPageMode() {
    return Boolean(document.getElementById('admin-page-root'));
  }

  function openModal() {
    if (!global.RC.auth.isAdmin()) {
      global.RC.utils.toast('Admin access required to view this dashboard.', 'error');
      return;
    }
    if (!isPageMode()) {
      global.location.href = 'admin.html';
      return;
    }
    render();
  }

  function closeModal() {
    const modal = document.getElementById('admin-modal');
    if (modal) modal.classList.add('hidden');
  }

  function renderAdminLoginGate(body) {
    const auth = global.RC.auth;
    const u = global.RC.utils;
    const curUser = auth.getCurrentUser();
    const isNonAdmin = Boolean(curUser && !auth.isAdmin(curUser));

    const logoutBtn = document.getElementById('admin-btn-logout');
    if (logoutBtn) logoutBtn.classList.toggle('hidden', !curUser);

    body.innerHTML =
      '<div class="max-w-md mx-auto my-8 sm:my-14 bg-white border border-green-200 rounded-2xl shadow-xl overflow-hidden">' +
        '<div class="px-6 py-5 border-b border-green-200 bg-green-50/70 text-center">' +
          '<div class="w-12 h-12 rounded-2xl bg-purple-100 border border-purple-300 flex items-center justify-center mx-auto mb-3">' +
            '<i class="fa-solid fa-gauge-high text-purple-600 text-xl"></i>' +
          '</div>' +
          '<h1 class="text-lg font-extrabold text-emerald-950">Admin Control Dashboard</h1>' +
          '<p class="text-xs text-emerald-700 mt-1">' +
            (isNonAdmin
              ? ('Signed in as <strong>' + u.escapeHtml(curUser.email) + '</strong> (' + u.escapeHtml(curUser.role.toUpperCase()) + '). Admin role required.')
              : 'Sign in with your Admin account to manage users, payments, tokens &amp; support.') +
          '</p>' +
        '</div>' +
        '<div class="p-6">' +
          (isNonAdmin
            ? '<div class="space-y-2.5">' +
                '<button type="button" id="adm-gate-switch" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition">Sign Out &amp; Sign In as Admin</button>' +
                '<a href="builder.html" class="block text-center w-full py-2.5 rounded-xl bg-green-100 hover:bg-green-200 border border-green-300 text-emerald-900 text-xs font-bold transition">Back to Resume Builder</a>' +
              '</div>'
            : '<div id="adm-login-err" class="hidden mb-3 px-3 py-2 rounded-lg bg-rose-100 border border-rose-300 text-rose-700 text-xs font-medium"></div>' +
              '<form id="adm-login-form" novalidate class="space-y-3">' +
                '<div><label class="rc-label" for="adm-login-email">Admin Email</label><input id="adm-login-email" type="email" autocomplete="email" class="rc-input" placeholder="you@gmail.com" required /></div>' +
                '<div>' +
                  '<label class="rc-label" for="adm-login-pass">Password</label>' +
                  '<div class="relative">' +
                    '<input id="adm-login-pass" type="password" autocomplete="current-password" class="rc-input pr-10" placeholder="••••••••" required />' +
                    '<button type="button" id="adm-toggle-pass" aria-label="Show password" title="Show password" class="absolute inset-y-0 right-0 w-9 flex items-center justify-center text-emerald-600 hover:text-emerald-900"><i id="adm-icon-pass" class="fa-solid fa-eye text-xs"></i></button>' +
                  '</div>' +
                '</div>' +
                '<button type="submit" id="adm-submit-btn" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg transition">Sign In to Admin Dashboard</button>' +
              '</form>' +
              (global.RC.cloud && global.RC.cloud.isReady()
                ? '<div class="relative flex items-center my-3"><div class="flex-1 border-t border-green-200"></div><span class="px-3 text-[10px] uppercase tracking-wider text-emerald-600/80">or</span><div class="flex-1 border-t border-green-200"></div></div>' +
                  '<button type="button" id="adm-google-btn" class="w-full py-2.5 rounded-xl bg-white hover:bg-green-50 text-slate-900 border border-green-300 text-xs font-bold flex items-center justify-center gap-2 shadow transition"><i class="fa-brands fa-google text-rose-500"></i> Continue with Google</button>'
                : '') +
              '<div class="mt-4 text-center"><a href="builder.html" class="text-xs font-semibold text-emerald-700 hover:underline">← Back to Resume Builder</a></div>') +
        '</div>' +
      '</div>';

    const switchBtn = document.getElementById('adm-gate-switch');
    if (switchBtn) {
      switchBtn.addEventListener('click', async function () {
        if (global.RC.cloud && global.RC.cloud.isReady()) await global.RC.cloud.signOut();
        else auth.logout();
        render();
      });
    }

    const gBtn = document.getElementById('adm-google-btn');
    if (gBtn) {
      gBtn.addEventListener('click', async function () {
        const err = document.getElementById('adm-login-err');
        gBtn.disabled = true;
        const res = await global.RC.cloud.signInWithGoogle();
        gBtn.disabled = false;
        if (!res.ok) {
          if (err) { err.textContent = res.error; err.classList.remove('hidden'); }
          return;
        }
        if (!auth.isAdmin(res.user)) {
          u.toast('Signed in, but this account does not have Admin role yet.', 'warning', 4500);
        } else {
          global.RC.cloud.subscribeAdminData();
          u.toast('Welcome back, ' + res.user.name + '!', 'success', 2600);
        }
        render();
      });
    }

    const eyeBtn = document.getElementById('adm-toggle-pass');
    const passInp = document.getElementById('adm-login-pass');
    const eyeIcon = document.getElementById('adm-icon-pass');
    if (eyeBtn && passInp) {
      eyeBtn.addEventListener('click', function () {
        const show = passInp.type === 'password';
        passInp.type = show ? 'text' : 'password';
        if (eyeIcon) eyeIcon.className = show ? 'fa-solid fa-eye-slash text-xs' : 'fa-solid fa-eye text-xs';
        eyeBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        passInp.focus();
      });
    }

    const form = document.getElementById('adm-login-form');
    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const err = document.getElementById('adm-login-err');
        const subBtn = document.getElementById('adm-submit-btn');
        const email = document.getElementById('adm-login-email').value;
        const pass = document.getElementById('adm-login-pass').value;
        if (subBtn) subBtn.disabled = true;
        const res = (global.RC.cloud && global.RC.cloud.isReady())
          ? await global.RC.cloud.signInWithEmail(email, pass)
          : auth.loginWithEmail(email, pass);
        if (subBtn) subBtn.disabled = false;
        if (!res.ok) {
          err.textContent = res.error;
          err.classList.remove('hidden');
          return;
        }
        if (!auth.isAdmin(res.user)) {
          err.textContent = 'This account does not have Admin access.';
          err.classList.remove('hidden');
          return;
        }
        if (global.RC.cloud && global.RC.cloud.isReady()) {
          global.RC.cloud.subscribeAdminData();
        }
        u.toast('Welcome back, ' + res.user.name + '!', 'success', 2600);
        render();
      });
    }
  }

  function updateNotifyHeaderBtn() {
    const btn = document.getElementById('admin-btn-notify');
    const icon = document.getElementById('admin-notify-icon');
    const label = document.getElementById('admin-notify-label');
    if (!btn || !global.RC.notify) return;
    const perm = global.RC.notify.getPermission();
    if (perm === 'granted') {
      btn.className = 'h-8 px-2.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 transition';
      if (icon) icon.className = 'fa-solid fa-bell text-emerald-600';
      if (label) label.textContent = 'Alerts ON';
    } else if (perm === 'denied') {
      btn.className = 'h-8 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 transition';
      if (icon) icon.className = 'fa-solid fa-bell-slash text-rose-600';
      if (label) label.textContent = 'Blocked';
    } else {
      btn.className = 'h-8 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-xs font-semibold inline-flex items-center gap-1.5 transition';
      if (icon) icon.className = 'fa-solid fa-bell text-amber-600';
      if (label) label.textContent = 'Enable Alerts';
    }
  }

  function render() {
    updateNotifyHeaderBtn();
    const body = getContainer();
    if (!body) return;
    if (!global.RC.auth.isAdmin()) {
      renderAdminLoginGate(body);
      return;
    }

    const logoutBtn = document.getElementById('admin-btn-logout');
    if (logoutBtn) logoutBtn.classList.remove('hidden');

    const auth = global.RC.auth;
    const u = global.RC.utils;
    const curUser = auth.getCurrentUser();
    const users = auth.getUsers().slice().sort(function (a, b) {
      const ta = new Date(a.lastLoginAt || a.createdAt || 0).getTime();
      const tb = new Date(b.lastLoginAt || b.createdAt || 0).getTime();
      return tb - ta;
    });
    const payments = auth.getPayments();
    const settings = auth.getSettings();

    const totalUsers = users.length;
    const loggedInUsersCount = users.filter(function (usr) { return Boolean(usr.lastLoginAt || Number(usr.loginCount) > 0); }).length;
    const activeSubs = users.filter(function (usr) {
      return auth.isSubscriptionActive(usr) || auth.hasCredits(usr);
    }).length;
    const totalRevenue = payments.reduce(function (sum, p) {
      return sum + (p.status === 'paid' ? Number(p.amount || 0) : 0);
    }, 0);
    const totalDownloads = users.reduce(function (sum, usr) {
      return sum + Number(usr.downloads || 0);
    }, 0);

    const filteredUsers = users.filter(function (usr) {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch = !q ||
        usr.name.toLowerCase().indexOf(q) !== -1 ||
        usr.email.toLowerCase().indexOf(q) !== -1;
      const isSub = auth.isSubscriptionActive(usr) || auth.hasCredits(usr) || usr.role === 'admin';
      const hasLoggedIn = Boolean(usr.lastLoginAt || Number(usr.loginCount) > 0);
      const matchPlan = planFilter === 'all' ||
        (planFilter === 'subscribed' && isSub) ||
        (planFilter === 'free' && !isSub) ||
        (planFilter === 'logged_in' && hasLoggedIn);
      return matchSearch && matchPlan;
    });

    const userRows = filteredUsers.map(function (usr) {
      const st = auth.getStatusLabel(usr);
      const isCurrent = Boolean(curUser && curUser.id === usr.id);
      const badgeCls = st.tone === 'admin'
        ? 'bg-purple-100 text-purple-700 border-purple-300'
        : st.tone === 'pro'
          ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
          : st.tone === 'credit'
            ? 'bg-sky-100 text-sky-700 border-sky-300'
            : 'bg-green-100 text-emerald-800 border-green-300';
      const roleCls = usr.role === 'admin'
        ? 'bg-purple-100 text-purple-700 border-purple-300'
        : 'bg-green-100 text-emerald-700 border-green-300';
      const providerIcon = usr.provider === 'google'
        ? '<i class="fa-brands fa-google text-rose-500 mr-1"></i>Google'
        : '<i class="fa-regular fa-envelope text-emerald-600 mr-1"></i>Email';
      const lastLoginHtml = usr.lastLoginAt
        ? ('<div class="text-[11px] font-semibold text-emerald-900">' + u.escapeHtml(u.formatDateTimeShort(usr.lastLoginAt)) + '</div>' +
           '<div class="text-[10px] text-emerald-700">' + (Number(usr.loginCount) || 1) + ' login' + ((Number(usr.loginCount) || 1) > 1 ? 's' : '') + '</div>')
        : '<span class="text-[10px] text-emerald-600/70">Seeded / Never</span>';

      return '<tr class="border-b border-green-200/80 hover:bg-green-50 transition-colors">' +
        '<td class="py-3 px-3">' +
          '<div class="font-medium text-emerald-950 text-xs flex items-center gap-1.5">' +
            (isCurrent ? '<span class="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Currently active session"></span>' : '') +
            '<span>' + u.escapeHtml(usr.name) + '</span>' +
          '</div>' +
          '<div class="text-[11px] text-emerald-700">' + u.escapeHtml(usr.email) + '</div>' +
          '<div class="text-[10px] text-emerald-600/90 mt-0.5">' + providerIcon + '</div>' +
        '</td>' +
        '<td class="py-3 px-3">' +
          '<span class="inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-semibold ' + roleCls + '">' + u.escapeHtml(usr.role.toUpperCase()) + '</span>' +
        '</td>' +
        '<td class="py-3 px-3">' +
          '<span class="inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-semibold ' + badgeCls + '">' + u.escapeHtml(st.text) + '</span>' +
          (usr.subscriptionExpiry && usr.role !== 'admin' ? '<div class="text-[10px] text-emerald-600/80 mt-0.5">Exp: ' + u.escapeHtml(u.formatDateShort(usr.subscriptionExpiry)) + '</div>' : '') +
        '</td>' +
        '<td class="py-3 px-3 whitespace-nowrap">' + lastLoginHtml + '</td>' +
        '<td class="py-3 px-3 text-xs text-emerald-800 text-center">' + Number(usr.downloads || 0) + '</td>' +
        '<td class="py-3 px-3 text-right whitespace-nowrap">' +
          '<button type="button" data-admin-action="grant" data-user-id="' + u.escapeHtml(usr.id) + '" class="px-2 py-1 rounded-md bg-emerald-100 hover:bg-emerald-200 text-emerald-700 border border-emerald-300 text-[10px] font-semibold mr-1 transition">Grant Pro</button>' +
          '<button type="button" data-admin-action="revoke" data-user-id="' + u.escapeHtml(usr.id) + '" class="px-2 py-1 rounded-md bg-rose-100 hover:bg-rose-200 text-rose-700 border border-rose-300 text-[10px] font-semibold mr-1 transition">Revoke</button>' +
          '<button type="button" data-admin-action="role" data-user-id="' + u.escapeHtml(usr.id) + '" class="px-2 py-1 rounded-md bg-emerald-100 hover:bg-emerald-200 text-emerald-700 border border-emerald-300 text-[10px] font-semibold transition">Toggle Role</button>' +
        '</td>' +
      '</tr>';
    }).join('');

    const pendingPayments = payments.filter(function (pay) { return pay.status === 'pending'; });
    const pendingRows = pendingPayments.map(function (pay) {
      return '<tr class="border-b border-amber-200 hover:bg-amber-50/70">' +
        '<td class="py-2.5 px-3">' +
          '<div class="font-mono text-[11px] font-bold text-amber-900">' + u.escapeHtml(pay.orderId || pay.id) + '</div>' +
          '<div class="text-[10px] text-amber-700">' + u.escapeHtml(u.formatDateTimeShort(pay.createdAt)) + '</div>' +
        '</td>' +
        '<td class="py-2.5 px-3">' +
          '<div class="flex items-center gap-1.5">' +
            '<code class="font-mono font-extrabold text-xs text-emerald-950 bg-white border border-amber-300 px-2 py-0.5 rounded">' + u.escapeHtml(pay.utr || pay.id) + '</code>' +
            '<button type="button" data-copy-token="' + u.escapeHtml(pay.utr || pay.id) + '" title="Copy UTR / Payment ID" class="text-amber-700 hover:text-amber-900 text-[11px]"><i class="fa-regular fa-copy"></i></button>' +
          '</div>' +
        '</td>' +
        '<td class="py-2.5 px-3 text-xs text-emerald-950 font-medium">' + u.escapeHtml(pay.userEmail) + '</td>' +
        '<td class="py-2.5 px-3 text-xs text-emerald-900 font-semibold">' + u.escapeHtml(pay.planName) + '</td>' +
        '<td class="py-2.5 px-3 text-xs font-extrabold text-emerald-900 text-right">' + u.formatCurrency(pay.amount, '₹') + '</td>' +
        '<td class="py-2.5 px-3 text-right whitespace-nowrap">' +
          '<button type="button" data-pay-approve="' + u.escapeHtml(pay.id) + '" class="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold mr-1 shadow transition"><i class="fa-solid fa-check mr-1"></i>Approve &amp; Grant</button>' +
          '<button type="button" data-pay-reject="' + u.escapeHtml(pay.id) + '" class="px-2 py-1 rounded-md bg-rose-100 hover:bg-rose-200 text-rose-700 border border-rose-300 text-[10px] font-semibold transition">Reject</button>' +
        '</td>' +
      '</tr>';
    }).join('');

    const pendingPanel =
      '<div class="rounded-xl border p-4 mb-5 ' + (pendingPayments.length ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-300/40' : 'bg-white border-green-200') + '">' +
        '<div class="flex items-center justify-between flex-wrap gap-2 mb-3">' +
          '<h3 class="text-xs font-bold uppercase tracking-wider flex items-center gap-2 ' + (pendingPayments.length ? 'text-amber-900' : 'text-emerald-900') + '">' +
            '<i class="fa-solid fa-bell ' + (pendingPayments.length ? 'text-amber-600 animate-bounce' : 'text-emerald-600') + '"></i>' +
            'Pending UPI QR Payments' +
          '</h3>' +
          '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ' + (pendingPayments.length ? 'bg-rose-600 text-white border-rose-600' : 'bg-green-100 text-emerald-700 border-green-300') + '">' +
            pendingPayments.length + ' Pending' +
          '</span>' +
        '</div>' +
        (pendingPayments.length
          ? '<div class="overflow-x-auto"><table class="w-full text-left border-collapse min-w-[680px]">' +
              '<thead><tr class="border-b border-amber-300 text-[10px] uppercase tracking-wider text-amber-800">' +
                '<th class="py-2 px-3">Order / Time</th>' +
                '<th class="py-2 px-3">UTR / Payment ID</th>' +
                '<th class="py-2 px-3">User Email</th>' +
                '<th class="py-2 px-3">Plan</th>' +
                '<th class="py-2 px-3 text-right">Amount</th>' +
                '<th class="py-2 px-3 text-right">Action</th>' +
              '</tr></thead>' +
              '<tbody>' + pendingRows + '</tbody>' +
            '</table></div>'
          : '<div class="text-xs text-emerald-700 py-1">No pending payment requests. New QR payment notifications will appear here!</div>') +
      '</div>';

    const upiSettingsPanel =
        '<div class="bg-white border border-green-200 rounded-xl p-4 mb-5">' +
        '<h3 class="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-3 flex items-center gap-2"><i class="fa-solid fa-qrcode text-emerald-600"></i> Payment QR &amp; Privacy Settings</h3>' +
        '<form id="admin-upi-settings-form" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">' +
          '<div><label class="rc-label">UPI ID (Optional / Hidden)</label><input id="adm-upi-id" class="rc-input py-1.5 text-xs" value="' + u.escapeHtml(settings.upiId || '') + '" placeholder="Hidden in QR-Only Mode" /></div>' +
          '<div><label class="rc-label">Display Name</label><input id="adm-payee-name" class="rc-input py-1.5 text-xs" value="' + u.escapeHtml(settings.payeeName || '') + '" placeholder="ResumeCraft Pro" /></div>' +
          '<div><label class="rc-label">WhatsApp (Optional / Hidden)</label><input id="adm-wa-num" class="rc-input py-1.5 text-xs font-mono" value="' + u.escapeHtml(settings.adminWhatsapp || '') + '" placeholder="Leave blank to hide" /></div>' +
          '<div class="flex gap-2">' +
            '<label for="adm-qr-upload" class="px-2.5 py-1.5 rounded-lg bg-green-100 hover:bg-green-200 border border-green-300 text-emerald-900 text-xs font-semibold cursor-pointer whitespace-nowrap">' + (settings.upiQrImage ? 'Change QR' : 'Upload QR') + '</label>' +
            '<input id="adm-qr-upload" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" />' +
            '<button type="submit" class="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow">Save</button>' +
          '</div>' +
        '</form>' +
        '<div class="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-emerald-700"><i class="fa-solid fa-shield-halved text-emerald-600"></i> <span>QR-Only Privacy Mode ON: Using <code>' + u.escapeHtml(settings.upiQrImage && settings.upiQrImage.indexOf('data:') === 0 ? 'Uploaded Custom QR' : (settings.upiQrImage || 'assets/payments/upi-qr.jpg')) + '</code> — UPI ID &amp; WhatsApp stay hidden from users.</span>' + (settings.upiQrImage && settings.upiQrImage.indexOf('data:') === 0 ? ' <button type="button" id="adm-qr-remove" class="text-rose-600 font-semibold hover:underline">Reset to default QR</button>' : '') + '</div>' +
      '</div>';

    const tickets = auth.getSupportTickets ? auth.getSupportTickets() : [];
    const openTickets = tickets.filter(function (t) { return t.status === 'open'; }).length;
    const ticketRows = tickets.slice(0, 20).map(function (t) {
      const isOpen = t.status === 'open';
      return '<tr class="border-b border-green-200/70">' +
        '<td class="py-2.5 px-3 font-mono text-[11px] text-emerald-800 whitespace-nowrap">' +
          '<div class="font-bold">' + u.escapeHtml(t.id) + '</div>' +
          (t.orderRef ? '<div class="text-[10px] text-emerald-700">Ref: ' + u.escapeHtml(t.orderRef) + '</div>' : '') +
        '</td>' +
        '<td class="py-2.5 px-3 text-xs"><div class="font-bold text-emerald-950">' + u.escapeHtml(t.name) + '</div>' + (t.email ? '<div class="text-[10px] text-emerald-700">' + u.escapeHtml(t.email) + '</div>' : '') + '</td>' +
        '<td class="py-2.5 px-3 text-xs text-emerald-900"><div class="font-semibold">' + u.escapeHtml(t.topic) + '</div><div class="text-[11px] text-emerald-700 max-w-xs break-words">' + u.escapeHtml(t.message) + '</div></td>' +
        '<td class="py-2.5 px-3"><span class="inline-flex px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase ' + (isOpen ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-emerald-100 text-emerald-700 border-emerald-300') + '">' + (isOpen ? 'Open' : 'Resolved') + '</span></td>' +
        '<td class="py-2.5 px-3 text-right whitespace-nowrap">' +
          '<button type="button" data-ticket-toggle="' + u.escapeHtml(t.id) + '" data-next="' + (isOpen ? 'resolved' : 'open') + '" class="px-2 py-1 rounded-md bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-emerald-800 text-[10px] font-bold mr-1">' + (isOpen ? 'Resolve' : 'Reopen') + '</button>' +
          '<button type="button" data-ticket-del="' + u.escapeHtml(t.id) + '" class="px-2 py-1 rounded-md bg-rose-100 hover:bg-rose-200 border border-rose-300 text-rose-700 text-[10px] font-bold">Delete</button>' +
        '</td>' +
      '</tr>';
    }).join('');
    const supportPanel =
      '<div class="bg-white border border-green-200 rounded-xl p-4 mt-5">' +
        '<h3 class="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-3 flex items-center gap-2"><i class="fa-solid fa-life-ring text-emerald-600"></i> Help &amp; Support Requests' + (openTickets > 0 ? ' <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-extrabold">' + openTickets + ' Open</span>' : '') + '</h3>' +
        (tickets.length
          ? '<div class="overflow-x-auto"><table class="w-full text-left border-collapse min-w-[620px]"><thead><tr class="border-b border-green-300 text-[10px] uppercase tracking-wider text-emerald-700"><th class="py-2 px-3">Ticket</th><th class="py-2 px-3">User</th><th class="py-2 px-3">Message</th><th class="py-2 px-3">Status</th><th class="py-2 px-3 text-right">Action</th></tr></thead><tbody>' + ticketRows + '</tbody></table></div>'
          : '<div class="text-xs text-emerald-700 py-1">No support tickets yet. Requests submitted from the Help button will appear here.</div>') +
      '</div>';

    const paymentRows = payments.slice(0, 15).map(function (pay) {
      const stCls = pay.status === 'paid'
        ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
        : pay.status === 'pending'
          ? 'bg-amber-100 text-amber-800 border-amber-300'
          : pay.status === 'rejected'
            ? 'bg-rose-100 text-rose-700 border-rose-300'
            : 'bg-green-100 text-emerald-800 border-green-300';
      return '<tr class="border-b border-green-200/70">' +
        '<td class="py-2.5 px-3 font-mono text-[11px] text-emerald-700">' +
          '<div>' + u.escapeHtml(pay.orderId || pay.id) + '</div>' +
          (pay.utr ? '<div class="text-[10px] font-bold text-emerald-950">UTR: ' + u.escapeHtml(pay.utr) + '</div>' : '') +
        '</td>' +
        '<td class="py-2.5 px-3 text-xs text-emerald-900">' + u.escapeHtml(pay.userEmail) + '</td>' +
        '<td class="py-2.5 px-3 text-xs text-emerald-800">' + u.escapeHtml(pay.planName) + '</td>' +
        '<td class="py-2.5 px-3 text-[11px] text-emerald-700">' + u.escapeHtml(pay.method) + '</td>' +
        '<td class="py-2.5 px-3"><span class="inline-flex px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase ' + stCls + '">' + u.escapeHtml(pay.status) + '</span></td>' +
        '<td class="py-2.5 px-3 text-xs font-semibold text-right ' + (pay.status === 'paid' ? 'text-emerald-700' : 'text-emerald-700') + '">' +
          (pay.amount > 0 ? u.formatCurrency(pay.amount, '₹') : 'Free Grant') +
        '</td>' +
        '<td class="py-2.5 px-3 text-[11px] text-emerald-600/80 text-right">' + u.escapeHtml(u.formatDateShort(pay.createdAt)) + '</td>' +
      '</tr>';
    }).join('');

    const defaultExpiry = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const tokens = auth.getTokens();
    const activeTokenCount = tokens.filter(function (t) { return auth.getTokenStatus(t).key === 'active'; }).length;

    const tokenRows = tokens.map(function (tok) {
      const st = auth.getTokenStatus(tok);
      const stCls = st.key === 'active'
        ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
        : st.key === 'expired'
          ? 'bg-amber-100 text-amber-800 border-amber-300'
          : 'bg-rose-100 text-rose-700 border-rose-300';
      const usageTxt = Number(tok.usedCount || 0) + ' / ' + (Number(tok.maxUses) > 0 ? tok.maxUses : '∞');
      return '<tr class="border-b border-green-200/70 hover:bg-green-50">' +
        '<td class="py-2.5 px-3">' +
          '<div class="flex items-center gap-1.5">' +
            '<code class="font-mono font-bold text-[11px] text-emerald-950 bg-green-100 border border-green-300 px-1.5 py-0.5 rounded">' + u.escapeHtml(tok.code) + '</code>' +
            '<button type="button" data-copy-token="' + u.escapeHtml(tok.code) + '" title="Copy token code" class="text-emerald-600 hover:text-emerald-800 text-[11px] px-1"><i class="fa-regular fa-copy"></i></button>' +
          '</div>' +
          (tok.label ? '<div class="text-[10px] text-emerald-700 mt-0.5">' + u.escapeHtml(tok.label) + '</div>' : '') +
        '</td>' +
        '<td class="py-2.5 px-3 text-xs font-medium text-emerald-900">' + u.escapeHtml(auth.getTokenBenefitText(tok)) + '</td>' +
        '<td class="py-2.5 px-3 text-xs font-mono text-emerald-900 text-center">' + usageTxt + '</td>' +
        '<td class="py-2.5 px-3 text-[11px] text-emerald-700">' + u.escapeHtml(u.formatDateShort(tok.expiresAt)) + '</td>' +
        '<td class="py-2.5 px-3"><span class="inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-semibold ' + stCls + '">' + u.escapeHtml(st.text) + '</span></td>' +
        '<td class="py-2.5 px-3 text-right whitespace-nowrap">' +
          '<button type="button" data-token-toggle="' + u.escapeHtml(tok.id) + '" class="px-2 py-1 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-800 border border-amber-300 text-[10px] font-semibold mr-1 transition">' + (tok.active ? 'Pause' : 'Enable') + '</button>' +
          '<button type="button" data-token-delete="' + u.escapeHtml(tok.id) + '" class="px-2 py-1 rounded-md bg-rose-100 hover:bg-rose-200 text-rose-700 border border-rose-300 text-[10px] font-semibold transition">Delete</button>' +
        '</td>' +
      '</tr>';
    }).join('');

    const tokenPanel =
      '<div class="bg-white border border-green-200 rounded-xl p-4 mb-5">' +
        '<div class="flex items-center justify-between flex-wrap gap-2 mb-3">' +
          '<div>' +
            '<h3 class="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5"><i class="fa-solid fa-ticket text-emerald-600"></i> Access Tokens (Issue with Expiry &amp; Use Limit)</h3>' +
            '<p class="text-[11px] text-emerald-700 mt-0.5">Every token strictly unlocks <strong>1 single resume PDF download</strong> only (with expiry date &amp; total use limit).</p>' +
          '</div>' +
          '<span class="px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-[10px] font-bold text-emerald-800">' + activeTokenCount + ' Active Token' + (activeTokenCount === 1 ? '' : 's') + '</span>' +
        '</div>' +
        '<form id="admin-issue-token-form" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 bg-green-50 border border-green-200 rounded-xl p-3 mb-3.5">' +
          '<div>' +
            '<label class="rc-label">Token Code</label>' +
            '<input id="tok-code" class="rc-input font-mono uppercase py-1.5 text-xs" placeholder="Auto (optional)" />' +
          '</div>' +
          '<div>' +
            '<label class="rc-label">Label / Campaign</label>' +
            '<input id="tok-label" class="rc-input py-1.5 text-xs" placeholder="e.g. Campus Drive" />' +
          '</div>' +
          '<div>' +
            '<label class="rc-label">Benefit (Fixed)</label>' +
            '<div class="rc-input py-1.5 text-xs bg-emerald-50 border-emerald-300 font-bold text-emerald-800 flex items-center gap-1.5"><i class="fa-solid fa-file-pdf text-emerald-600"></i>1 Resume Only</div>' +
            '<input id="tok-plan" type="hidden" value="single" />' +
          '</div>' +
          '<div>' +
            '<label class="rc-label">Expiry Date</label>' +
            '<input id="tok-expiry" type="date" value="' + defaultExpiry + '" class="rc-input py-1.5 text-xs" required />' +
          '</div>' +
          '<div>' +
            '<label class="rc-label">Use Limit (0=∞)</label>' +
            '<input id="tok-maxuses" type="number" min="0" value="1" class="rc-input py-1.5 text-xs" required />' +
          '</div>' +
          '<div class="flex items-end">' +
            '<button type="submit" class="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"><i class="fa-solid fa-plus mr-1"></i>Issue Token</button>' +
          '</div>' +
        '</form>' +
        '<div class="overflow-x-auto">' +
          '<table class="w-full text-left border-collapse min-w-[640px]">' +
            '<thead><tr class="border-b border-green-300 text-[10px] uppercase tracking-wider text-emerald-700">' +
              '<th class="py-2 px-3">Token Code</th>' +
              '<th class="py-2 px-3">Benefit</th>' +
              '<th class="py-2 px-3 text-center">Used / Limit</th>' +
              '<th class="py-2 px-3">Expiry</th>' +
              '<th class="py-2 px-3">Status</th>' +
              '<th class="py-2 px-3 text-right">Actions</th>' +
            '</tr></thead>' +
            '<tbody>' + (tokenRows || '<tr><td colspan="6" class="py-5 text-center text-xs text-emerald-600/80">No tokens issued yet.</td></tr>') + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>';

    const notifyPerm = global.RC.notify ? global.RC.notify.getPermission() : 'unsupported';
    const notifyBanner =
      '<div class="rounded-xl border p-3.5 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ' +
        (notifyPerm === 'granted' ? 'bg-emerald-50 border-emerald-300' : notifyPerm === 'denied' ? 'bg-rose-50 border-rose-300' : 'bg-amber-50 border-amber-300') + '">' +
        '<div class="flex items-start sm:items-center gap-2.5 text-xs">' +
          '<i class="fa-solid ' + (notifyPerm === 'granted' ? 'fa-bell text-emerald-600' : notifyPerm === 'denied' ? 'fa-bell-slash text-rose-600' : 'fa-bell text-amber-600 animate-bounce') + ' text-sm mt-0.5 sm:mt-0"></i>' +
          '<div>' +
            '<div class="font-bold text-emerald-950">' +
              (notifyPerm === 'granted'
                ? 'Real-Time Mobile &amp; Desktop Alerts ON ✓'
                : notifyPerm === 'denied'
                  ? 'Notifications Blocked in Browser Settings'
                  : 'Enable Real-Time Payment, User &amp; Help Alerts') +
            '</div>' +
            '<div class="text-[11px] text-emerald-800">' +
              (notifyPerm === 'granted'
                ? 'You will get instant sound + OS alerts for new UPI payments, sign-ups &amp; Help tickets while this tab is open/minimized.'
                : notifyPerm === 'denied'
                  ? 'Tap the lock icon in your browser address bar to allow Notifications for instant alerts.'
                  : 'Get instant alerts with sound &amp; vibration on mobile/desktop whenever a user logs in, pays via QR, or sends a Help ticket.') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="flex items-center gap-2 shrink-0">' +
          (notifyPerm !== 'granted' && notifyPerm !== 'denied' && notifyPerm !== 'unsupported'
            ? '<button type="button" id="adm-enable-alerts-btn" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition">Allow Notifications</button>'
            : '') +
          '<button type="button" id="adm-test-alert-btn" class="px-3 py-1.5 rounded-lg bg-white hover:bg-green-100 border border-green-300 text-emerald-900 text-xs font-bold transition"><i class="fa-solid fa-volume-high mr-1 text-emerald-600"></i>Test Alert</button>' +
        '</div>' +
      '</div>';

    body.innerHTML =
      notifyBanner +
      // KPI Cards
      '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">' +
        kpiCard('Total Users', totalUsers, 'fa-users', 'text-emerald-600', 'bg-emerald-100') +
        kpiCard('Active Subscribers', activeSubs, 'fa-crown', 'text-emerald-600', 'bg-emerald-100') +
        kpiCard('Total Revenue', u.formatCurrency(totalRevenue, '₹'), 'fa-indian-rupee-sign', 'text-amber-600', 'bg-amber-100') +
        kpiCard('Total PDF Downloads', totalDownloads, 'fa-file-pdf', 'text-sky-600', 'bg-sky-500/15') +
      '</div>' +

      // Global Security Toggles
      '<div class="bg-white border border-green-200 rounded-xl p-4 mb-5">' +
        '<div class="flex items-center justify-between flex-wrap gap-3">' +
          '<div>' +
            '<h3 class="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-2"><i class="fa-solid fa-shield-halved text-amber-600"></i> Global Free-Preview Security</h3>' +
            '<p class="text-[11px] text-emerald-700 mt-0.5">Changes apply instantaneously to all free &amp; unauthenticated previews.</p>' +
          '</div>' +
          '<div class="flex items-center gap-4 flex-wrap">' +
            toggleSwitch('admin-toggle-watermark', 'Diagonal Watermark', settings.watermarkEnabled) +
            toggleSwitch('admin-toggle-blur', 'Anti-Screenshot Blur Shield', settings.blurShieldEnabled) +
          '</div>' +
        '</div>' +
      '</div>' +

      // Pending UPI QR Payments Verification Queue
      pendingPanel +

      // UPI QR & Notification Settings
      upiSettingsPanel +

      // Access Tokens Panel
      tokenPanel +

      // Users & Subscriptions Table
      '<div class="bg-white border border-green-200 rounded-xl p-4 mb-5">' +
        '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">' +
          '<div class="flex items-center gap-2 flex-wrap">' +
            '<h3 class="text-xs font-bold uppercase tracking-wider text-emerald-900"><i class="fa-solid fa-users-gear text-emerald-600 mr-1.5"></i> Users &amp; Subscriptions</h3>' +
            '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">' + loggedInUsersCount + ' Logged In / ' + totalUsers + ' Total</span>' +
            (global.RC.cloud && global.RC.cloud.isReady() ? '<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300 text-[10px] font-bold inline-flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>Live Cloud</span>' : '') +
          '</div>' +
          '<div class="flex items-center gap-2 flex-wrap">' +
            '<div class="relative">' +
              '<i class="fa-solid fa-magnifying-glass text-emerald-600/80 text-[11px] absolute left-2.5 top-1/2 -translate-y-1/2"></i>' +
              '<input id="admin-user-search" type="text" value="' + u.escapeHtml(searchQuery) + '" placeholder="Search name or email..." class="bg-green-50 border border-green-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-emerald-950 placeholder-emerald-600/60 focus:outline-none focus:border-emerald-600 w-48" />' +
            '</div>' +
            '<select id="admin-plan-filter" class="bg-green-50 border border-green-300 rounded-lg px-2.5 py-1.5 text-xs text-emerald-950 focus:outline-none focus:border-emerald-600">' +
              '<option value="all"' + (planFilter === 'all' ? ' selected' : '') + '>All Users (' + totalUsers + ')</option>' +
              '<option value="logged_in"' + (planFilter === 'logged_in' ? ' selected' : '') + '>Logged In (' + loggedInUsersCount + ')</option>' +
              '<option value="subscribed"' + (planFilter === 'subscribed' ? ' selected' : '') + '>Subscribed</option>' +
              '<option value="free"' + (planFilter === 'free' ? ' selected' : '') + '>Free</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="overflow-x-auto">' +
          '<table class="w-full text-left border-collapse min-w-[740px]">' +
            '<thead><tr class="border-b border-green-300 text-[10px] uppercase tracking-wider text-emerald-700">' +
              '<th class="py-2 px-3">User / Provider</th>' +
              '<th class="py-2 px-3">Role</th>' +
              '<th class="py-2 px-3">Plan / Status</th>' +
              '<th class="py-2 px-3">Last Login</th>' +
              '<th class="py-2 px-3 text-center">PDFs</th>' +
              '<th class="py-2 px-3 text-right">Actions</th>' +
            '</tr></thead>' +
            '<tbody>' + (userRows || '<tr><td colspan="6" class="py-6 text-center text-xs text-emerald-600/80">No users match your filter.</td></tr>') + '</tbody>' +
          '</table>' +
        '</div>' +
        '<div class="mt-2.5 text-[10px] text-emerald-700 flex items-center gap-1.5"><i class="fa-solid fa-circle-info text-emerald-600"></i>Every user who signs up or logs in (Email or Google) appears here automatically sorted by most recent login. <em>(Local mode syncs across tabs in this browser; connect Firebase Firestore for all devices globally.)</em></div>' +
      '</div>' +

      // Recent Payment Logs
      '<div class="bg-white border border-green-200 rounded-xl p-4">' +
        '<h3 class="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-3"><i class="fa-solid fa-receipt text-emerald-600 mr-1.5"></i> Recent Payment Logs</h3>' +
        '<div class="overflow-x-auto">' +
          '<table class="w-full text-left border-collapse min-w-[600px]">' +
            '<thead><tr class="border-b border-green-300 text-[10px] uppercase tracking-wider text-emerald-700">' +
              '<th class="py-2 px-3">Order / UTR</th>' +
              '<th class="py-2 px-3">User Email</th>' +
              '<th class="py-2 px-3">Plan</th>' +
              '<th class="py-2 px-3">Method</th>' +
              '<th class="py-2 px-3">Status</th>' +
              '<th class="py-2 px-3 text-right">Amount</th>' +
              '<th class="py-2 px-3 text-right">Date</th>' +
            '</tr></thead>' +
            '<tbody>' + (paymentRows || '<tr><td colspan="7" class="py-6 text-center text-xs text-emerald-600/80">No transactions yet.</td></tr>') + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +
      supportPanel;

    bindEvents(body);
  }

  function kpiCard(label, value, icon, iconColor, bgCls) {
    return '<div class="bg-white border border-green-200 rounded-xl p-3.5 flex items-center gap-3">' +
      '<div class="w-10 h-10 rounded-lg ' + bgCls + ' flex items-center justify-center shrink-0">' +
        '<i class="fa-solid ' + icon + ' ' + iconColor + ' text-base"></i>' +
      '</div>' +
      '<div class="min-w-0">' +
        '<div class="text-[11px] text-emerald-700 truncate">' + label + '</div>' +
        '<div class="text-lg font-extrabold text-emerald-950 leading-tight">' + value + '</div>' +
      '</div>' +
    '</div>';
  }

  function toggleSwitch(id, label, checked) {
    return '<label for="' + id + '" class="inline-flex items-center gap-2 cursor-pointer select-none">' +
      '<input id="' + id + '" type="checkbox" class="sr-only peer"' + (checked ? ' checked' : '') + ' />' +
      '<div class="relative w-9 h-5 bg-green-200 rounded-full peer peer-checked:bg-emerald-600 transition-colors after:content-[\'\'] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-4"></div>' +
      '<span class="text-xs font-medium text-emerald-900">' + label + '</span>' +
    '</label>';
  }

  function bindEvents(body) {
    const enAlertBtn = document.getElementById('adm-enable-alerts-btn');
    if (enAlertBtn && global.RC.notify) {
      enAlertBtn.addEventListener('click', async function () {
        const res = await global.RC.notify.requestPermission();
        if (!res.ok && res.error) global.RC.utils.toast(res.error, 'warning', 4500);
        else global.RC.notify.send({ title: 'Admin Alerts Enabled!', body: 'New payments, sign-ups & Help tickets will notify you live.', kind: 'success', url: 'admin.html' });
        render();
      });
    }
    const testAlertBtn = document.getElementById('adm-test-alert-btn');
    if (testAlertBtn && global.RC.notify) {
      testAlertBtn.addEventListener('click', async function () {
        if (global.RC.notify.getPermission() === 'default') {
          await global.RC.notify.requestPermission();
          updateNotifyHeaderBtn();
        }
        await global.RC.notify.send({
          title: 'Test Admin Alert',
          body: 'Real-time notification & sound are working!',
          tag: 'admin-test',
          url: 'admin.html',
          kind: 'admin'
        });
        render();
      });
    }

    const searchInput = document.getElementById('admin-user-search');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const next = document.getElementById('admin-user-search');
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch (err) {}
        }
      });
    }

    const planSel = document.getElementById('admin-plan-filter');
    if (planSel) {
      planSel.addEventListener('change', function (e) {
        planFilter = e.target.value;
        render();
      });
    }

    const wmToggle = document.getElementById('admin-toggle-watermark');
    if (wmToggle) {
      wmToggle.addEventListener('change', function (e) {
        global.RC.auth.updateSettings({ watermarkEnabled: e.target.checked });
        global.RC.utils.toast('Diagonal watermark ' + (e.target.checked ? 'enabled' : 'disabled') + ' globally.', 'info');
      });
    }

    const blurToggle = document.getElementById('admin-toggle-blur');
    if (blurToggle) {
      blurToggle.addEventListener('change', function (e) {
        global.RC.auth.updateSettings({ blurShieldEnabled: e.target.checked });
        global.RC.utils.toast('Anti-screenshot blur shield ' + (e.target.checked ? 'enabled' : 'disabled') + ' globally.', 'info');
      });
    }

    // Approve / Reject pending UPI payments
    body.querySelectorAll('[data-pay-approve]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const res = global.RC.auth.adminApprovePayment(btn.getAttribute('data-pay-approve'));
        if (!res.ok) { global.RC.utils.toast(res.error, 'error'); return; }
        global.RC.utils.toast('Approved & granted ' + res.plan.name + ' to ' + res.user.email + '!', 'success', 4000);
        render();
      });
    });
    body.querySelectorAll('[data-pay-reject]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const res = global.RC.auth.adminRejectPayment(btn.getAttribute('data-pay-reject'));
        if (!res.ok) { global.RC.utils.toast(res.error, 'error'); return; }
        global.RC.utils.toast('Payment rejected.', 'warning');
        render();
      });
    });

    // Save UPI QR & WhatsApp notification settings
    const upiForm = document.getElementById('admin-upi-settings-form');
    if (upiForm) {
      upiForm.addEventListener('submit', function (e) {
        e.preventDefault();
        global.RC.auth.updateSettings({
          upiId: document.getElementById('adm-upi-id').value.trim(),
          payeeName: document.getElementById('adm-payee-name').value.trim() || 'ResumeCraft Pro',
          adminWhatsapp: document.getElementById('adm-wa-num').value.replace(/\D/g, '')
        });
        global.RC.utils.toast('UPI QR & notification settings saved!', 'success');
        render();
      });
    }
    const qrUpload = document.getElementById('adm-qr-upload');
    if (qrUpload) {
      qrUpload.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (ev) {
          global.RC.auth.updateSettings({ upiQrImage: ev.target.result });
          global.RC.utils.toast('Custom UPI QR image uploaded!', 'success');
          render();
        };
        reader.readAsDataURL(file);
      });
    }
    const qrRemove = document.getElementById('adm-qr-remove');
    if (qrRemove) {
      qrRemove.addEventListener('click', function () {
        global.RC.auth.updateSettings({ upiQrImage: global.RC.CONFIG.DEFAULT_UPI_QR_IMAGE || 'assets/payments/upi-qr.jpg' });
        global.RC.utils.toast('Reset to default PhonePe QR image.', 'info');
        render();
      });
    }

    body.querySelectorAll('[data-ticket-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const res = global.RC.auth.adminResolveTicket(btn.getAttribute('data-ticket-toggle'), btn.getAttribute('data-next'));
        if (res.ok) {
          global.RC.utils.toast('Ticket marked ' + res.ticket.status + '.', 'success', 2200);
          render();
        }
      });
    });
    body.querySelectorAll('[data-ticket-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const res = global.RC.auth.adminDeleteTicket(btn.getAttribute('data-ticket-del'));
        if (res.ok) {
          global.RC.utils.toast('Ticket deleted.', 'warning', 2200);
          render();
        }
      });
    });

    const issueForm = document.getElementById('admin-issue-token-form');
    if (issueForm) {
      issueForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const res = global.RC.auth.adminIssueToken({
          code: document.getElementById('tok-code').value,
          label: document.getElementById('tok-label').value,
          planType: document.getElementById('tok-plan').value,
          expiryDate: document.getElementById('tok-expiry').value,
          maxUses: document.getElementById('tok-maxuses').value
        });
        if (!res.ok) {
          global.RC.utils.toast(res.error, 'error');
          return;
        }
        global.RC.utils.toast('Token issued: ' + res.token.code, 'success', 4000);
        render();
      });
    }

    body.querySelectorAll('[data-copy-token]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const code = btn.getAttribute('data-copy-token');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(function () {});
        }
        global.RC.utils.toast('Copied token: ' + code, 'info', 2000);
      });
    });

    body.querySelectorAll('[data-token-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const res = global.RC.auth.adminToggleToken(btn.getAttribute('data-token-toggle'));
        if (res.ok) {
          global.RC.utils.toast('Token ' + res.token.code + ' ' + (res.token.active ? 'enabled.' : 'paused.'), 'info');
          render();
        }
      });
    });

    body.querySelectorAll('[data-token-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const res = global.RC.auth.adminDeleteToken(btn.getAttribute('data-token-delete'));
        if (res.ok) {
          global.RC.utils.toast('Token deleted.', 'warning');
          render();
        }
      });
    });

    body.querySelectorAll('[data-admin-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const action = btn.getAttribute('data-admin-action');
        const userId = btn.getAttribute('data-user-id');
        let res = null;
        if (action === 'grant') {
          res = global.RC.auth.adminGrantPro(userId);
          if (res.ok) global.RC.utils.toast('Granted 30-day Pro Monthly access to ' + res.user.email, 'success');
        } else if (action === 'revoke') {
          res = global.RC.auth.adminRevoke(userId);
          if (res.ok) global.RC.utils.toast('Revoked subscription & credits for ' + res.user.email, 'warning');
        } else if (action === 'role') {
          res = global.RC.auth.adminToggleRole(userId);
          if (res.ok) global.RC.utils.toast(res.user.email + ' is now ' + res.user.role.toUpperCase(), 'info');
        }
        if (res && !res.ok) {
          global.RC.utils.toast(res.error, 'error');
        }
        render();
      });
    });
  }

  function initPage() {
    if (!isPageMode() || pageInitialized) return;
    pageInitialized = true;

    const notifyBtn = document.getElementById('admin-btn-notify');
    if (notifyBtn && global.RC.notify) {
      notifyBtn.addEventListener('click', async function () {
        const perm = global.RC.notify.getPermission();
        if (perm === 'granted') {
          global.RC.notify.send({ title: 'Alerts Are Active ✓', body: 'You will be notified on new payments, users & tickets.', tag: 'admin-ping', url: 'admin.html', kind: 'success' });
          return;
        }
        const res = await global.RC.notify.requestPermission();
        updateNotifyHeaderBtn();
        if (res.ok) {
          global.RC.notify.send({ title: 'Admin Alerts Enabled!', body: 'Real-time notifications are now ON.', kind: 'success', url: 'admin.html' });
        } else if (res.error) {
          global.RC.utils.toast(res.error, 'warning', 4500);
        }
        render();
      });
    }
    const refreshBtn = document.getElementById('admin-btn-refresh');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', async function () {
        if (global.RC.cloud && global.RC.cloud.isReady() && global.RC.auth.isAdmin()) {
          await global.RC.cloud.refreshAdminData();
        }
        render();
        global.RC.utils.toast('Dashboard refreshed!', 'info', 1800);
      });
    }
    const logoutBtn = document.getElementById('admin-btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async function () {
        if (global.RC.cloud && global.RC.cloud.isReady()) await global.RC.cloud.signOut();
        else global.RC.auth.logout();
        render();
      });
    }
    if (global.RC.cloud && global.RC.cloud.isReady() && global.RC.auth.isAdmin()) {
      global.RC.cloud.subscribeAdminData();
    }
    // Live cross-tab sync: if a user logs in / pays / opens a ticket in another tab, update instantly!
    global.addEventListener('storage', function () {
      if (isPageMode()) render();
    });

    render();
  }

  global.RC.admin = {
    open: openModal,
    close: closeModal,
    render: render,
    initPage: initPage
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPage);
  } else {
    initPage();
  }
})(window);
