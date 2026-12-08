/* ==========================================================================
   Yog Sakshi — Studio Portal (GitHub Pages front end)
   Talks to the Google Sheet through the Apps Script web app (doPost).
   ========================================================================== */
(function () {
  'use strict';

  const CFG = window.YS_CONFIG || {};
  const API_URL = String(CFG.apiUrl || '').trim();
  const S = { token: null, user: null, meta: null, tab: null, cache: {}, loadedAt: {}, charts: [], badges: {}, installEvt: null };
  const app = document.getElementById('app');
  const layer = document.getElementById('layer');
  const view = () => document.getElementById('view');

  /* ---------------- icons ---------------- */
  const IC = {
    overview: '<rect x="3" y="3" width="7.5" height="9" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="5.5" rx="1.8"/><rect x="13.5" y="11.5" width="7.5" height="9.5" rx="1.8"/><rect x="3" y="15" width="7.5" height="6" rx="1.8"/>',
    verify: '<path d="M12 3l7.5 3v5.5c0 4.8-3.3 8.2-7.5 9.5-4.2-1.3-7.5-4.7-7.5-9.5V6z"/><path d="m8.8 12.2 2.2 2.2 4.4-4.6"/>',
    members: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    renewals: '<path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><path d="M3 21v-5h5"/>',
    classes: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/><path d="m9 15.5 2 2 4-4"/>',
    leaves: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    announce: '<path d="m3 11 16-6v14L3 13z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/><path d="M19 9.5c1.2.4 2 1.4 2 2.5s-.8 2.1-2 2.5"/>',
    myclasses: '<path d="m22 8-6 4 6 4z"/><rect x="2" y="6" width="14" height="12" rx="2.5"/>',
    leave: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    tools: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    wa: '<path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.1z"/><path d="M9 9.2c0 3 2.6 5.8 5.8 5.8l1.2-1.4-2-1-.9.8c-1-.4-1.9-1.3-2.3-2.3l.8-.9-1-2L9.3 9"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    rupee: '<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3c6.67 0 6.67-10 0-10"/>',
    wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v3"/><path d="M3 5v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/><path d="M22 12h-5a2 2 0 0 0 0 4h5z"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    mail: '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="m22 7.5-10 6-10-6"/>',
    userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
    userminus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11h-6"/>',
    sparkle: '<path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.9L12 18.3l-1.8-5.6-5.7-1.9L10.2 9z"/><path d="M19 3v3M17.5 4.5h3"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M9.9 4.2A9.8 9.8 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.2 3.2M6.6 6.6C3.9 8.4 2 12 2 12s3.5 8 10 8c1.8 0 3.4-.5 4.8-1.3"/><path d="m2 2 20 20"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    receipt: '<path d="M4 3v18l2.5-1.5L9 21l3-1.5 3 1.5 2.5-1.5L20 21V3l-2.5 1.5L15 3l-3 1.5L9 3 6.5 4.5z"/><path d="M8 9h8M8 13h5"/>',
    dot: '<circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/>',
    minus: '<path d="M7 12h10"/>',
    excl: '<path d="M12 6v8M12 18h.01"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  const icon = (n) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || '') + '</svg>';

  /* ---------------- helpers ---------------- */
  const h = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DAYL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const pd = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const todayIso = () => (S.meta && S.meta.today) || iso(new Date());
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const diffDays = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
  function fd(isoStr, withDay) {
    const d = pd(isoStr); if (!d) return '—';
    const ty = (pd(todayIso()) || new Date()).getFullYear();
    return (withDay ? DAY[d.getDay()] + ', ' : '') + d.getDate() + ' ' + MON[d.getMonth()] + (d.getFullYear() !== ty ? ' ' + d.getFullYear() : '');
  }
  function money(n) {
    n = Math.round(Number(n) || 0); const s = String(Math.abs(n));
    const out = s.length > 3 ? s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3) : s;
    return (n < 0 ? '-' : '') + '₹' + out;
  }
  function compact(n) {
    n = Math.round(Number(n) || 0);
    if (n >= 1e7) return (n / 1e7).toFixed(1).replace(/\.0$/, '') + 'Cr';
    if (n >= 1e5) return (n / 1e5).toFixed(1).replace(/\.0$/, '') + 'L';
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'K';
    return String(n);
  }
  const first = (name) => String(name || '').trim().split(/\s+/)[0] || '';
  const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase() || '?';
  const AV = ['#4f7a5c', '#b98a45', '#3d68b8', '#c2583a', '#7a5aa6', '#2f7f86', '#8a6a3c'];
  const avColor = (name) => { let x = 0; for (const ch of String(name || '')) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return AV[x % AV.length]; };
  const avatar = (name, extra) => '<span class="avatar ' + (extra || '') + '" style="background:' + avColor(name) + '">' + h(initials(name)) + '</span>';
  const plural = (n, w, pl) => n + ' ' + (n === 1 ? w : (pl || w + 's'));
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function chip(st) {
    const map = { 'Active': 'ok', 'Active (renewed)': 'ok', 'Held': 'ok', 'Approved': 'ok', 'Added': 'ok', 'Expiring soon': 'warn', 'Pending': 'warn',
      'Upcoming': 'info', 'Today': 'info', 'Demo booked': 'pink', 'Demo today': 'pink', 'Expired': 'bad', 'Cancelled': 'bad', 'Rejected': 'bad',
      'Removed': 'bad', 'Not activated': 'violet', 'Withdrawn': 'plain', 'Demo done': 'plain', 'Provisional': 'warn', 'Declined': 'bad' };
    return '<span class="chip ' + (map[st] || 'plain') + '">' + h(st || '—') + '</span>';
  }
  const opts = (list, sel) => list.map((x) => '<option' + (x === sel ? ' selected' : '') + '>' + h(x) + '</option>').join('');

  let toastT;
  function toast(msg, bad) {
    const t = document.getElementById('toast');
    t.innerHTML = icon(bad ? 'alert' : 'check') + '<span>' + h(msg) + '</span>';
    t.className = 'show' + (bad ? ' bad' : '');
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = bad ? 'bad' : ''; }, bad ? 5200 : 3200);
  }
  async function busy(btn, fn) {
    if (!btn) return fn();
    const t = btn.innerHTML; btn.disabled = true;
    btn.innerHTML = '<span class="spin' + (btn.classList.contains('ghost') || btn.classList.contains('quiet') ? '' : ' light') + '" style="width:15px;height:15px"></span>' + t.replace(/<svg[\s\S]*?<\/svg>/, '');
    try { return await fn(); } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = t; } }
  }
  function countUps(root) {
    (root || document).querySelectorAll('[data-count]').forEach((el) => {
      const to = Number(el.dataset.count) || 0, fmt = el.dataset.fmt === 'money' ? money : (n) => String(Math.round(n));
      if (reduced() || to === 0 || root && root.classList && root.classList.contains('no-anim')) { el.textContent = fmt(to); return; }
      const t0 = performance.now(), dur = 900;
      const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(to * e); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  /* layer: modal / drawer / sheet */
  let layerClose = null;
  function openLayer(html, onClose) {
    layer.innerHTML = html; layerClose = onClose || null;
    document.body.style.overflow = 'hidden';
    layer.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', closeLayer));
    const f = layer.querySelector('[autofocus], .modal input, .modal select, .modal button.btn:not(.ghost)');
    if (f) setTimeout(() => f.focus(), 60);
  }
  function closeLayer() {
    if (!layer.innerHTML) return;
    layer.innerHTML = ''; document.body.style.overflow = '';
    const c = layerClose; layerClose = null; if (c) c();
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { hideTip(); if (askClose) askClose(); else if (layer.innerHTML) closeLayer(); else if (chatOpen()) closeChat(); } });

  let askClose = null;
  function ask(o) {
    return new Promise((resolve) => {
      const root = document.createElement('div'); root.className = 'ask-layer';
      let done = false;
      const fin = (v) => { if (done) return; done = true; root.remove(); askClose = null; if (!layer.innerHTML) document.body.style.overflow = ''; resolve(v); };
      root.innerHTML = '<div class="scrim" style="z-index:50"></div><div class="modal" style="z-index:51" role="alertdialog" aria-modal="true" aria-label="' + h(o.title) + '">' +
        '<button class="icon-btn close" data-no aria-label="Close">' + icon('x') + '</button><h3>' + h(o.title) + '</h3><p>' + (o.html || h(o.text || '')) + '</p>' +
        '<div class="acts"><button class="btn ghost" data-no>Cancel</button><button class="btn ' + (o.danger ? 'red' : o.tone || '') + '" data-ok>' + h(o.ok || 'Confirm') + '</button></div></div>';
      document.body.appendChild(root); document.body.style.overflow = 'hidden';
      askClose = () => fin(false);
      root.querySelector('.scrim').onclick = () => fin(false);
      root.querySelectorAll('[data-no]').forEach((b) => (b.onclick = () => fin(false)));
      const ok = root.querySelector('[data-ok]'); ok.onclick = () => fin(true); setTimeout(() => ok.focus(), 60);
    });
  }

  /* tooltip */
  let tipEl;
  function showTip(html, x, y) {
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip'; document.body.appendChild(tipEl); }
    tipEl.innerHTML = html; tipEl.classList.add('show');
    const r = tipEl.getBoundingClientRect(), vw = window.innerWidth;
    let left = x + 14, top = y - r.height - 12;
    if (left + r.width > vw - 8) left = x - r.width - 14;
    if (left < 8) left = 8;
    if (top < 8) top = y + 18;
    tipEl.style.left = left + 'px'; tipEl.style.top = top + 'px';
  }
  function hideTip() { if (tipEl) tipEl.classList.remove('show'); }
  window.addEventListener('scroll', hideTip, { passive: true });

  /* ---------------- API ---------------- */
  async function api(fn, ...args) {
    if (!API_URL) throw new Error('The portal is not connected yet — put the script address in config.js.');
    let res;
    try {
      res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args }), redirect: 'follow' });
    } catch (e) {
      throw new Error(navigator.onLine === false ? 'You are offline. Check your internet and try again.' : 'Could not reach the studio server. Please try again — if it keeps happening, check that the web app is deployed for “Anyone”.');
    }
    let j;
    try { j = await res.json(); } catch (e) { throw new Error('The studio server sent an unexpected reply. Check that the script is deployed as a web app for “Anyone”.'); }
    if (!j || !j.ok) {
      const m = String((j && j.error) || 'Something went wrong.');
      if (m.indexOf('SESSION_EXPIRED') >= 0) { logout(true); throw new Error('Please sign in again.'); }
      throw new Error(m);
    }
    return j.data;
  }
  const call = (fn, ...a) => api(fn, S.token, ...a);

  /* ---------------- tabs ---------------- */
  const TABS = {
    overview: { label: 'Overview', icon: 'overview', roles: ['Admin'], render: renderOverview, fetch: () => call('apiOverview') },
    verify: { label: 'Verify payments', short: 'Verify', icon: 'verify', roles: ['Admin'], render: renderVerify, fetch: () => call('apiPending') },
    members: { label: 'Members', icon: 'members', roles: ['Admin'], render: renderMembers, fetch: () => call('apiMembers') },
    renewals: { label: 'Renewals', icon: 'renewals', roles: ['Admin', 'Renewals'], render: renderRenewals, fetch: () => call('apiRenewals') },
    classes: { label: 'Classes', icon: 'classes', roles: ['Admin'], render: renderClasses, fetch: () => call('apiClasses') },
    leaves: { label: 'Leave requests', short: 'Leaves', icon: 'leaves', roles: ['Admin'], render: renderLeaves, fetch: () => call('apiLeaves') },
    finance: { label: 'Finance', icon: 'rupee', roles: ['Admin'], render: renderFinance, fetch: () => call('apiFinance') },
    announce: { label: 'Announce', icon: 'announce', roles: ['Admin'], render: renderAnnounce },
    myclasses: { label: 'My classes', icon: 'myclasses', roles: ['Trainer', 'Admin'], needsTrainer: true, render: renderMyClasses, fetch: () => call('apiTrainer') },
    leave: { label: 'Apply for leave', short: 'Leave', icon: 'leave', roles: ['Trainer'], needsTrainer: true, render: renderLeaveForm, fetch: () => call('apiTrainer') },
    tools: { label: 'Tools', icon: 'tools', roles: ['Admin'], render: renderTools }
  };
  const myTabs = () => Object.keys(TABS).filter((k) => TABS[k].roles.indexOf(S.user.role) >= 0 && (!TABS[k].needsTrainer || S.user.trainer));
  const roleLabel = (r) => (r === 'Admin' ? 'Full access' : r === 'Renewals' ? 'Renewals' : 'Trainer');

  /* ---------------- login ---------------- */
  function renderLogin(msg) {
    document.title = 'Sign in — Yog Sakshi';
    const em = store.get('ys_email') || '';
    app.innerHTML =
      '<div class="login"><div class="login-art"><img class="wordmark" src="logo-white.svg" alt="Yog Sakshi Studio">' +
      '<div><div class="breath"><div class="breath-ring"><img src="lotus-white.svg" alt=""></div><div class="breath-word" id="bw">Inhale</div></div></div>' +
      '<div><blockquote>Your studio, in one calm place.</blockquote><div class="foot" style="margin-top:14px">Members · renewals · classes · leave</div></div></div>' +
      '<div class="login-form"><form class="login-card" id="lf" autocomplete="on"><img class="mobile-logo" src="logo.svg" alt="Yog Sakshi Studio">' +
      '<h1>Welcome back</h1><p class="sub">Sign in with your email and PIN.</p>' +
      '<div class="field"><label class="lb" for="em">Email</label><input type="email" id="em" autocomplete="username" required value="' + h(em) + '" placeholder="you@gmail.com"></div>' +
      '<div class="field"><label class="lb" for="pin">PIN</label><div class="pin-wrap"><input type="password" id="pin" inputmode="numeric" autocomplete="current-password" required placeholder="••••">' +
      '<button type="button" id="eye" aria-label="Show PIN">' + icon('eye') + '</button></div></div>' +
      '<button class="btn block" id="lb" type="submit">Sign in ' + icon('arrow') + '</button><div class="err" id="lerr" role="alert">' + h(msg || '') + '</div>' +
      '<div class="hint">Forgot your PIN? Ask the studio admin.</div></form></div></div>';
    const lf = document.getElementById('lf');
    document.getElementById(em ? 'pin' : 'em').focus();
    document.getElementById('eye').onclick = () => {
      const p = document.getElementById('pin'), show = p.type === 'password';
      p.type = show ? 'text' : 'password';
      document.getElementById('eye').innerHTML = icon(show ? 'eyeoff' : 'eye');
    };
    const bw = document.getElementById('bw');
    let inhale = true; clearInterval(S.breathT);
    S.breathT = setInterval(() => { if (!bw.isConnected) return clearInterval(S.breathT); inhale = !inhale; bw.textContent = inhale ? 'Inhale' : 'Exhale'; }, 4000);
    lf.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = document.getElementById('lerr'); err.textContent = '';
      const email = document.getElementById('em').value.trim(), pin = document.getElementById('pin').value.trim();
      busy(document.getElementById('lb'), async () => {
        try {
          const r = await api('apiLogin', email, pin);
          S.token = r.token; store.set('ys_t', r.token); store.set('ys_email', email);
          await start();
        } catch (ex) { err.textContent = ex.message; document.getElementById('pin').select(); }
      });
    });
  }

  function logout(expired) {
    if (S.token && !expired) api('apiLogout', S.token).catch(() => {});
    S.token = null; S.user = null; S.meta = null; S.cache = {}; store.set('ys_t', null);
    closeLayer(); hideTip(); unmountAssistant();
    renderLogin(expired ? 'Your session ended. Please sign in again.' : '');
  }

  /* ---------------- shell ---------------- */
  async function start() {
    const meta = await call('apiInit');
    S.meta = meta; S.user = meta.user;
    const keys = myTabs();
    const navBtn = (k) => '<button data-t="' + k + '">' + icon(TABS[k].icon) + '<span>' + h(TABS[k].label) + '</span><span class="badge" data-b="' + k + '" hidden></span></button>';
    const adminGroups = S.user.role === 'Admin';
    let nav = '';
    if (adminGroups) {
      const g1 = ['overview', 'verify', 'members', 'renewals'].filter((k) => keys.indexOf(k) >= 0);
      const g2 = ['classes', 'finance', 'leaves', 'myclasses'].filter((k) => keys.indexOf(k) >= 0);
      const g3 = ['announce', 'tools'].filter((k) => keys.indexOf(k) >= 0);
      nav = g1.map(navBtn).join('') + '<div class="group">Studio</div>' + g2.map(navBtn).join('') + '<div class="group">Reach out</div>' + g3.map(navBtn).join('');
    } else nav = keys.map(navBtn).join('');
    const bottom = keys.length > 5 ? keys.slice(0, 4).concat(['_more']) : keys;
    app.innerHTML =
      '<div class="shell' + (keys.length < 2 ? ' single' : '') + '"><aside class="side"><img class="wordmark" src="logo-white.svg" alt="Yog Sakshi Studio"><nav class="nav" id="nav">' + nav + '</nav>' +
      '<div class="spacer"></div><div class="install" id="inst" hidden>Install the portal on this computer for one-click access.<button class="btn sm" id="instBtn">' + icon('download') + 'Install app</button></div>' +
      '<div class="me">' + avatar(S.user.name) + '<div class="who"><b>' + h(S.user.name) + '</b><span>' + roleLabel(S.user.role) + '</span></div><button id="lo" title="Log out" aria-label="Log out">' + icon('logout') + '</button></div></aside>' +
      '<main class="main"><div class="mbar"><img src="logo.svg" alt="Yog Sakshi Studio"><span class="sp"></span><button class="icon-btn" id="mref" aria-label="Refresh">' + icon('refresh') + '</button>' +
      '<button class="avatar" id="menuBtn" aria-label="Menu" style="background:' + avColor(S.user.name) + '">' + h(initials(S.user.name)) + '</button></div>' +
      (meta.testMode ? '<div class="banner">' + icon('alert') + '<span><b>Test mode is on.</b> Every email goes only to ' + h(meta.testMode) + '. Clear it in the Settings tab to go live.</span></div>' : '') +
      (S.user.role === 'Admin' && !meta.mailImported && meta.importedCount ? '<div class="banner" style="background:var(--info-soft);color:#2c4f8f;border-color:#cfdaf0">' + icon('mail') + '<span><b>' + plural(meta.importedCount, 'existing member') + ' get no emails</b> until they renew. To change that, set “Email existing (imported) members” to Yes in the Settings tab.</span></div>' : '') +
      '<div class="topbar"><div class="ttl"><h1 id="pt"></h1><div class="date" id="pdate"></div></div><button class="icon-btn hide-sm" id="ref" title="Refresh" aria-label="Refresh">' + icon('refresh') + '</button></div>' +
      '<div id="view"></div></main>' +
      (keys.length > 1 ? '<nav class="bnav" id="bnav">' + bottom.map((k) => k === '_more'
        ? '<button data-more>' + icon('more') + '<span>More</span><span class="badge" data-b="_more" hidden></span></button>'
        : '<button data-t="' + k + '">' + icon(TABS[k].icon) + '<span>' + h(TABS[k].short || TABS[k].label) + '</span><span class="badge" data-b="' + k + '" hidden></span></button>').join('') + '</nav>' : '') +
      '</div>';
    app.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => go(b.dataset.t)));
    const more = app.querySelector('[data-more]'); if (more) more.onclick = openMenu;
    document.getElementById('menuBtn').onclick = openMenu;
    document.getElementById('lo').onclick = () => logout();
    document.getElementById('ref').onclick = () => refresh(document.getElementById('ref'));
    document.getElementById('mref').onclick = () => refresh(document.getElementById('mref'));
    setupInstall(); mountAssistant();
    const want = (location.hash || '').replace(/^#\/?/, '');
    go(keys.indexOf(want) >= 0 ? want : keys[0], true);
    // badge counts in the background
    if (S.user.role === 'Admin' && want !== 'overview' && keys[0] === 'overview') call('apiOverview').then((d) => { S.cache.overview = d; S.loadedAt.overview = Date.now(); setBadgesFromOverview(d); }).catch(() => {});
  }

  function openMenu() {
    const keys = myTabs();
    openLayer('<div class="scrim" data-x></div><div class="sheet" role="dialog" aria-label="Menu"><div class="grab"></div>' +
      '<div class="me">' + avatar(S.user.name) + '<div class="who"><b>' + h(S.user.name) + '</b><span>' + roleLabel(S.user.role) + '</span></div><button id="slo" aria-label="Log out">' + icon('logout') + '</button></div>' +
      '<nav class="nav">' + keys.map((k) => '<button data-st="' + k + '" class="' + (S.tab === k ? 'on' : '') + '">' + icon(TABS[k].icon) + '<span>' + h(TABS[k].label) + '</span>' +
        (S.badges[k] ? '<span class="badge">' + S.badges[k] + '</span>' : '') + '</button>').join('') + '</nav>' +
      (S.installEvt ? '<button class="btn block" id="sinst" style="margin-top:12px">' + icon('download') + 'Install on this phone</button>'
        : isIos() && !standalone() ? '<p class="small muted" style="margin:14px 6px 0">To install on iPhone: tap <b>Share</b> → <b>Add to Home Screen</b>.</p>' : '') + '</div>');
    layer.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => { closeLayer(); go(b.dataset.st); }));
    document.getElementById('slo').onclick = () => { closeLayer(); logout(); };
    const si = document.getElementById('sinst'); if (si) si.onclick = () => { closeLayer(); doInstall(); };
  }

  function setBadge(k, n) {
    S.badges[k] = n || 0;
    document.querySelectorAll('[data-b="' + k + '"]').forEach((b) => { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; });
    const bnav = document.getElementById('bnav');
    if (bnav && bnav.querySelector('[data-b="_more"]')) {
      const shown = [...bnav.querySelectorAll('[data-t]')].map((b) => b.dataset.t);
      const rest = Object.keys(S.badges).filter((x) => shown.indexOf(x) < 0 && x !== '_more').reduce((a, x) => a + (S.badges[x] || 0), 0);
      const mb = bnav.querySelector('[data-b="_more"]'); mb.hidden = !rest; mb.textContent = rest;
    }
  }
  function setBadgesFromOverview(d) { setBadge('verify', d.counts.notActivated); setBadge('leaves', d.counts.pendingLeaves); }

  function greeting() {
    const hr = new Date().getHours();
    return (hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening') + ', ' + first(S.user.name);
  }

  function go(k, initial) {
    if (!TABS[k]) return;
    S.tab = k; closeLayer(); hideTip(); S.charts = [];
    if (!initial || location.hash !== '#/' + k) history.replaceState(null, '', '#/' + k);
    document.querySelectorAll('[data-t]').forEach((b) => b.classList.toggle('on', b.dataset.t === k));
    document.getElementById('pt').textContent = k === 'overview' || (k === 'myclasses' && S.user.role === 'Trainer') ? greeting() : TABS[k].label;
    const d = pd(todayIso());
    document.getElementById('pdate').textContent = d ? DAYL[d.getDay()] + ', ' + d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear() : '';
    document.title = TABS[k].label + ' — Yog Sakshi';
    window.scrollTo(0, 0);
    load(k);
  }

  async function load(k, quiet) {
    const t = TABS[k];
    const v = view();
    if (!t.fetch) { v.className = ''; v.innerHTML = ''; restartAnim(v); t.render(); return; }
    const cached = S.cache[k];
    if (cached && !quiet) { v.className = ''; restartAnim(v); t.render(cached); }
    else if (!cached) { v.className = ''; v.innerHTML = skeleton(k); }
    try {
      const data = await t.fetch();
      S.cache[k] = data; S.loadedAt[k] = Date.now();
      if (S.tab !== k) return;
      const sy = window.scrollY;
      v.className = cached ? 'no-anim' : ''; if (!cached) restartAnim(v);
      t.render(data);
      if (cached) window.scrollTo(0, sy);
    } catch (e) {
      if (S.tab !== k || !S.token) return;
      if (cached) toast(e.message, true);
      else v.innerHTML = '<div class="card empty"><span class="big">🌧️</span><b>Couldn\'t load this page.</b><p class="muted">' + h(e.message) + '</p><button class="btn ghost sm" id="retry">' + icon('refresh') + 'Try again</button></div>';
      const r = document.getElementById('retry'); if (r) r.onclick = () => load(k);
    }
  }
  function restartAnim(v) { v.style.animation = 'none'; void v.offsetWidth; v.style.animation = ''; }
  async function refresh(btn) {
    if (!TABS[S.tab].fetch) return;
    btn.classList.add('spinning');
    try { await load(S.tab, true); } finally { btn.classList.remove('spinning'); }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && S.token && S.tab && TABS[S.tab].fetch && Date.now() - (S.loadedAt[S.tab] || 0) > 120000) load(S.tab, true);
  });
  window.addEventListener('hashchange', () => {
    const k = (location.hash || '').replace(/^#\/?/, '');
    if (S.user && k && k !== S.tab && myTabs().indexOf(k) >= 0) go(k);
  });
  let rsz;
  window.addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => S.charts.forEach((f) => f()), 120); });

  function skeleton(k) {
    const b = (h2, w) => '<div class="sk" style="height:' + h2 + 'px;' + (w ? 'width:' + w : '') + '"></div>';
    if (k === 'overview') return '<div class="grid g-hero">' + b(250) + '<div class="tiles">' + [1, 2, 3, 4, 5, 6].map(() => b(112)).join('') + '</div></div><div class="grid g2 mt">' + b(320) + b(320) + '</div>';
    return '<div class="grid" style="gap:12px">' + b(54, '60%') + [1, 2, 3, 4].map(() => b(86)).join('') + '</div>';
  }

  /* ---------------- charts ---------------- */
  function niceMax(v) {
    if (!(v > 0)) return 4;
    const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 4 ? 4 : n <= 5 ? 5 : 10) * p;
  }
  function colPath(x, y, w, hgt, r) {
    r = Math.max(0, Math.min(r, w / 2, hgt));
    return 'M' + x + ',' + (y + hgt) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + hgt) + 'Z';
  }
  /** Columns (stacked when several series). Every column has a hover/focus tooltip; a table view sits beside it. */
  function columns(box, o) {
    box.classList.add('chart');
    let lastW = 0;
    const draw = () => {
      if (!box.isConnected) return;
      const W = Math.max(240, box.clientWidth), H = o.height || 210;
      if (W === lastW) return;
      if (lastW) box.classList.add('no-anim');
      lastW = W;
      const padL = o.yAxis === false ? 4 : 42, padR = 4, padT = 22, padB = o.xsub ? 38 : 26;
      const totals = o.data.map((d) => o.series.reduce((a, s) => a + (Number(d.values[s.k]) || 0), 0));
      const max = niceMax(Math.max.apply(null, totals.concat([o.minMax || 0])));
      const iw = W - padL - padR, ih = H - padT - padB, n = o.data.length, band = iw / n, bw = Math.min(o.barMax || 24, band * .62);
      const y = (v) => padT + ih - (v / max) * ih;
      let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '" role="img" aria-label="' + h(o.aria || '') + '">';
      if (o.yAxis !== false) for (let i = 0; i <= 4; i++) { const t = max * i / 4; s += '<line class="grid-l" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(t).toFixed(1) + '" y2="' + y(t).toFixed(1) + '"/><text class="tick" x="' + (padL - 8) + '" y="' + (y(t) + 4).toFixed(1) + '" text-anchor="end">' + h((o.yfmt || String)(t)) + '</text>'; }
      s += '<line class="base-l" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(0) + '" y2="' + y(0) + '"/>';
      o.data.forEach((d, i) => {
        const cx = padL + band * i + band / 2, x = cx - bw / 2;
        s += '<g class="col" data-i="' + i + '" tabindex="0" aria-label="' + h(o.label(d, i)) + '"><rect class="band" x="' + (padL + band * i + 2) + '" y="' + (padT - 10) + '" width="' + Math.max(0, band - 4) + '" height="' + (ih + 10) + '" rx="8"/>';
        let acc = 0, segs = '';
        const live = o.series.filter((sr) => (Number(d.values[sr.k]) || 0) > 0);
        live.forEach((sr, j) => {
          const v = Number(d.values[sr.k]); const bottom = y(acc) - (j > 0 ? 2 : 0); acc += v; const top = y(acc);
          const hgt = bottom - top; if (hgt <= 0.5) return;
          segs += '<path class="fade" fill="' + sr.color + '" d="' + (j === live.length - 1 ? colPath(x, top, bw, hgt, 4) : 'M' + x + ',' + top + 'h' + bw + 'v' + hgt + 'h' + (-bw) + 'Z') + '"/>';
        });
        if (segs) s += '<g class="grow-y" style="animation-delay:' + (i * 55) + 'ms">' + segs + '</g>';
        if (o.cap && o.cap(d, i, totals[i])) s += '<text class="val" x="' + cx + '" y="' + (y(totals[i]) - 7) + '" text-anchor="middle">' + h(o.capText ? o.capText(totals[i]) : totals[i]) + '</text>';
        s += '<text x="' + cx + '" y="' + (H - padB + 16) + '" text-anchor="middle"' + (o.xbold && o.xbold(d, i) ? ' style="fill:var(--ink);font-weight:700"' : '') + '>' + h(o.xlab(d, i)) + '</text>';
        if (o.xsub) s += '<text x="' + cx + '" y="' + (H - padB + 30) + '" text-anchor="middle" style="font-size:10px">' + h(o.xsub(d, i)) + '</text>';
        s += '<rect class="hit" x="' + (padL + band * i) + '" y="' + (padT - 10) + '" width="' + band + '" height="' + (ih + padB + 10) + '"/></g>';
      });
      box.innerHTML = s + '</svg>';
    };
    draw(); S.charts.push(draw);
    box._o = o;
    if (box._bound) return;
    box._bound = true;
    const pick = (t) => t && t.closest && t.closest('g.col');
    const on = (g, x, yy) => {
      box.querySelectorAll('g.col.on').forEach((e) => e !== g && e.classList.remove('on'));
      if (!g) { box.classList.remove('hovering'); hideTip(); return; }
      g.classList.add('on'); box.classList.add('hovering');
      const i = +g.dataset.i, oo = box._o; showTip(oo.tip(oo.data[i], i), x, yy);
    };
    box.addEventListener('pointermove', (e) => on(pick(e.target), e.clientX, e.clientY));
    box.addEventListener('pointerleave', () => on(null));
    box.addEventListener('focusin', (e) => { const g = pick(e.target); if (g) { const r = g.getBoundingClientRect(); on(g, r.left + r.width / 2, r.top + 20); } });
    box.addEventListener('focusout', () => on(null));
    box.addEventListener('click', (e) => { const g = pick(e.target); if (g && box._o.onClick) box._o.onClick(+g.dataset.i); });
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const g = pick(e.target); if (g && box._o.onClick) box._o.onClick(+g.dataset.i); } });
  }
  const tipRow = (label, value, color) => '<div class="r"><span>' + (color ? '<i style="background:' + color + '"></i>' : '') + h(label) + '</span><em>' + h(value) + '</em></div>';

  function hbars(list) {
    const max = Math.max(1, ...list.map((x) => x.value));
    return '<div class="hbars">' + list.map((x, i) => '<div class="hb" tabindex="0" data-i="' + i + '"><div class="nm"><b>' + h(x.label) + '</b><span>' + h(x.sub || '') + '</span></div>' +
      '<div class="bar-area"><div class="bar' + (x.value ? '' : ' zero') + '" style="width:' + (x.value / max * 82).toFixed(1) + '%;animation-delay:' + (i * 70) + 'ms"></div><span class="v">' + x.value + '</span></div></div>').join('') + '</div>';
  }
  function bindHbars(root, list) {
    root.querySelectorAll('.hb').forEach((r) => {
      const t = () => list[+r.dataset.i].tip;
      r.onpointermove = (e) => showTip(t(), e.clientX, e.clientY);
      r.onpointerleave = hideTip;
      r.onfocus = () => { const b = r.getBoundingClientRect(); showTip(t(), b.left + b.width / 2, b.top); };
      r.onblur = hideTip;
    });
  }
  /** Card with a Chart / Table switch (every chart has a table twin). */
  function chartCard(id, title, sub, extraHead) {
    return '<div class="card" id="' + id + '"><div class="card-h"><h3>' + h(title) + (sub ? ' <span class="sub">· ' + h(sub) + '</span>' : '') + '</h3>' + (extraHead || '') +
      '<div class="tgl" role="tablist"><button class="on" data-v="chart">Chart</button><button data-v="table">Table</button></div></div><div class="chart-area"></div></div>';
  }
  function mountChartCard(id, drawChart, tableHtml) {
    const card = document.getElementById(id); if (!card) return;
    const area = card.querySelector('.chart-area');
    const show = (v) => {
      card.querySelectorAll('.tgl button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
      if (v === 'table') { area.innerHTML = '<div class="tview tbl-wrap">' + tableHtml + '</div>'; }
      else { area.innerHTML = ''; drawChart(area); }
    };
    card.querySelectorAll('.tgl button').forEach((b) => (b.onclick = () => show(b.dataset.v)));
    show('chart');
  }
  function meter(label, val, of, warn) {
    const pct = of ? Math.min(100, val / of * 100) : 0;
    return '<div class="m"><div class="lab"><span>' + h(label) + '</span><b>' + val + ' / ' + of + '</b></div><div class="track' + (warn ? ' warn' : '') + '"><div style="width:' + pct.toFixed(1) + '%"></div></div></div>';
  }
  function trainerMeters(list) {
    return '<div class="meters">' + list.map((t) => '<div class="meter-row"><div class="nm"><b>' + h(t.name) + '</b><span>' + h(t.batches.join(' · ')) + '</span></div><div class="meter">' +
      meter('Classes held this month', t.held, t.scheduled) + meter('Screenshots uploaded', t.withProof, t.held, t.missingProof > 0) +
      (t.missingProof ? '<div class="small" style="color:var(--warn);font-weight:600">' + plural(t.missingProof, 'screenshot') + ' missing</div>' : '') + '</div></div>').join('') + '</div>';
  }
  function lum(hex) {
    const c = hex.replace('#', ''), v = [0, 2, 4].map((i) => { const x = parseInt(c.substr(i, 2), 16) / 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); });
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2];
  }
  const inkOn = (hex) => ((1.05) / (lum(hex) + .05) >= 3 ? '#fff' : '#151515');

  /* ---------------- overview ---------------- */
  function renderOverview(d) {
    setBadgesFromOverview(d);
    const c = d.counts, m = d.statusMix || {};
    const css = getComputedStyle(document.documentElement);
    const col = (v) => css.getPropertyValue(v).trim();
    const parts = [
      ['Active', m.active, col('--st-active')], ['Starting soon', m.upcoming, col('--st-upcoming')], ['Ending this week', m.expiring, col('--st-expiring')],
      ['Demos', m.demos, col('--st-demo')], ['Not activated', m.notActivated, col('--st-notact')], ['Expired', m.expired, col('--st-expired')]
    ].filter((p) => p[1] > 0);
    const total = parts.reduce((a, p) => a + p[1], 0) || 1;
    const mixHtml = parts.length ? '<div class="mix"><div class="mixbar" role="img" aria-label="' + h(parts.map((p) => p[0] + ' ' + p[1]).join(', ')) + '">' +
      parts.map((p, i) => '<div data-tip="' + h(p[0] + ': ' + p[1] + ' (' + Math.round(p[1] / total * 100) + '%)') + '" style="flex:' + p[1] + ';background:' + p[2] + ';color:' + inkOn(p[2]) + ';animation-delay:' + (i * 60) + 'ms">' +
        '<span class="mx-l" data-n="' + p[1] + '">' + p[1] + '</span></div>').join('') + '</div><div class="legend">' +
      parts.map((p) => '<span><i style="background:' + p[2] + '"></i>' + h(p[0]) + '<b class="lg-n" hidden> ' + p[1] + '</b></span>').join('') + '</div></div>' : '';
    const tile = (label, val, tab, ic, alert, title) => '<button class="tile' + (alert && val ? ' alert' : alert ? ' done' : '') + '"' + (tab ? ' data-go="' + tab + '"' : '') + (title ? ' title="' + h(title) + '"' : '') + '>' +
      '<div class="ic">' + icon(alert && !val ? 'check' : ic) + '</div><div class="v" data-count="' + val + '">0</div><div class="l">' + h(label) + '</div></button>';
    const tr = d.trend || [];
    const cur = tr[tr.length - 1] || { razorpay: 0, bank: 0 };
    const end = d.ending || [];
    const endTotal = end.reduce((a, x) => a + x.names.length, 0);
    view().innerHTML =
      '<div class="grid g-hero"><div class="card hero rise"><img class="lotus-bg" src="lotus-white.svg" alt=""><div class="hl">ACTIVE MEMBERS</div><div class="hv" data-count="' + c.active + '">0</div>' +
      '<div class="hs">' + plural(c.expiring, 'plan') + ' ending in 7 days · ' + c.upcoming + ' starting soon · ' + plural(c.demosWeek, 'demo') + ' this week</div>' + mixHtml + '</div>' +
      '<div class="tiles">' + tile('Waiting for your tick', c.notActivated, 'verify', 'verify', true) + tile('Ending in 7 days', c.expiring, 'renewals', 'clock') +
      tile('Leave requests', c.pendingLeaves, 'leaves', 'leaves', true) + tile('Payments with no form', c.receiptsNoForm, null, 'receipt', true, 'Razorpay payments that no booking form matched yet — see the Razorpay Receipts tab') +
      tile('Screenshots missing', c.missingProofs, 'classes', 'camera', true) + tile('Demos this week', c.demosWeek, 'members', 'sparkle') + '</div></div>' +
      '<div class="grid g2 mt"><div class="card" id="cColl"><div class="card-h"><h3>Collections <span class="sub">· ' + h(d.collections.month) + '</span></h3>' +
      '<div class="tgl"><button class="on" data-v="chart">Chart</button><button data-v="table">Table</button></div></div>' +
      '<div class="money-big" data-count="' + d.collections.total + '" data-fmt="money">₹0</div><div class="split"><div><i style="background:var(--c-razorpay)"></i>Razorpay<b>' + money(d.collections.razorpay) + '</b></div>' +
      '<div><i style="background:var(--c-bank)"></i>Bank / UPI<b>' + money(d.collections.bank) + '</b></div><div>New joins · renewals<b>' + (cur.joins || 0) + ' · ' + (cur.renewals || 0) + '</b></div></div>' +
      '<div class="chart-area"></div></div>' +
      chartCard('cEnd', 'Plans ending', 'next 14 days', '<span class="chip ' + (endTotal ? 'warn' : 'ok') + ' plain">' + plural(endTotal, 'plan') + '</span>') + '</div>' +
      '<div class="grid g2 mt">' + chartCard('cBatch', 'Active members by batch', '') +
      '<div class="card"><div class="card-h"><h3>Trainers <span class="sub">· this month</span></h3></div>' + trainerMeters(d.trainers) + '</div></div>';
    const v = view();
    v.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => go(b.dataset.go)));
    countUps(v);
    // mix bar: print a count only where it fits, otherwise put it in the legend
    v.querySelectorAll('.mixbar > div').forEach((blk, i) => {
      const lab = blk.querySelector('.mx-l'), lg = v.querySelectorAll('.legend .lg-n')[i];
      if (blk.clientWidth < lab.offsetWidth + 14) { lab.style.visibility = 'hidden'; if (lg) lg.hidden = false; }
      blk.onpointermove = (e) => showTip('<b>' + h(blk.dataset.tip) + '</b>', e.clientX, e.clientY);
      blk.onpointerleave = hideTip;
    });
    // collections
    const series = [{ k: 'razorpay', label: 'Razorpay', color: col('--c-razorpay') }, { k: 'bank', label: 'Bank / UPI', color: col('--c-bank') }];
    const collData = tr.map((x) => ({ label: x.label, values: { razorpay: x.razorpay, bank: x.bank }, joins: x.joins, renewals: x.renewals }));
    const maxIdx = collData.reduce((bi, x, i, a) => (x.values.razorpay + x.values.bank > a[bi].values.razorpay + a[bi].values.bank ? i : bi), 0);
    mountChartCard('cColl', (area) => columns(area, {
      data: collData, series: series, height: 220, aria: 'Collections by month', yfmt: (t) => '₹' + compact(t), barMax: 26,
      label: (x) => x.label + ': ' + money(x.values.razorpay + x.values.bank),
      xlab: (x) => x.label, xbold: (x, i) => i === collData.length - 1,
      cap: (x, i, t) => t > 0 && (i === collData.length - 1 || i === maxIdx), capText: (t) => '₹' + compact(t),
      tip: (x) => '<b>' + h(x.label) + '</b>' + tipRow('Razorpay', money(x.values.razorpay), series[0].color) + tipRow('Bank / UPI', money(x.values.bank), series[1].color) +
        tipRow('Total', money(x.values.razorpay + x.values.bank)) + '<div class="names">' + plural(x.joins, 'new join') + ' · ' + plural(x.renewals, 'renewal') + '</div>'
    }), '<table><thead><tr><th>Month</th><th class="num">Razorpay</th><th class="num">Bank / UPI</th><th class="num">Total</th><th class="num">Joins</th><th class="num">Renewals</th></tr></thead><tbody>' +
      collData.map((x) => '<tr><td>' + h(x.label) + '</td><td class="num">' + money(x.values.razorpay) + '</td><td class="num">' + money(x.values.bank) + '</td><td class="num"><b>' + money(x.values.razorpay + x.values.bank) + '</b></td><td class="num">' + x.joins + '</td><td class="num">' + x.renewals + '</td></tr>').join('') + '</tbody></table>');
    // ending soon
    const endData = end.map((x) => ({ date: x.date, names: x.names, values: { n: x.names.length } }));
    mountChartCard('cEnd', (area) => {
      if (!endTotal) { area.innerHTML = '<div class="empty"><span class="big">🌿</span>No plans end in the next two weeks.</div>'; return; }
      const people = [];
      endData.forEach((x, i) => x.names.forEach((nm) => people.push({ nm: nm, date: x.date, i: i })));
      area.innerHTML = '<div class="ce"></div><div class="items" style="margin-top:10px">' + people.slice(0, 5).map((p) => '<div class="item compact" style="padding:8px 12px">' + avatar(p.nm) +
        '<div class="grow"><b>' + h(p.nm) + '</b><div class="meta">' + (p.i === 0 ? 'ends today' : 'ends ' + fd(p.date, true)) + '</div></div><span class="chip ' + (p.i <= 2 ? 'warn' : 'plain') + ' plain">' + (p.i === 0 ? 'today' : plural(p.i, 'day')) + '</span></div>').join('') +
        (people.length > 5 ? '<button class="btn quiet sm" data-go2="renewals">+ ' + (people.length - 5) + ' more ' + icon('arrow') + '</button>' : '') + '</div>';
      const more = area.querySelector('[data-go2]'); if (more) more.onclick = () => go('renewals');
      columns(area.querySelector('.ce'), {
        data: endData, series: [{ k: 'n', label: 'Plans ending', color: col('--c-one') }], height: 150, yAxis: false, minMax: 2, barMax: 18, aria: 'Plans ending per day',
        label: (x) => fd(x.date, true) + ': ' + x.names.length, xlab: (x) => DAY[pd(x.date).getDay()][0], xsub: (x) => String(pd(x.date).getDate()),
        xbold: (x, i) => i === 0, cap: (x, i, t) => t > 0, onClick: () => go('renewals'),
        tip: (x, i) => '<b>' + (i === 0 ? 'Today · ' : '') + fd(x.date, true) + '</b>' + (x.names.length ? '<div class="names">' + x.names.map(h).join('<br>') + '</div>' : '<div class="names">Nobody</div>')
      });
    }, '<table><thead><tr><th>Date</th><th>Plans ending</th></tr></thead><tbody>' + endData.filter((x) => x.names.length).map((x) => '<tr><td>' + fd(x.date, true) + '</td><td>' + x.names.map(h).join(', ') + '</td></tr>').join('') +
      (endTotal ? '' : '<tr><td colspan="2" class="muted">None</td></tr>') + '</tbody></table>');
    // batches
    const bl = d.byBatch.map((b) => ({ label: b.name, sub: b.trainer, value: b.active, tip: '<b>' + h(b.name) + '</b>' + tipRow('Active members', b.active) + tipRow('Flexible (any batch)', b.flexible) + '<div class="names">Trainer: ' + h(b.trainer) + '</div>' }));
    mountChartCard('cBatch', (area) => { area.innerHTML = hbars(bl); bindHbars(area, bl); },
      '<table><thead><tr><th>Batch</th><th>Trainer</th><th class="num">Active</th><th class="num">Flexible</th></tr></thead><tbody>' + d.byBatch.map((b) => '<tr><td><b>' + h(b.name) + '</b></td><td>' + h(b.trainer) + '</td><td class="num">' + b.active + '</td><td class="num">' + b.flexible + '</td></tr>').join('') + '</tbody></table>');
  }

  /* ---------------- verify ---------------- */
  function payState(r) {
    if (r.status === 'Declined') return '<span class="chip bad has-ic">' + icon('ban') + 'Declined</span>';
    if (/^Balance/.test(r.declined || '')) return '<span class="chip info has-ic">' + icon('rupee') + 'Balance paid</span>';
    if (r.status === 'Provisional') return '<span class="chip warn has-ic">' + icon('mail') + 'Welcome sent · first class ' + fd(r.start, true) + '</span>';
    if (/Waiting for Razorpay/.test(r.welcome || '')) return '<span class="chip plain has-ic">' + icon('clock') + 'No welcome yet · waiting for the receipt</span>';
    return '';
  }
  function renderVerify(list) {
    const open = list.filter((r) => r.status !== 'Declined');
    setBadge('verify', open.length);
    const m = S.meta;
    const sum = open.reduce((a, r) => a + (Number(r.fee) || 0), 0);
    view().innerHTML = '<p class="lead">Check each payment against the plan (is the amount right for 1 / 3 / 6 months?). <b>Approve</b> confirms the plan; <b>Decline</b> emails the client the balance and stops their class links. New members already got their welcome and first class link.</p>' +
      (list.length ? '<div class="row" style="margin-bottom:14px"><span class="chip warn plain">' + plural(open.length, 'payment') + ' to check</span><span class="chip plain">' + money(sum) + ' in total</span>' +
        (list.length > open.length ? '<span class="chip bad plain">' + (list.length - open.length) + ' declined · waiting for balance</span>' : '') + '</div><div class="vcards">' +
        list.map((r, i) => {
          const rec = r.mode === 'Razorpay' ? (r.receipt ? '<span class="chip ok">' + h(r.receipt) + '</span>' : '<span class="chip warn">Receipt not found yet</span>') : '<span class="chip plain">Bank / UPI</span>';
          const st = payState(r);
          return '<div class="vcard rise' + (r.status === 'Declined' ? ' is-declined' : '') + '" id="v' + i + '" style="animation-delay:' + Math.min(i, 6) * 50 + 'ms"><div class="top"><div class="person">' + avatar(r.name) + '<div class="t"><b>' + h(r.name) + '</b><span>' + h(r.ref) + ' · ' + h(r.type || 'Added by hand') + '</span></div></div>' +
            '<div class="pay"><div class="amt">' + money(r.fee) + '</div><div class="small muted">' + h([r.mode, r.payDate ? 'paid ' + fd(r.payDate) : '', r.payId].filter(Boolean).join(' · ')) + '</div><div style="margin-top:6px">' + rec + '</div></div></div>' +
            (st ? '<div class="vstate">' + st + '</div>' : '') +
            '<div class="small muted" style="margin-top:8px">' + h([r.phone, r.email, r.city].filter(Boolean).join(' · ')) + '</div>' +
            (r.declined ? '<div class="warn-note">' + h(r.declined) + '</div>' : '') +
            (r.notes ? '<div class="warn-note">' + h(r.notes) + '</div>' : '') +
            '<div class="fields"><div><label class="lb">Plan</label><select data-k="plan">' + opts(m.plans, r.plan) + '</select></div>' +
            '<div><label class="lb" data-sl>' + (r.plan === 'Demo' ? 'Demo date' : 'Start date') + '</label><input type="date" data-k="start" value="' + h(r.start) + '"></div>' +
            '<div><label class="lb">Batch</label><select data-k="batch">' + opts(m.batches.map((b) => b.name), r.batch) + '</select></div>' +
            '<div style="padding-bottom:9px"><label class="switch"><input type="checkbox" data-k="flex"' + (r.flex ? ' checked' : '') + '><i></i>Flexible — any batch</label></div></div>' +
            '<div class="foot"><span class="small muted grow">' + (r.service ? h(r.service) + ' · ' : '') + h(r.plan || '') + ' · paid ' + money(r.fee) + '</span>' +
            (r.status === 'Declined' ? '' : '<button class="btn ghost" data-dec="' + i + '">' + icon('ban') + 'Decline</button>') +
            '<button class="btn sage" data-i="' + i + '">' + icon('check') + 'Approve</button></div></div>';
        }).join('') + '</div>'
        : '<div class="card empty"><span class="big">✨</span><b>All clear.</b><p class="muted" style="margin:4px 0 0">Every payment is checked.</p></div>');
    view().querySelectorAll('select[data-k="plan"]').forEach((sel) => (sel.onchange = () => { sel.closest('.fields').querySelector('[data-sl]').textContent = sel.value === 'Demo' ? 'Demo date' : 'Start date'; }));
    const left = () => list.filter((x, j) => x.status !== 'Declined' && !document.getElementById('v' + j).classList.contains('ok') && !document.getElementById('v' + j).classList.contains('is-declined')).length;
    view().querySelectorAll('button[data-i]').forEach((btn) => (btn.onclick = () => {
      const i = +btn.dataset.i, r = list[i], box = document.getElementById('v' + i);
      const val = (k) => box.querySelector('[data-k="' + k + '"]');
      busy(btn, async () => {
        try {
          const res = await call('apiVerify', { row: r.row, ref: r.ref, name: r.name, plan: val('plan').value, start: val('start').value, batch: val('batch').value, flex: val('flex').checked });
          box.classList.remove('is-declined'); box.classList.add('ok');
          box.innerHTML = '<div class="okline"><svg class="check-anim" viewBox="0 0 44 44"><circle cx="22" cy="22" r="22"/><path d="M13 22.5l6 6 12-13"/></svg><div><b>' + h(res.name) + ' is approved</b>' +
            '<div class="small muted">' + h(res.plan) + ' · ' + fd(res.start) + ' → ' + fd(res.end) + ' · ' + h(res.batch) + ' · confirmation email sent</div></div>' +
            (res.fee > 0 ? '<div class="acts" style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap">' + invoiceButtons(res.row, res.ref, res.email) + '</div>' : '') + '</div>';
          bindInvoiceButtons(box);
          delete S.cache.overview; delete S.cache.members; delete S.cache.renewals; CHAT.loadedAt = 0;
          setBadge('verify', left());
          toast(res.name + ' approved');
        } catch (e) { toast(e.message, true); }
      });
    }));
    view().querySelectorAll('button[data-dec]').forEach((btn) => (btn.onclick = () => declineModal(list[+btn.dataset.dec], document.getElementById('v' + btn.dataset.dec), left)));
  }

  function declineModal(r, box, left) {
    openLayer('<div class="scrim" data-x></div><div class="modal" role="dialog" aria-modal="true" aria-label="Decline payment"><button class="icon-btn close" data-x aria-label="Close">' + icon('x') + '</button>' +
      '<h3>Decline ' + h(first(r.name)) + '\'s payment?</h3><p>' + h(r.name) + ' paid <b>' + money(r.fee) + '</b> for <b>' + h(r.plan) + '</b>. They\'ll get an email asking for the balance with your Razorpay link, and no more class links until it\'s paid.</p>' +
      '<div class="field"><label class="lb">Amount still due (₹)</label><input type="number" id="decDue" min="1" step="1" inputmode="numeric" placeholder="e.g. 500" autofocus></div>' +
      '<div class="field" style="margin-top:12px"><label class="lb">Note for the client (optional)</label><input type="text" id="decNote" maxlength="300" placeholder="e.g. The 3-month plan is ₹3,999"></div>' +
      '<div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn red" id="decGo">' + icon('send') + 'Decline &amp; email client</button></div></div>');
    const go = document.getElementById('decGo');
    go.onclick = () => {
      const due = document.getElementById('decDue').value, note = document.getElementById('decNote').value.trim();
      if (!(+due > 0)) return toast('Enter the amount still due', true);
      busy(go, async () => {
        try {
          const res = await call('apiDecline', { row: r.row, ref: r.ref, name: r.name, due: due, note: note });
          closeLayer();
          r.status = 'Declined'; r.declined = res.declined;
          box.classList.add('is-declined');
          box.innerHTML = '<div class="okline"><span class="dec-ic">' + icon('ban') + '</span><div><b>' + h(r.name) + ' · declined</b>' +
            '<div class="small muted">' + money(due) + ' due · ' + (res.mailed ? 'client emailed for the balance' : 'no email address, so please message them') + '. They show here again when the balance arrives on Razorpay.</div></div></div>';
          delete S.cache.overview; delete S.cache.renewals;
          setBadge('verify', left());
          toast(r.name + ' declined · ' + money(due) + ' due');
        } catch (e) { toast(e.message, true); }
      });
    };
  }

  /* ---------------- members ---------------- */
  const MEM = { q: '', f: 'All' };
  function memStatusGroup(r) {
    if (r.plan === 'Demo') return 'Demo';
    if (r.status === 'Active' || r.status === 'Active (renewed)') return 'Active';
    return r.status;
  }
  function renderMembers(list) {
    const groups = ['All', 'Active', 'Expiring soon', 'Upcoming', 'Expired', 'Demo'];
    const cnt = (g) => (g === 'All' ? list.length : list.filter((r) => memStatusGroup(r) === g).length);
    view().innerHTML = '<div class="toolbar"><div class="search">' + icon('search') + '<input type="search" id="mq" placeholder="Search name, phone, Ref ID…" value="' + h(MEM.q) + '" aria-label="Search members"></div>' +
      '<div class="segs" role="tablist">' + groups.map((g) => '<button data-f="' + g + '" class="' + (MEM.f === g ? 'on' : '') + '">' + h(g) + ' <em>' + cnt(g) + '</em></button>').join('') + '</div></div>' +
      '<div class="card" style="padding:6px 14px"><div class="tbl-wrap"><table><thead><tr><th>Member</th><th class="hide-sm">Batch</th><th class="hide-sm">Plan</th><th class="hide-sm">Ends</th><th>Status</th><th class="hide-sm">Flexible</th></tr></thead><tbody id="mrows"></tbody></table></div><div id="mempty"></div></div>';
    const draw = () => {
      const q = MEM.q.toLowerCase().trim();
      const rows = list.filter((r) => (!q || (r.name + ' ' + r.ref + ' ' + r.phone + ' ' + r.email).toLowerCase().indexOf(q) >= 0) && (MEM.f === 'All' || memStatusGroup(r) === MEM.f));
      const batches = S.meta.batches.map((b) => b.name);
      document.getElementById('mrows').innerHTML = rows.map((r) => '<tr class="click" data-row="' + r.row + '"><td><div class="person">' + avatar(r.name) + '<div class="t"><b>' + h(r.name) + '</b><span>' + h(r.ref) + '<span class="hide-sm"> · ' + h(r.phone) + '</span><span class="show-sm"> · ' + h(r.batch.replace(' Batch', '')) + ' · ends ' + fd(r.end) + '</span></span></div></div></td>' +
        '<td class="hide-sm"><select class="sm" data-batch="' + r.row + '" aria-label="Batch for ' + h(r.name) + '">' + opts(batches, r.batch) + '</select></td>' +
        '<td class="hide-sm">' + h(r.plan) + '</td><td class="hide-sm">' + fd(r.end) + (r.daysLeft != null && r.daysLeft >= 0 && r.plan !== 'Demo' ? '<div class="sub">' + plural(r.daysLeft, 'day') + ' left</div>' : '') + '</td><td>' + chip(r.status) + '</td>' +
        '<td class="hide-sm"><label class="switch"><input type="checkbox" data-flex="' + r.row + '"' + (r.flex ? ' checked' : '') + (r.plan === 'Demo' ? ' disabled' : '') + ' aria-label="Flexible"><i></i></label></td></tr>').join('');
      document.getElementById('mempty').innerHTML = rows.length ? '' : '<div class="empty">No members match.</div>';
      bindRows();
    };
    const bindRows = () => {
      const tb = document.getElementById('mrows');
      tb.querySelectorAll('tr[data-row]').forEach((tr) => (tr.onclick = (e) => { if (e.target.closest('select,label,input')) return; memberDrawer(list.find((x) => x.row === +tr.dataset.row), list); }));
      tb.querySelectorAll('select[data-batch]').forEach((sel) => (sel.onchange = () => changeBatch(list.find((x) => x.row === +sel.dataset.batch), sel)));
      tb.querySelectorAll('input[data-flex]').forEach((cb) => (cb.onchange = () => setFlex(list.find((x) => x.row === +cb.dataset.flex), cb)));
    };
    const mq = document.getElementById('mq');
    mq.oninput = () => { MEM.q = mq.value; draw(); };
    view().querySelectorAll('.segs button').forEach((b) => (b.onclick = () => { MEM.f = b.dataset.f; view().querySelectorAll('.segs button').forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
    draw();
  }
  async function changeBatch(r, sel) {
    const to = sel.value;
    const ok = await ask({ title: 'Move ' + r.name + '?', html: 'From <b>' + h(r.batch) + '</b> to <b>' + h(to) + '</b>. They get an email with the new Zoom link right away.', ok: 'Move & email' });
    if (!ok) { sel.value = r.batch; return; }
    sel.disabled = true;
    try { await call('apiChangeBatch', r.row, r.ref, to); r.batch = to; toast('Moved — ' + first(r.name) + ' has been emailed'); delete S.cache.overview; }
    catch (e) { sel.value = r.batch; toast(e.message, true); } finally { sel.disabled = false; }
  }
  async function setFlex(r, cb) {
    cb.disabled = true;
    try { await call('apiSetFlex', r.row, r.ref, cb.checked); r.flex = cb.checked; toast(first(r.name) + (cb.checked ? ' can now join any batch' : ' is back to one batch')); }
    catch (e) { cb.checked = !cb.checked; toast(e.message, true); } finally { cb.disabled = false; }
  }
  function memberDrawer(r, list) {
    if (!r) return;
    let pct = 0;
    if (r.start && r.end) { const tot = diffDays(r.end, r.start) + 1, done = diffDays(todayIso(), r.start) + 1; pct = Math.max(0, Math.min(100, done / tot * 100)); }
    const wa = String(r.phone || '').replace(/\D/g, '');
    openLayer('<div class="scrim" data-x></div><aside class="drawer" role="dialog" aria-modal="true" aria-label="' + h(r.name) + '"><button class="icon-btn close" data-x aria-label="Close">' + icon('x') + '</button>' +
      '<div class="dhead">' + avatar(r.name) + '<div><h3>' + h(r.name) + '</h3><div class="row" style="gap:8px;margin-top:4px"><span class="small muted">' + h(r.ref) + '</span>' + chip(r.status) + '</div></div></div>' +
      '<div class="card"><div class="card-h"><h3>' + h(r.plan) + ' plan</h3><span class="sub">' + (r.daysLeft != null && r.daysLeft >= 0 ? plural(r.daysLeft, 'day') + ' left' : r.daysLeft != null ? 'ended' : '') + '</span></div>' +
      '<div class="plan-track"><div class="track"><div style="width:' + pct.toFixed(1) + '%"></div></div><div class="ends"><span>' + fd(r.start) + '</span><span>' + fd(r.end) + '</span></div></div></div>' +
      '<div class="card"><dl class="dl" style="margin:0"><dt>Service</dt><dd>' + h(r.service || '—') + '</dd><dt>Fee</dt><dd>' + money(r.fee) + ' · ' + h(r.mode || '—') + (r.payDate ? '<div class="small muted">paid ' + fd(r.payDate) + '</div>' : '') + '</dd>' +
      '<dt>Phone</dt><dd>' + (r.phone ? '<a href="tel:' + h(r.phone.replace(/[^\d+]/g, '')) + '">' + h(r.phone) + '</a>' : '—') + '</dd><dt>Email</dt><dd>' + (r.email ? '<a href="mailto:' + h(r.email) + '">' + h(r.email) + '</a>' : '—') + '</dd>' +
      '<dt>City</dt><dd>' + h(r.city || '—') + '</dd>' + (r.payId ? '<dt>Payment ID</dt><dd class="small">' + h(r.payId) + '</dd>' : '') + (r.notes ? '<dt>Notes</dt><dd>' + h(r.notes) + '</dd>' : '') + '</dl></div>' +
      '<div class="card"><label class="lb">Batch</label><select id="dBatch">' + opts(S.meta.batches.map((b) => b.name), r.batch) + '</select>' +
      '<div style="margin-top:14px"><label class="switch"><input type="checkbox" id="dFlex"' + (r.flex ? ' checked' : '') + (r.plan === 'Demo' ? ' disabled' : '') + '><i></i>Flexible — can join any batch</label></div></div>' +
      '<div class="card"><div class="card-h"><h3>Invoices</h3><span class="sub">PDF · share · email</span></div><div id="dInv"></div></div>' +
      (wa ? '<a class="btn wa block" style="margin-top:14px" target="_blank" rel="noopener" href="https://wa.me/' + wa + '">' + icon('wa') + 'Chat on WhatsApp</a>' : '') + '</aside>',
    () => { if (S.tab === 'members' && S.cache.members) renderMembers(S.cache.members); });
    document.getElementById('dBatch').onchange = (e) => changeBatch(r, e.target);
    document.getElementById('dFlex').onchange = (e) => setFlex(r, e.target);
    if (r.ref) loadInvoices(document.getElementById('dInv'), r.ref); else document.getElementById('dInv').innerHTML = '<div class="small muted">No member ID.</div>';
  }

  /* ---------------- invoices (PDF) ---------------- */
  const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; } };
  function savePdf(file) {
    const url = URL.createObjectURL(file); const a = document.createElement('a');
    a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  function invoiceAction(row, ref, action, btn) {
    return busy(btn, async () => {
      try {
        const r = await call('apiInvoice', { row: row, ref: ref, action: action === 'email' ? 'email' : 'pdf' });
        if (action === 'email') { toast('Invoice ' + r.invoiceNo + ' emailed to ' + r.sentTo + (r.test ? ' (test mode)' : '')); return r; }
        const bytes = Uint8Array.from(atob(r.pdf), (c) => c.charCodeAt(0));
        const file = new File([bytes], r.filename, { type: 'application/pdf' });
        if (action === 'share' && canShareFiles()) {
          try { await navigator.share({ files: [file], title: r.filename }); return r; }
          catch (e) { if (e && e.name === 'AbortError') return r; }
        }
        savePdf(file); toast('Invoice ' + r.invoiceNo + ' downloaded');
        return r;
      } catch (e) { toast(e.message, true); }
    });
  }
  function invoiceButtons(row, ref, email) {
    return '<button class="btn ghost sm" data-inv="pdf" data-row="' + row + '" data-iref="' + h(ref) + '" title="Download PDF">' + icon('download') + '<span>PDF</span></button>' +
      (canShareFiles() ? '<button class="btn ghost sm" data-inv="share" data-row="' + row + '" data-iref="' + h(ref) + '" title="Share (WhatsApp…)">' + icon('send') + '<span>Share</span></button>' : '') +
      '<button class="btn ghost sm" data-inv="email" data-row="' + row + '" data-iref="' + h(ref) + '"' + (email ? '' : ' disabled title="No email address"') + ' title="Email to member">' + icon('mail') + '<span>Email</span></button>';
  }
  function bindInvoiceButtons(root) {
    root.querySelectorAll('[data-inv]').forEach((b) => (b.onclick = async (e) => {
      e.stopPropagation();
      if (b.dataset.inv === 'email' && !(await ask({ title: 'Email this invoice?', text: 'The PDF goes to the member\'s email address.', ok: 'Send email' }))) return;
      const r = await invoiceAction(+b.dataset.row, b.dataset.iref, b.dataset.inv, b);
      const no = b.closest('[data-invrow]'); if (r && no) { const t = no.querySelector('.inv-no'); if (t) t.textContent = r.invoiceNo; }
    }));
  }
  async function loadInvoices(box, ref) {
    box.innerHTML = '<div class="small muted"><span class="spin" style="width:14px;height:14px"></span> Loading payments…</div>';
    try {
      const list = await call('apiInvoices', ref);
      box.innerHTML = list.length ? '<div class="items">' + list.map((p) => '<div class="item inv-it" data-invrow><div class="grow"><b>' + h(p.plan === 'Demo' ? 'Demo class' : p.plan + ' plan') + ' · ' + money(p.fee) + '</b>' +
        '<div class="meta">Paid ' + fd(p.payDate) + ' · ' + h(p.mode || '') + ' · <span class="inv-no">' + h(p.invoiceNo || 'no invoice yet') + '</span>' + (p.emailed ? ' · emailed ' + fd(p.emailed) : '') + '</div></div>' +
        '<div class="acts">' + invoiceButtons(p.row, p.ref, p.email) + '</div></div>').join('') + '</div>'
        : '<div class="small muted">No verified payments yet.</div>';
      bindInvoiceButtons(box);
    } catch (e) { box.innerHTML = '<div class="small" style="color:var(--bad)">' + h(e.message) + '</div>'; }
  }

  /* ---------------- renewals ---------------- */
  function daysBadge(d) {
    if (d === null || d === undefined || d === '') return '';
    if (d > 0) return '<div class="days"><b>' + d + '</b><span>' + (d === 1 ? 'day' : 'days') + '</span></div>';
    if (d === 0) return '<div class="days today"><b>0</b><span>today</span></div>';
    return '<div class="days past"><b>' + (-d) + '</b><span>days ago</span></div>';
  }
  function renderRenewals(d) {
    const c = d.counts;
    let doneN = c.messagedToday || 0;
    const total = d.message.length + doneN;
    const R = 32, CIRC = 2 * Math.PI * R;
    const setRing = () => {
      const fg = document.getElementById('rfg'); if (!fg) return;
      fg.style.strokeDashoffset = (CIRC * (1 - (total ? doneN / total : 1))).toFixed(1);
      document.getElementById('rtx').textContent = total ? doneN + '/' + total : '✓';
    };
    const line = (r) => '<div class="grow"><b>' + h(r.name) + '</b> <span class="small muted">' + h(r.ref) + '</span>' + (r.declined ? ' <span class="chip bad">Payment declined</span>' : '') + '<div class="meta">' +
      [h(r.phone), h(r.batch), h(r.plan), r.end ? 'ends ' + fd(r.end) : '', r.waLast ? 'WhatsApp sent ' + fd(r.waLast) : ''].filter(Boolean).join(' · ') + '</div></div>';
    const waBtn = (url, label) => (url ? '<a class="btn wa sm" href="' + h(url) + '" target="_blank" rel="noopener" data-wa-open>' + icon('wa') + (label || 'WhatsApp') + '</a>' : '<span class="chip plain">no phone</span>');
    const sec = (title, list, acts, note, badge) => '<h2 class="sec">' + h(title) + '<span class="count' + (list.length ? '' : ' zero') + '">' + list.length + '</span></h2>' + (note ? '<p class="small muted" style="margin:-6px 0 12px">' + note + '</p>' : '') +
      (list.length ? '<div class="items">' + list.map((r) => '<div class="item">' + (badge === false ? avatar(r.name) : daysBadge(r.daysLeft)) + line(r) + '<div class="acts">' + acts(r) + '</div></div>').join('') + '</div>' : '<div class="small muted" style="padding:4px 2px 6px">Nobody here today. 🌿</div>');
    const k = (label, val, ic, alert) => '<div class="tile' + (alert && val ? ' alert' : '') + '" style="cursor:default"><div class="ic">' + icon(ic) + '</div><div class="v" data-count="' + val + '">0</div><div class="l">' + h(label) + '</div></div>';
    view().innerHTML =
      '<div class="grid g-hero"><div class="card progress-card"><svg class="ring" viewBox="0 0 76 76"><circle class="bg" cx="38" cy="38" r="' + R + '"/><circle class="fg" id="rfg" cx="38" cy="38" r="' + R + '" stroke-dasharray="' + CIRC.toFixed(1) + '" stroke-dashoffset="' + CIRC.toFixed(1) + '"/>' +
      '<text x="38" y="38" id="rtx">' + (total ? doneN + '/' + total : '✓') + '</text></svg><div><b style="font-size:17px">' + (d.message.length ? 'WhatsApp ' + plural(d.message.length, 'member') + ' today' : total ? 'All WhatsApp reminders done for today' : 'No WhatsApp reminders due today') + '</b>' +
      '<div class="small muted" style="margin-top:4px">Same days as the reminder emails — 7, 5 and 2 days before, on the day, and after the plan ends. The button opens the message already written.</div></div></div>' +
      '<div class="ren-k">' + k('Ending in 7 days', c.expiring, 'clock') + k('Ending today', c.expiringToday, 'alert', true) + k('Expired · last 30 days', c.expired, 'ban') + k('Renewed today', c.renewedToday, 'check') + '</div></div>' +
      sec('WhatsApp these members today', d.message, (r) => waBtn(r.wa) + '<button class="btn ghost sm" data-wa="' + h(r.ref) + '">' + icon('check') + 'Mark sent</button>') +
      sec('Remove from the WhatsApp community', d.removeCommunity, (r) => '<button class="btn ghost sm" data-comm="Removed" data-ref="' + h(r.ref) + '">' + icon('userminus') + 'Mark removed</button>', 'Their plan has ended and they haven\'t renewed, or their payment was declined.') +
      sec('Add to the WhatsApp community', d.addCommunity, (r) => waBtn(r.wa ? r.wa.split('?')[0] : '', 'Chat') + '<button class="btn ghost sm" data-comm="Added" data-ref="' + h(r.ref) + '">' + icon('userplus') + 'Mark added</button>', 'Active or starting soon, but not marked as added yet.') +
      sec('Ending in the next 7 days', d.expiring, (r) => waBtn(r.wa)) +
      sec('Expired in the last 30 days', d.expired, (r) => waBtn(r.wa)) +
      sec('Renewal forms waiting for a tick', d.awaitingTick, (r) => '<span class="chip warn plain">' + money(r.fee) + ' · ' + h(r.mode) + '</span>' + (S.user.role === 'Admin' ? '<button class="btn sm" data-go="verify">Verify ' + icon('arrow') + '</button>' : ''),
        S.user.role === 'Admin' ? '' : 'An admin will verify these.', false) +
      sec('Renewed today', d.renewedToday, (r) => '<span class="chip ok">' + money(r.fee) + '</span>', '', false);
    const v = view();
    countUps(v);
    requestAnimationFrame(setRing);
    v.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => go(b.dataset.go)));
    v.querySelectorAll('[data-wa-open]').forEach((a) => a.addEventListener('click', () => {
      const mark = a.parentElement.querySelector('[data-wa]'); if (mark) { mark.classList.remove('ghost'); mark.classList.add('sage'); }
    }));
    v.querySelectorAll('[data-wa]').forEach((b) => (b.onclick = () => busy(b, async () => {
      try {
        await call('apiMarkWhatsApp', b.dataset.wa);
        b.closest('.item').classList.add('done'); b.outerHTML = '<span class="chip ok">Sent</span>';
        doneN++; setRing(); delete S.cache.renewals;
        if (doneN === total) toast('All of today\'s WhatsApp reminders are done 🎉');
      } catch (e) { toast(e.message, true); }
    })));
    v.querySelectorAll('[data-comm]').forEach((b) => (b.onclick = () => busy(b, async () => {
      try { await call('apiSetCommunity', b.dataset.ref, b.dataset.comm); b.closest('.item').classList.add('done'); b.outerHTML = '<span class="chip ' + (b.dataset.comm === 'Added' ? 'ok' : 'bad') + '">' + h(b.dataset.comm) + '</span>'; delete S.cache.renewals; }
      catch (e) { toast(e.message, true); }
    })));
  }

  /* ---------------- classes (admin) ---------------- */
  function classWindow() {
    const t = pd(todayIso()); const out = [];
    const mon = addDays(t, -((t.getDay() + 6) % 7));
    for (let d = addDays(mon, -14); d <= addDays(mon, 11); d = addDays(d, 1)) if (d.getDay() !== 0 && d.getDay() !== 6) out.push(iso(d));
    return out;
  }
  function cellState(c, date) {
    const t = todayIso();
    if (c && c.status === 'Cancelled') return { cls: 'cancel', ic: 'x', label: 'Cancelled' };
    if (c && c.proof) return { cls: 'held', ic: 'check', label: 'Held · screenshot uploaded' };
    if (date === t) return { cls: 'today', ic: 'dot', label: 'Today' };
    if (date > t) return { cls: 'future', ic: '', label: 'Scheduled' };
    if (c && c.status === 'Held') return { cls: 'noproof', ic: 'excl', label: 'Held · screenshot missing' };
    return { cls: 'unlogged', ic: 'minus', label: 'Not logged' };
  }
  function renderClasses(d) {
    const map = {}; d.classes.forEach((c) => { map[c.date + '|' + c.batch] = c; });
    const dates = classWindow(), t = todayIso();
    const head = dates.map((x, i) => (i > 0 && pd(x).getDay() === 1 ? '<th class="gap"></th>' : '') + '<th class="d' + (x === t ? ' today' : '') + '">' + DAY[pd(x).getDay()].slice(0, 2) + '<b>' + pd(x).getDate() + '</b></th>').join('');
    const body = S.meta.batches.map((b, bi) => '<tr><th class="bt">' + h(b.name) + '<span>' + h(b.trainer) + '</span></th>' + dates.map((x, i) => {
      const c = map[x + '|' + b.name], st = cellState(c, x);
      return (i > 0 && pd(x).getDay() === 1 ? '<td class="gap"></td>' : '') + '<td><button class="cell ' + st.cls + '" style="animation-delay:' + (i * 12 + bi * 30) + 'ms" data-d="' + x + '" data-b="' + h(b.name) + '" aria-label="' + h(b.name + ', ' + fd(x, true) + ': ' + st.label) + '">' + (st.ic ? icon(st.ic) : '') + '</button></td>';
    }).join('') + '</tr>').join('');
    const cancels = d.classes.filter((c) => c.status === 'Cancelled').slice(0, 8);
    view().innerHTML =
      '<div class="row" style="margin:-6px 0 16px"><p class="muted grow" style="margin:0">The last two weeks, this week and next week. Tap a square for details.</p><button class="btn red" id="cxOpen">' + icon('ban') + 'Cancel a class</button></div>' +
      '<div class="card"><div class="card-h"><h3>Class register</h3></div><div class="cgrid"><table><thead><tr><th></th>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="clegend"><span><i class="cell held">' + icon('check') + '</i>Held · screenshot</span><span><i class="cell noproof">' + icon('excl') + '</i>Screenshot missing</span><span><i class="cell cancel">' + icon('x') + '</i>Cancelled</span>' +
      '<span><i class="cell today">' + icon('dot') + '</i>Today</span><span><i class="cell future"></i>Scheduled</span><span><i class="cell unlogged">' + icon('minus') + '</i>Not logged</span></div></div>' +
      '<div class="grid g2 mt"><div class="card"><div class="card-h"><h3>Trainers <span class="sub">· this month</span></h3></div>' + trainerMeters(d.trainers) + '</div>' +
      '<div class="card"><div class="card-h"><h3>Recent cancellations</h3></div>' + (cancels.length ? '<div class="items">' + cancels.map((c) => '<div class="item compact" style="padding:10px 12px"><div class="grow"><b>' + fd(c.date, true) + '</b> · ' + h(c.batch) +
        '<div class="meta">' + h(c.reason || '') + (c.informed !== '' ? ' · ' + plural(Number(c.informed) || 0, 'student') + ' emailed' : '') + '</div></div>' + chip('Cancelled') + '</div>').join('') + '</div>' : '<div class="empty">No cancellations. 🌿</div>') + '</div></div>';
    view().querySelectorAll('button.cell').forEach((b) => (b.onclick = () => classDetail(map[b.dataset.d + '|' + b.dataset.b], b.dataset.d, b.dataset.b)));
    const cg = view().querySelector('.cgrid'), th = cg.querySelector('th.d.today');
    if (th && cg.scrollWidth > cg.clientWidth) cg.scrollLeft = Math.max(0, th.offsetLeft - cg.clientWidth + 150);
    document.getElementById('cxOpen').onclick = () => cancelModal();
  }
  function classDetail(c, date, batch) {
    const st = cellState(c, date); const b = S.meta.batches.find((x) => x.name === batch) || {};
    const canCancel = date >= todayIso() && st.cls !== 'cancel';
    openLayer('<div class="scrim" data-x></div><div class="modal" role="dialog" aria-modal="true"><button class="icon-btn close" data-x aria-label="Close">' + icon('x') + '</button>' +
      '<h3>' + h(batch) + '</h3><p>' + fd(date, true) + ' · ' + h(b.trainer || '') + '</p><div class="row" style="margin-bottom:14px"><span class="cell ' + st.cls + '" style="width:26px;height:26px;cursor:default;animation:none">' + (st.ic ? icon(st.ic) : '') + '</span><b>' + h(st.label) + '</b></div>' +
      (c ? '<dl class="dl">' + (c.reason ? '<dt>Reason</dt><dd>' + h(c.reason) + '</dd>' : '') + (c.informed !== '' && c.status === 'Cancelled' ? '<dt>Students told</dt><dd>' + h(c.informed) + '</dd>' : '') +
        (c.source ? '<dt>Logged by</dt><dd>' + h(c.source) + '</dd>' : '') + (c.proofBy ? '<dt>Screenshot by</dt><dd>' + h(c.proofBy) + '</dd>' : '') + '</dl>' : '') +
      '<div class="acts">' + (c && c.proof ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + h(c.proof) + '">' + icon('image') + 'Open screenshot</a>' : '') +
      (canCancel ? '<button class="btn red" id="cdx">' + icon('ban') + 'Cancel this class</button>' : '<button class="btn ghost" data-x>Close</button>') + '</div></div>');
    const x = document.getElementById('cdx'); if (x) x.onclick = () => cancelModal(date, batch);
  }
  function cancelModal(date, batch) {
    openLayer('<div class="scrim" data-x></div><div class="modal" role="dialog" aria-modal="true" aria-label="Cancel a class"><button class="icon-btn close" data-x aria-label="Close">' + icon('x') + '</button>' +
      '<h3>Cancel a class</h3><p>Students of that batch get an email right away. Missed classes are made up at the end of each plan month (minimum ' + h(S.meta.minClasses) + ').</p>' +
      '<div class="grid g2" style="gap:12px"><div><label class="lb">Date</label><input type="date" id="cxDate" min="' + todayIso() + '" value="' + h(date || todayIso()) + '"></div>' +
      '<div><label class="lb">Batch</label><select id="cxBatch">' + opts(S.meta.batches.map((b) => b.name), batch) + '</select></div></div>' +
      '<div class="field" style="margin-top:12px"><label class="lb">Reason (for records)</label><input type="text" id="cxReason" placeholder="e.g. Trainer unwell"></div>' +
      '<div class="field"><label class="lb">Message for students (optional)</label><input type="text" id="cxMsg" placeholder="Added to the email students get"></div>' +
      '<div class="acts"><button class="btn ghost" data-x>Keep the class</button><button class="btn red" id="cxGo">' + icon('send') + 'Cancel &amp; inform students</button></div></div>');
    document.getElementById('cxGo').onclick = () => {
      const p = { date: document.getElementById('cxDate').value, batch: document.getElementById('cxBatch').value, reason: document.getElementById('cxReason').value.trim(), message: document.getElementById('cxMsg').value.trim() };
      if (!p.date) return toast('Choose a date', true);
      busy(document.getElementById('cxGo'), async () => {
        try { const r = await call('apiCancelClass', p); closeLayer(); toast('Class cancelled — ' + plural(r.informed, 'student email') + ' sent'); delete S.cache.overview; load('classes', true); }
        catch (e) { toast(e.message, true); }
      });
    };
  }

  /* ---------------- leaves (admin) ---------------- */
  function weekdays(from, to) { let n = 0; for (let d = pd(from); d <= pd(to); d = addDays(d, 1)) if (d.getDay() % 6) n++; return n; }
  const range = (l) => fd(l.from, true) + (l.to !== l.from ? ' → ' + fd(l.to, true) : '');
  function renderLeaves(d) {
    setBadge('leaves', d.pending.length);
    view().innerHTML = (d.pending.length ? '<div class="vcards">' + d.pending.map((l, i) => {
      const n = weekdays(l.from, l.to) * l.batches.length;
      return '<div class="vcard rise" style="animation-delay:' + i * 50 + 'ms"><div class="top"><div class="person">' + avatar(l.trainer) + '<div class="t"><b>' + h(l.trainer) + '</b><span>' + h(l.id) + ' · asked ' + h(l.requested) + '</span></div></div>' +
        '<div class="pay">' + (l.escalated ? '<span class="chip bad">Escalated</span>' : '<span class="chip warn">Waiting</span>') + '</div></div>' +
        '<div style="margin-top:14px;font-size:17px;font-weight:700">' + range(l) + '</div><div class="row" style="margin-top:8px">' + l.batches.map((b) => '<span class="chip plain">' + h(b) + '</span>').join('') +
        '<span class="small muted">' + plural(n, 'class', 'classes') + ' affected</span></div>' + (l.reason ? '<p style="margin:12px 0 0;color:var(--ink-2)">“' + h(l.reason) + '”</p>' : '') +
        '<div class="foot"><span class="grow"></span><button class="btn ghost" data-id="' + h(l.id) + '" data-d="reject">Reject</button><button class="btn sage" data-id="' + h(l.id) + '" data-d="approve" data-n="' + n + '">' + icon('check') + 'Approve</button></div></div>';
    }).join('') + '</div>' : '<div class="card empty"><span class="big">🧘</span><b>No pending leave requests.</b></div>') +
      '<h2 class="sec">Recent decisions</h2><div class="card" style="padding:6px 14px"><div class="tbl-wrap"><table><thead><tr><th>Trainer</th><th>Dates</th><th class="hide-sm">Batches</th><th>Status</th><th class="hide-sm">By</th></tr></thead><tbody>' +
      d.recent.map((l) => '<tr><td>' + h(l.trainer) + '</td><td>' + range(l) + '</td><td class="hide-sm">' + h(l.batches.join(', ')) + '</td><td>' + chip(l.status) + '</td><td class="hide-sm">' + h(l.by) + '</td></tr>').join('') +
      '</tbody></table></div>' + (d.recent.length ? '' : '<div class="empty">Nothing yet.</div>') + '</div>';
    view().querySelectorAll('button[data-id]').forEach((b) => (b.onclick = async () => {
      const approve = b.dataset.d === 'approve';
      const ok = await ask(approve ? { title: 'Approve this leave?', html: 'The ' + plural(+b.dataset.n, 'class', 'classes') + ' will be cancelled and every student in them gets an email straight away.', ok: 'Approve & inform', tone: 'sage' }
        : { title: 'Reject this leave?', text: 'The trainer will be told by email.', ok: 'Reject', danger: true });
      if (!ok) return;
      busy(b, async () => {
        try {
          const r = await call('apiDecideLeave', b.dataset.id, b.dataset.d);
          toast(r.already ? 'Already ' + r.status.toLowerCase() + (r.by ? ' by ' + r.by : '') : r.status === 'Approved' ? 'Approved — ' + plural(r.classes, 'class', 'classes') + ' cancelled, ' + plural(r.students, 'student email') + ' sent' : 'Rejected — trainer told');
          delete S.cache.overview; delete S.cache.classes; load('leaves', true);
        } catch (e) { toast(e.message, true); }
      });
    }));
  }

  /* ---------------- announce ---------------- */
  const TEMPLATES = [
    ['Holiday', 'No classes on [date]', 'Hello everyone,\n\nThere will be no classes on [date] because of [reason]. Classes continue as usual from [date].\n\nSee you on the mat! 🌿'],
    ['Timing change', 'Class timing change', 'Hello everyone,\n\nFrom [date], the [batch] will start at [time] instead of [time]. The Zoom link stays the same.\n\nThank you for adjusting! 🙏'],
    ['Workshop', 'Special workshop this weekend', 'Hello everyone,\n\nWe are hosting a special [topic] workshop on [date] at [time]. It is free for all active members.\n\nReply to this email to book your spot. ✨']
  ];
  function renderAnnounce() {
    view().innerHTML = '<div class="compose"><div class="card"><div class="field"><label class="lb">Send to</label><select id="anTo">' + opts(['All batches'].concat(S.meta.batches.map((b) => b.name))) + '</select></div>' +
      '<div class="field"><label class="lb">Start from</label><div class="segs">' + TEMPLATES.map((t, i) => '<button data-tpl="' + i + '">' + h(t[0]) + '</button>').join('') + '</div></div>' +
      '<div class="field"><label class="lb">Subject</label><input type="text" id="anSub" maxlength="150" placeholder="e.g. No classes on Friday"></div>' +
      '<div class="field"><label class="lb">Message</label><textarea id="anMsg" maxlength="5000" placeholder="Hello everyone, …"></textarea></div>' +
      '<p class="small muted" style="margin-top:-6px">Goes to active members of that batch plus flexible members — or to everyone for “All batches”. Each email starts with the member\'s first name.</p>' +
      '<div style="text-align:right"><button class="btn" id="anBtn">' + icon('send') + 'Send announcement</button></div></div>' +
      '<div class="mailprev" aria-label="Email preview"><div class="bar"><i></i><i></i><i></i></div><div class="meta">To: <b id="pvTo">All batches</b><br>Subject: <b id="pvSub">—</b></div>' +
      '<div class="mail"><div class="lg"><img src="logo.svg" alt=""></div><h4 id="pvH">Your subject</h4><p style="margin:0 0 10px">Hi Priya,</p><div class="msg ph" id="pvMsg">Your message will appear here.</div>' +
      '<div class="ft">Questions? ' + (S.meta.whatsapp ? 'WhatsApp us at ' + h(S.meta.whatsapp) + ' or ' : '') + 'reply to this email.<br>— Team ' + h(S.meta.studio || 'Yog Sakshi Studio') + '</div></div></div></div>';
    const to = document.getElementById('anTo'), sub = document.getElementById('anSub'), msg = document.getElementById('anMsg');
    const sync = () => {
      if (!document.getElementById('pvTo')) return;
      document.getElementById('pvTo').textContent = to.value; document.getElementById('pvSub').textContent = sub.value || '—';
      document.getElementById('pvH').textContent = sub.value || 'Your subject';
      const pm = document.getElementById('pvMsg'); pm.textContent = msg.value || 'Your message will appear here.'; pm.classList.toggle('ph', !msg.value);
    };
    [to, sub, msg].forEach((x) => x.addEventListener('input', sync));
    view().querySelectorAll('[data-tpl]').forEach((b) => (b.onclick = () => { const t = TEMPLATES[+b.dataset.tpl]; sub.value = t[1]; msg.value = t[2]; sync(); msg.focus(); }));
    document.getElementById('anBtn').onclick = async () => {
      const p = { to: to.value, subject: sub.value.trim(), message: msg.value.trim() };
      if (!p.subject || !p.message) return toast('Write a subject and a message', true);
      if (/\[[a-z ]+\]/i.test(p.subject + p.message)) { const go2 = await ask({ title: 'Some blanks are still in [brackets]', text: 'Send anyway?', ok: 'Send anyway' }); if (!go2) return; }
      const ok = await ask({ title: 'Send this announcement?', html: '“' + h(p.subject) + '” to <b>' + h(p.to) + '</b>.', ok: 'Send now' });
      if (!ok) return;
      busy(document.getElementById('anBtn'), async () => {
        try { const r = await call('apiAnnounce', p); toast('Sent to ' + plural(r.sent, 'member')); sub.value = ''; msg.value = ''; sync(); } catch (e) { toast(e.message, true); }
      });
    };
  }

  /* ---------------- tools ---------------- */
  function renderTools() {
    const tools = [
      ['receipts', 'Check Razorpay emails', 'Reads new payment receipts now. It also runs by itself every 5 minutes.', 'receipt', 'var(--sky-soft)', 'var(--sky)'],
      ['reminders', 'Send renewal reminders', 'Sends today\'s reminders now (normally 9 AM). Nobody gets the same reminder twice.', 'mail', 'var(--sand-soft)', 'var(--sand)'],
      ['weekly', 'Send this week\'s Zoom links', 'Normally Sunday 8 PM. Members who already got this week\'s link are skipped.', 'link', 'var(--sage-soft)', 'var(--sage)'],
      ['trainers', 'Send tomorrow\'s list to trainers', 'Normally 8 PM. New joiners and demos for tomorrow, with health notes.', 'members', 'var(--clay-soft)', 'var(--clay)'],
      ['refresh', 'Refresh statuses', 'Recalculates Active / Expiring / Expired in the sheet.', 'refresh', 'var(--bg-2)', 'var(--ink-2)']
    ];
    view().innerHTML = '<p class="lead">These all run on their own. Use them only when you want something to happen right now.</p><div class="tools">' + tools.map((t, i) => '<div class="card tool rise" style="animation-delay:' + i * 50 + 'ms"><div class="ic" style="background:' + t[4] + ';color:' + t[5] + '">' + icon(t[3]) + '</div><b>' + h(t[1]) + '</b><p>' + h(t[2]) + '</p>' +
      '<div class="res" id="res-' + t[0] + '"></div><button class="btn ghost" data-job="' + t[0] + '">Run now</button></div>').join('') + '</div>';
    view().querySelectorAll('[data-job]').forEach((b) => (b.onclick = () => busy(b, async () => {
      try { const r = await call('apiRunJob', b.dataset.job); const el = document.getElementById('res-' + b.dataset.job); if (el) el.textContent = '✓ ' + r; toast(r); } catch (e) { toast(e.message, true); }
    })));
  }

  /* ---------------- trainer: my classes ---------------- */
  function renderMyClasses(d) {
    const st = d.stats;
    const pct = st.scheduled ? st.held / st.scheduled * 100 : 0;
    const proofPct = st.held ? st.withProof / st.held * 100 : 0;
    view().innerHTML =
      '<div class="thero"><div class="card hero bigprog rise"><img class="lotus-bg" src="lotus-white.svg" alt=""><div class="hl">' + h(d.month.toUpperCase()) + ' · ' + h(d.batches.join(' · ')) + '</div>' +
      '<div class="n" style="margin-top:12px"><span data-count="' + st.held + '">0</span> <small>/ ' + st.scheduled + ' classes held</small></div><div class="track"><div style="width:' + pct.toFixed(1) + '%"></div></div>' +
      '<div class="hs" style="margin-top:12px">' + plural(st.cancelled, 'class', 'classes') + ' cancelled this month</div></div>' +
      '<div class="card"><div class="card-h"><h3>Class screenshots</h3></div><div class="money-big"><span data-count="' + st.withProof + '">0</span> <span class="muted" style="font-size:18px;font-weight:600">uploaded</span></div>' +
      '<div class="track' + (st.missingProof ? ' warn' : '') + '" style="margin:14px 0 10px"><div style="width:' + proofPct.toFixed(1) + '%"></div></div>' +
      (st.missingProof ? '<div class="small" style="color:var(--warn);font-weight:600">' + plural(st.missingProof, 'screenshot') + ' missing — please upload below</div>' : '<div class="small" style="color:var(--sage-2);font-weight:600">All caught up ✓</div>') +
      '<p class="small muted" style="margin:10px 0 0">After each class, upload one screenshot of the Zoom class. It is saved to the studio\'s Google Drive.</p></div></div>' +
      '<h2 class="sec">Last class days</h2><div class="updays">' + d.recent.map((c, i) => {
        const dd = pd(c.date);
        const right = c.status === 'Cancelled' ? chip('Cancelled') : c.proof ? '<a class="chip ok" href="' + h(c.proof) + '" target="_blank" rel="noopener">Uploaded ✓</a>'
          : '<label class="drop" data-drop="' + i + '">' + icon('camera') + '<span>Upload<span class="hide-sm"> screenshot</span></span><input type="file" accept="image/*" data-i="' + i + '" hidden></label>';
        return '<div class="upday' + (c.isToday ? ' today' : '') + ' rise" style="animation-delay:' + Math.min(i, 8) * 35 + 'ms" id="ud' + i + '"><div class="dt"><b>' + dd.getDate() + '</b><span>' + DAY[dd.getDay()] + '</span></div>' +
          '<div class="grow"><b>' + h(c.batch) + '</b><div class="small muted">' + (c.isToday ? 'Today' : fd(c.date, true)) + (c.reason ? ' · ' + h(c.reason) : '') + '</div></div><div class="acts" id="ua' + i + '">' + right + '</div></div>';
      }).join('') + '</div>' + (S.user.role === 'Trainer' ? leaveHistory(d.leaves) : '');
    const v = view(); countUps(v);
    v.querySelectorAll('input[type=file]').forEach((inp) => (inp.onchange = () => { if (inp.files[0]) pickProof(d, +inp.dataset.i, inp.files[0]); }));
    v.querySelectorAll('[data-drop]').forEach((z) => {
      z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('over'); });
      z.addEventListener('dragleave', () => z.classList.remove('over'));
      z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) pickProof(d, +z.dataset.drop, f); });
    });
    bindWithdraw();
  }
  async function pickProof(d, i, file) {
    const c = d.recent[i], box = document.getElementById('ua' + i);
    let data;
    try { data = await shrink(file); } catch (e) { return toast(e.message, true); }
    box.innerHTML = '<img class="thumb" src="' + data + '" alt="Screenshot preview"><button class="btn ghost sm" data-c>Change</button><button class="btn sage sm" data-u>' + icon('upload') + 'Upload</button>';
    box.querySelector('[data-c]').onclick = () => renderMyClasses(d);
    box.querySelector('[data-u]').onclick = () => busy(box.querySelector('[data-u]'), async () => {
      try {
        await call('apiUploadProof', { date: c.date, batch: c.batch, data: data });
        box.innerHTML = '<svg class="check-anim" viewBox="0 0 44 44" style="width:30px;height:30px"><circle cx="22" cy="22" r="22"/><path d="M13 22.5l6 6 12-13"/></svg><b style="color:var(--sage-2)">Saved</b>';
        toast('Screenshot saved to Drive');
        setTimeout(() => { if (S.tab === 'myclasses') load('myclasses', true); }, 1400);
      } catch (e) { toast(e.message, true); }
    });
  }
  function shrink(file) {
    return new Promise((resolve, reject) => {
      if (!/^image\//.test(file.type || '')) return reject(new Error('Please choose an image (screenshot).'));
      const rd = new FileReader();
      rd.onerror = () => reject(new Error('Could not read the image.'));
      rd.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('This file is not an image.'));
        img.onload = () => {
          const max = 1600, sc = Math.min(1, max / Math.max(img.width, img.height));
          const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
          const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
          resolve(cv.toDataURL('image/jpeg', 0.82));
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  }

  /* ---------------- trainer: leave ---------------- */
  function renderLeaveForm(d) {
    const t = todayIso();
    view().innerHTML = '<div class="grid g2" style="align-items:start"><div class="card"><div class="grid g2" style="gap:12px"><div><label class="lb">From</label><input type="date" id="lvFrom" min="' + t + '" value="' + t + '"></div>' +
      '<div><label class="lb">To</label><input type="date" id="lvTo" min="' + t + '" value="' + t + '"></div></div>' +
      '<div class="field" style="margin-top:16px"><label class="lb">Batches</label><div class="batch-chips">' + d.batches.map((b) => '<label><input type="checkbox" value="' + h(b) + '" checked><span>' + h(b) + '</span></label>').join('') + '</div></div>' +
      '<div class="affect" id="aff"></div>' +
      '<div class="field"><label class="lb">Reason</label><textarea id="lvReason" placeholder="e.g. Not well / family function" style="min-height:96px"></textarea></div>' +
      '<p class="small muted">Your request goes to the studio by email. Once approved, your students are told that the class is cancelled.</p>' +
      '<div style="text-align:right"><button class="btn" id="lvBtn">' + icon('send') + 'Send leave request</button></div></div>' +
      '<div>' + leaveHistory(d.leaves, true) + '</div></div>';
    const from = document.getElementById('lvFrom'), to = document.getElementById('lvTo');
    const upd = () => {
      if (to.value < from.value) to.value = from.value; to.min = from.value;
      const n = from.value && to.value ? weekdays(from.value, to.value) * view().querySelectorAll('.batch-chips input:checked').length : 0;
      document.getElementById('aff').innerHTML = '<b>' + n + '</b><span>' + (n === 1 ? 'class' : 'classes') + ' would be cancelled (Mon–Fri only)</span>';
    };
    from.onchange = upd; to.onchange = upd; view().querySelectorAll('.batch-chips input').forEach((x) => (x.onchange = upd)); upd();
    document.getElementById('lvBtn').onclick = () => {
      const p = { from: from.value, to: to.value, reason: document.getElementById('lvReason').value.trim(), batches: [...view().querySelectorAll('.batch-chips input:checked')].map((i) => i.value) };
      busy(document.getElementById('lvBtn'), async () => {
        try { await call('apiApplyLeave', p); toast('Leave request sent'); load('leave', true); } catch (e) { toast(e.message, true); }
      });
    };
    bindWithdraw();
  }
  function leaveHistory(list, inCol) {
    return '<h2 class="sec"' + (inCol ? ' style="margin-top:0"' : '') + '>My leave requests</h2>' + (list.length ? '<div class="items">' + list.map((l) => '<div class="item compact"><div class="grow"><b>' + range(l) + '</b><div class="meta">' + h(l.batches.join(', ')) + (l.reason ? ' · ' + h(l.reason) : '') +
      (l.by ? ' · by ' + h(l.by) : '') + '</div></div><div class="acts">' + chip(l.status) + (l.status === 'Pending' ? '<button class="btn quiet sm" data-wd="' + h(l.id) + '">Withdraw</button>' : '') + '</div></div>').join('') + '</div>' : '<div class="card empty">No leave requests yet.</div>');
  }
  function bindWithdraw() {
    view().querySelectorAll('[data-wd]').forEach((b) => (b.onclick = async () => {
      if (!(await ask({ title: 'Withdraw this leave request?', text: 'Nobody will be emailed.', ok: 'Withdraw' }))) return;
      busy(b, async () => { try { await call('apiWithdrawLeave', b.dataset.wd); toast('Withdrawn'); load(S.tab, true); } catch (e) { toast(e.message, true); } });
    }));
  }

  /* ---------------- leave link from email (?a=leave) ---------------- */
  async function renderLeaveLink(q) {
    document.title = 'Leave request — Yog Sakshi';
    app.innerHTML = '<div class="lpage"><div class="lcard"><img class="wm" src="logo.svg" alt="Yog Sakshi Studio"><div id="lb"><span class="spin"></span></div></div></div>';
    const lb = document.getElementById('lb');
    try {
      const info = await api('apiLeaveLinkInfo', q);
      if (!info.ok) { lb.innerHTML = '<h2>Leave request</h2><p class="muted">' + h(info.body) + '</p><a class="btn ghost" href="./">Open the portal</a>'; return; }
      const approve = info.decision === 'approve';
      lb.innerHTML = '<h2>' + h(info.title) + '</h2><dl class="dl"><dt>Dates</dt><dd><b>' + h(info.dates) + '</b></dd><dt>Batches</dt><dd>' + h(info.batches.join(', ')) + '</dd>' +
        '<dt>Classes</dt><dd>' + h(info.classes) + '</dd>' + (info.reason ? '<dt>Reason</dt><dd>' + h(info.reason) + '</dd>' : '') + '</dl>' +
        '<p class="small muted">' + (approve ? 'Every student in these classes gets a cancellation email straight away.' : 'The trainer will be told by email.') + '</p>' +
        '<button class="btn block ' + (approve ? 'sage' : 'red') + '" id="lgo">' + (approve ? 'Yes, approve' : 'Yes, reject') + '</button>';
      document.getElementById('lgo').onclick = () => busy(document.getElementById('lgo'), async () => {
        try {
          const msg = await api('apiLeaveByLink', q);
          lb.innerHTML = '<svg class="check-anim" viewBox="0 0 44 44"><circle cx="22" cy="22" r="22"/><path d="M13 22.5l6 6 12-13"/></svg><h2>Done</h2><p class="muted">' + h(msg) + '</p><a class="btn ghost" href="./">Open the portal</a>';
          history.replaceState(null, '', './');
        } catch (e) { toast(e.message, true); }
      });
    } catch (e) { lb.innerHTML = '<h2>Leave request</h2><p class="muted">' + h(e.message) + '</p>'; }
  }

  /* ---------------- finance (admins) ---------------- */
  const FIN = { sel: null, add: {}, rr: null, newPm: null, fee: null, ads: 0 };
  const FIN_CHIP = { 'Profitable': ['ok', 'check'], 'Breakeven': ['info', 'minus'], 'At risk': ['warn', 'alert'], 'Loss-making': ['bad', 'trend'], 'No data': ['plain', 'minus'] };
  const sgn = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n)).replace('-', '');
  const pctOf = (a, b) => (b ? Math.round(a / b * 100) : 0);

  function renderFinance(d) {
    const M = window.YSAssistant.finModel(d, FIN);
    const firstRev = M.months.findIndex((m) => m.totals.revenue > 0 || m.kind !== 'past');
    const months = M.months.slice(Math.max(0, firstRev));
    if (FIN.sel == null || !months.some((m) => m.key === FIN.sel)) FIN.sel = M.months[M.curIdx].key;
    const m = months.find((x) => x.key === FIN.sel);
    const T = m.totals;
    const isF = m.kind === 'future', isC = m.kind === 'current';
    const noPay = d.batches.filter((b) => b.pay == null);
    const tile = (label, val, ic, sub, tone) => '<div class="tile' + (tone ? ' ' + tone : '') + '" style="cursor:default"><div class="ic">' + icon(ic) + '</div><div class="v">' + val + '</div><div class="l">' + h(label) + (sub ? '<br><span style="font-size:11.5px">' + h(sub) + '</span>' : '') + '</div></div>';
    const v = view();
    v.innerHTML =
      (noPay.length ? '<div class="banner">' + icon('alert') + '<span>Pay per class isn\'t set for <b>' + h(noPay.map((b) => b.name).join(', ')) + '</b>, so those classes count as ₹0. Set it under <b>Trainer pay</b> below.</span></div>' : '') +
      '<div class="toolbar" style="margin-bottom:14px"><div class="segs" role="tablist">' + months.map((x) => '<button data-mk="' + x.key + '" class="' + (x.key === m.key ? 'on' : '') + '">' + h(x.label.split(' ')[0]) +
        (x.kind === 'future' ? ' <em>forecast</em>' : x.kind === 'current' ? ' <em>now</em>' : '') + '</button>').join('') + '</div></div>' +
      '<div class="fin-k">' +
        tile(isF ? 'Revenue (forecast)' : 'Revenue earned', money(T.revenue), 'trend', isC ? 'this month, from plans already paid' : isF ? 'paid plans + expected renewals & joins' : plural(T.members, 'paying member')) +
        tile('Trainer pay', money(T.trainer), 'myclasses', d.batches.map((b) => b.trainer).filter((x, i, a) => a.indexOf(x) === i).length + ' trainers · per class') +
        tile('Other costs', money(T.direct + T.overheads), 'wallet', 'salaries, ads and more') +
        tile(T.profit >= 0 ? 'Profit' : 'Loss', sgn(T.profit), T.profit >= 0 ? 'check' : 'alert', T.revenue ? pctOf(T.profit, T.revenue) + '% margin' : '', T.profit >= 0 ? 'fin-pos' : 'fin-neg') +
        (isF ? '' : tile('Cash collected', money(T.cash), 'rupee', 'payments received in ' + m.label.split(' ')[0])) +
      '</div>' +
      '<div class="grid g2 mt" style="align-items:start"><div class="card" id="finChartCard"><div class="card-h"><h3>Profit by month</h3><div class="tgl"><button class="on" data-v="chart">Chart</button><button data-v="table">Table</button></div></div>' +
        '<div class="legend" style="margin:-4px 0 6px"><span><i style="background:var(--fin-pos)"></i>Profit</span><span><i style="background:var(--fin-neg)"></i>Loss</span><span><i style="background:repeating-linear-gradient(45deg,#cfc7b8 0 2px,transparent 2px 4px)"></i>Forecast</span></div><div class="chart-area"></div></div>' +
        '<div class="card"><div class="card-h"><h3>Where the money goes <span class="sub">· ' + h(m.label) + '</span></h3></div>' + moneyBars(m) + '</div></div>' +
      '<h2 class="sec">Batches · ' + h(m.label) + (isF ? ' (forecast)' : isC ? ' (whole month)' : '') + '</h2><div class="fin-batches">' + m.batches.map((b, bi) => batchCard(b, bi, m)).join('') + '</div>' +
      forecastCard(M, d) +
      expensesCard(d, m) +
      payCard(d);
    // events
    v.querySelectorAll('[data-mk]').forEach((b) => (b.onclick = () => { FIN.sel = b.dataset.mk; rerender(); }));
    v.querySelectorAll('[data-addm]').forEach((b) => (b.onclick = () => { const k = b.dataset.addm; FIN.add[k] = Math.max(0, (FIN.add[k] || 0) + (+b.dataset.d)); rerender(); }));
    v.querySelectorAll('[data-fs]').forEach((inp) => (inp.oninput = () => {
      FIN[inp.dataset.fs] = inp.value === '' ? null : Number(inp.value);
      const out = v.querySelector('[data-fo="' + inp.dataset.fs + '"]'); if (out) out.textContent = inp.dataset.fs === 'rr' ? inp.value + '%' : inp.dataset.fs === 'newPm' ? inp.value : money(inp.value);
      clearTimeout(FIN.t); FIN.t = setTimeout(rerender, 120);
    }));
    const rs = v.querySelector('[data-freset]'); if (rs) rs.onclick = () => { FIN.rr = FIN.newPm = FIN.fee = null; FIN.ads = 0; FIN.add = {}; rerender(); };
    bindExpenses(d);
    bindPay(d);
    mountChartCard('finChartCard', (area) => profitChart(area, months, m.key), '<table><thead><tr><th>Month</th><th class="num">Revenue</th><th class="num">Trainer pay</th><th class="num">Other costs</th><th class="num">Profit</th></tr></thead><tbody>' +
      months.map((x) => '<tr><td>' + h(x.label) + (x.kind === 'future' ? ' <span class="small muted">forecast</span>' : '') + '</td><td class="num">' + money(x.totals.revenue) + '</td><td class="num">' + money(x.totals.trainer) + '</td><td class="num">' + money(x.totals.direct + x.totals.overheads) +
        '</td><td class="num"><b style="color:var(' + (x.totals.profit >= 0 ? '--fin-pos' : '--fin-neg') + ')">' + sgn(x.totals.profit) + '</b></td></tr>').join('') + '</tbody></table>');
    countUps(v);
    const seg = v.querySelector('.segs'), onb = seg && seg.querySelector('button.on');
    if (seg && onb && seg.scrollWidth > seg.clientWidth) seg.scrollLeft = Math.max(0, onb.offsetLeft - seg.clientWidth / 2 + onb.offsetWidth / 2);
    function rerender() { const y = window.scrollY; v.className = 'no-anim'; renderFinance(d); window.scrollTo(0, y); }
  }

  function moneyBars(m) {
    const T = m.totals;
    const items = [{ label: 'Revenue', value: T.revenue, tone: 'rev' }];
    m.batches.forEach((b) => { if (b.trainerCost) items.push({ label: 'Trainer · ' + b.coach, sub: b.name + ' · ' + b.classes + ' classes × ' + money(b.pay || 0), value: b.trainerCost }); });
    const cats = Object.assign({}, m.byCat || {});
    if (m.k >= 0 && +FIN.ads) cats['Meta ads (what-if)'] = +FIN.ads;
    Object.keys(cats).sort((a, b) => cats[b] - cats[a]).forEach((c) => items.push({ label: c, value: cats[c] }));
    const max = Math.max(1, ...items.map((x) => x.value));
    return '<div class="mbars">' + items.map((x, i) => '<div class="mb"><div class="nm"><b>' + h(x.label) + '</b>' + (x.sub ? '<span>' + h(x.sub) + '</span>' : '') + '</div><div class="bar-area"><div class="bar' + (x.tone ? ' ' + x.tone : '') +
      '" style="width:' + (x.value / max * 78).toFixed(1) + '%;animation-delay:' + i * 50 + 'ms"></div><span class="v">' + money(x.value) + '</span></div></div>').join('') +
      (items.length === 1 ? '<p class="small muted" style="margin:6px 0 0">No costs yet — set trainer pay and add expenses below.</p>' : '') + '</div>';
  }

  function batchCard(b, bi, m) {
    const [tone, ic] = FIN_CHIP[b.status] || FIN_CHIP['No data'];
    const cover = b.cost ? Math.min(150, b.revenue / b.cost * 100) : 0;
    const fee = b.fee || 1500;
    let insight;
    if (b.status === 'Loss-making' || (b.status === 'Breakeven' && b.profit < 0)) {
      const gap = -b.profit, n = Math.ceil(gap / fee);
      insight = 'Needs <b>' + money(gap) + ' more a month</b> to break even — about <b>' + plural(n, 'more member') + '</b> at ' + money(fee) + '/month.';
    } else if (b.status === 'Breakeven') {
      insight = 'Just covering its costs. <b>' + plural(Math.max(1, Math.ceil(b.cost * 0.2 / fee)), 'more member') + '</b> would give it a healthy 20% margin.';
    } else if (b.status === 'At risk') {
      const nx = b.next; const gap = -nx.profit;
      insight = 'Profitable now, but next month only <b>' + money(nx.revenue) + '</b> is coming in against <b>' + money(nx.cost) + '</b> of costs. Needs about <b>' + plural(Math.ceil(gap / fee), 'renewal') + '</b> to stay above water.';
    } else if (b.status === 'Profitable') {
      insight = 'Covers its costs with <b>' + money(b.profit) + '</b> to spare' + (b.revenue ? ' (' + pctOf(b.profit, b.revenue) + '% margin)' : '') + '.';
    } else insight = 'No members or costs recorded for this batch yet.';
    const add = FIN.add[b.name] || 0;
    return '<div class="card fin-b rise" style="animation-delay:' + bi * 60 + 'ms"><div class="card-h"><div class="grow"><h3>' + h(b.name) + '</h3><div class="small muted">' + h(b.coach || '') + ' · ' + plural(b.w != null ? b.w : b.members, 'member') + '</div></div>' +
      '<span class="chip ' + tone + '">' + h(b.status) + '</span></div>' +
      '<div class="fin-profit ' + (b.profit >= 0 ? 'pos' : 'neg') + '">' + sgn(b.profit) + '<span>' + (b.profit >= 0 ? 'profit' : 'loss') + (m.kind === 'future' ? ' (forecast)' : '') + '</span></div>' +
      '<div class="cover"><div class="track' + (cover < 100 ? ' warn' : '') + '"><div style="width:' + Math.min(100, cover / 1.5).toFixed(1) + '%"></div><i style="left:' + (100 / 1.5).toFixed(1) + '%"></i></div>' +
      '<div class="row small muted" style="justify-content:space-between;margin-top:4px"><span>Revenue covers ' + Math.round(cover) + '% of costs</span><span>break-even line</span></div></div>' +
      '<dl class="fin-dl"><dt>Revenue</dt><dd>' + money(b.revenue) + (b.renew || b.fresh ? '<span> incl. ' + [b.renew ? money(b.renew) + ' renewals' : '', b.fresh ? money(b.fresh) + ' new' : ''].filter(Boolean).join(' + ') + '</span>' : '') + (b.added ? '<span> incl. ' + money(b.added) + ' what-if</span>' : '') + '</dd>' +
      '<dt>Trainer pay</dt><dd>−' + money(b.trainerCost) + '<span>' + b.classes + ' classes × ' + (b.pay == null ? 'not set' : money(b.pay)) + '</span></dd>' +
      (b.direct ? '<dt>Batch costs</dt><dd>−' + money(b.direct) + '</dd>' : '') +
      '<dt>Shared costs</dt><dd>−' + money(b.share) + '<span>salaries, ads… split by members</span></dd></dl>' +
      '<p class="fin-ins">' + insight + '</p>' +
      (m.kind === 'past' ? '' : '<div class="fin-what"><span class="small muted">What if:</span><button class="icon-btn sm" data-addm="' + h(b.name) + '" data-d="-1" aria-label="Fewer members"' + (add ? '' : ' disabled') + '>' + icon('minus') + '</button><b>' + (add ? '+' + add : '0') + '</b><button class="icon-btn sm" data-addm="' + h(b.name) + '" data-d="1" aria-label="More members">' + icon('plus') + '</button><span class="small muted">more members</span></div>') +
      '</div>';
  }

  function forecastCard(M, d) {
    const st = d.stats || {};
    const fut = M.months.filter((m) => m.k > 0);
    const slider = (key, label, min, max, step, val, fmt, note) => '<div class="fs"><div class="row" style="justify-content:space-between"><label class="lb" style="margin:0">' + h(label) + '</label><b data-fo="' + key + '">' + fmt(val) + '</b></div>' +
      '<input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" data-fs="' + key + '" aria-label="' + h(label) + '"><div class="small muted">' + h(note) + '</div></div>';
    const n1 = fut[0];
    const need = n1 && n1.totals.profit < 0 ? Math.ceil(-n1.totals.profit / (M.fee || 1500)) : 0;
    return '<div class="card mt fin-fc"><div class="card-h"><h3>Forecast · next 3 months</h3><button class="btn quiet sm" data-freset>Reset</button></div>' +
      '<p class="small muted" style="margin:-6px 0 14px">Starts from plans already paid. Move the sliders to see what renewals, new joins and ad spend do to profit — the batch cards and chart above update too.</p>' +
      '<div class="fin-sl">' +
        slider('rr', 'Renewal rate', 0, 100, 5, M.rr, (x) => x + '%', st.renewalRate == null ? 'No plans ended recently — using 60%' : 'Last 120 days: ' + st.renewed + ' of ' + st.ended + ' renewed (' + st.renewalRate + '%)') +
        slider('newPm', 'New members a month', 0, 30, 1, M.newPm, (x) => String(x), 'Last 3 months: ' + (st.newPerMonth || 0) + ' a month') +
        slider('fee', 'Average fee a month', 500, 5000, 100, M.fee, money, 'Per member per month (plans spread over their months)') +
        slider('ads', 'Extra Meta ads a month', 0, 30000, 500, +FIN.ads || 0, money, 'On top of the ad costs already in Expenses') +
      '</div><div class="tbl-wrap" style="margin-top:14px"><table><thead><tr><th>Month</th><th class="num">Revenue</th><th class="num">Costs</th><th class="num">Profit</th><th class="hide-sm">Batches in loss</th></tr></thead><tbody>' +
      fut.map((x) => '<tr><td>' + h(x.label) + '</td><td class="num">' + money(x.totals.revenue) + '</td><td class="num">' + money(x.totals.cost) + '</td><td class="num"><b style="color:var(' + (x.totals.profit >= 0 ? '--fin-pos' : '--fin-neg') + ')">' + sgn(x.totals.profit) + '</b></td>' +
        '<td class="hide-sm small">' + (x.batches.filter((b) => b.status === 'Loss-making').map((b) => h(b.name.replace(' Batch', ''))).join(', ') || '—') + '</td></tr>').join('') + '</tbody></table></div>' +
      (n1 ? '<p class="fin-ins" style="margin-top:12px">' + (need ? 'To break even in ' + h(n1.label.split(' ')[0]) + ', the studio needs about <b>' + plural(need, 'more paying member') + '</b> (or ' + money(-n1.totals.profit) + ' more revenue).' : 'On these numbers the studio stays profitable in ' + h(n1.label.split(' ')[0]) + '. 🌿') + '</p>' : '') + '</div>';
  }

  function expensesCard(d, m) {
    const inMonth = d.expenses.filter((e) => {
      if (e.monthly) return e.date <= m.to && (!e.until || e.until >= m.from);
      return e.date >= m.from && e.date <= m.to;
    });
    const total = inMonth.reduce((a, e) => a + e.amount, 0);
    return '<div class="card mt" id="expCard"><div class="card-h"><h3>Expenses <span class="sub">· ' + h(m.label) + ' · ' + money(total) + '</span></h3><button class="btn sm" data-addexp>' + icon('plus') + 'Add expense</button></div>' +
      '<div class="a-chips" style="margin:-4px 0 12px">' + [['Salary', 'Pulkit', true], ['Salary', 'Sarthak', true], ['Meta ads', 'Meta ads', false], ['Software & tools', 'Zoom subscription', true]].map((q) =>
        '<button type="button" data-qexp="' + h(JSON.stringify(q)) + '">+ ' + h(q[1]) + '</button>').join('') + '</div>' +
      (inMonth.length ? '<div class="items">' + inMonth.map((e) => '<div class="item compact" style="padding:10px 12px"><span class="exp-ic">' + icon(e.cat === 'Salary' ? 'members' : e.cat === 'Meta ads' || e.cat === 'Marketing' ? 'announce' : e.cat === 'Trainer (extra)' ? 'myclasses' : 'wallet') + '</span>' +
        '<div class="grow"><b>' + h(e.desc || e.cat) + '</b><div class="meta">' + h([e.cat, e.batch || 'whole studio', e.monthly ? 'every month' + (e.until ? ' until ' + fd(e.until) : '') : fd(e.date)].join(' · ')) + '</div></div>' +
        '<b class="num" style="white-space:nowrap">' + money(e.amount) + '</b><div class="acts">' + (e.monthly && !e.until ? '<button class="btn quiet sm" data-xend="' + h(e.id) + '" title="Stop after this month">' + icon('stop') + '<span class="hide-sm">Stop</span></button>' : '') +
        '<button class="btn quiet sm" data-xdel="' + h(e.id) + '" title="Delete">' + icon('trash') + '</button></div></div>').join('') + '</div>'
        : '<div class="empty" style="padding:14px">No expenses in ' + h(m.label) + ' yet. Add salaries and ad spend so profit is right.</div>') + '</div>';
  }
  function bindExpenses(d) {
    const v = view();
    const b = v.querySelector('[data-addexp]'); if (b) b.onclick = () => expenseModal(d, {});
    v.querySelectorAll('[data-qexp]').forEach((x) => (x.onclick = () => { const q = JSON.parse(x.dataset.qexp); expenseModal(d, { cat: q[0], desc: q[1], monthly: q[2] }); }));
    v.querySelectorAll('[data-xdel]').forEach((x) => (x.onclick = async () => {
      const e = d.expenses.find((y) => y.id === x.dataset.xdel);
      if (!(await ask({ title: 'Delete this expense?', html: '<b>' + h(e.desc || e.cat) + '</b> · ' + money(e.amount) + (e.monthly ? ' every month — this removes it from <b>every</b> month. To keep past months, use Stop instead.' : ''), ok: 'Delete', danger: true }))) return;
      busy(x, async () => { try { await call('apiExpenseAction', e.id, 'delete'); toast('Expense deleted'); load('finance', true); } catch (er) { toast(er.message, true); } });
    }));
    v.querySelectorAll('[data-xend]').forEach((x) => (x.onclick = async () => {
      const e = d.expenses.find((y) => y.id === x.dataset.xend);
      if (!(await ask({ title: 'Stop this expense after this month?', html: '<b>' + h(e.desc || e.cat) + '</b> stays in past months and this month, then stops.', ok: 'Stop after this month' }))) return;
      busy(x, async () => { try { await call('apiExpenseAction', e.id, 'end'); toast('Stopped after this month'); load('finance', true); } catch (er) { toast(er.message, true); } });
    }));
  }
  function expenseModal(d, pre) {
    const t = todayIso();
    openLayer('<div class="scrim" data-x></div><div class="modal" role="dialog" aria-modal="true" aria-label="Add expense"><button class="icon-btn close" data-x aria-label="Close">' + icon('x') + '</button>' +
      '<h3>Add expense</h3><p>Salaries and ad budgets can repeat every month automatically.</p>' +
      '<div class="grid g2" style="gap:12px"><div><label class="lb">Category</label><select id="exCat">' + opts(d.categories, pre.cat || 'Other') + '</select></div>' +
      '<div><label class="lb">Amount (₹)</label><input type="number" id="exAmt" min="1" step="1" inputmode="numeric" placeholder="e.g. 8000"></div></div>' +
      '<div class="field" style="margin-top:12px"><label class="lb">What is it?</label><input type="text" id="exDesc" maxlength="200" placeholder="e.g. Pulkit — monthly salary" value="' + h(pre.desc || '') + '"></div>' +
      '<div class="grid g2" style="gap:12px"><div><label class="lb" id="exDateL">' + (pre.monthly ? 'Starts from' : 'Date') + '</label><input type="date" id="exDate" value="' + (pre.monthly ? t.slice(0, 8) + '01' : t) + '"></div>' +
      '<div><label class="lb">Batch</label><select id="exBatch"><option value="">Whole studio (shared)</option>' + d.batches.map((b) => '<option>' + h(b.name) + '</option>').join('') + '</select></div></div>' +
      '<div style="margin-top:14px"><label class="switch"><input type="checkbox" id="exMon"' + (pre.monthly ? ' checked' : '') + '><i></i>Repeats every month</label></div>' +
      '<div class="field" id="exUntilW" style="margin-top:12px"' + (pre.monthly ? '' : ' hidden') + '><label class="lb">Until (optional)</label><input type="date" id="exUntil"></div>' +
      '<div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn" id="exGo">' + icon('plus') + 'Add</button></div></div>');
    const mon = document.getElementById('exMon');
    mon.onchange = () => { document.getElementById('exUntilW').hidden = !mon.checked; document.getElementById('exDateL').textContent = mon.checked ? 'Starts from' : 'Date'; };
    setTimeout(() => document.getElementById(pre.desc ? 'exAmt' : 'exDesc').focus(), 80);
    document.getElementById('exGo').onclick = () => {
      const p = { cat: document.getElementById('exCat').value, amount: document.getElementById('exAmt').value, desc: document.getElementById('exDesc').value.trim(),
        date: document.getElementById('exDate').value, batch: document.getElementById('exBatch').value, monthly: mon.checked, until: document.getElementById('exUntil').value };
      if (!(+p.amount > 0)) return toast('Enter an amount', true);
      busy(document.getElementById('exGo'), async () => {
        try { await call('apiAddExpense', p); closeLayer(); toast('Expense added'); load('finance', true); } catch (e) { toast(e.message, true); }
      });
    };
  }

  function payCard(d) {
    return '<div class="card mt" id="payCard"><div class="card-h"><h3>Trainer pay per class</h3></div><p class="small muted" style="margin:-6px 0 12px">Trainer pay each month = classes actually held (Mon–Fri, minus cancelled) × this amount.</p>' +
      '<div class="pay-grid">' + d.batches.map((b) => '<div class="pay-row"><div><b>' + h(b.name) + '</b><span>' + h(b.trainer) + '</span></div><div class="pay-in"><span>₹</span><input type="number" min="0" step="10" inputmode="numeric" data-pay="' + h(b.name) + '" value="' + (b.pay == null ? '' : b.pay) + '" placeholder="not set" aria-label="Pay per class for ' + h(b.name) + '"></div></div>').join('') +
      '</div><div style="text-align:right;margin-top:12px"><button class="btn" id="paySave">' + icon('check') + 'Save pay</button></div></div>';
  }
  function bindPay(d) {
    const b = document.getElementById('paySave'); if (!b) return;
    b.onclick = () => busy(b, async () => {
      const list = [...view().querySelectorAll('[data-pay]')].map((i) => ({ batch: i.dataset.pay, pay: i.value }));
      try { await call('apiSetTrainerPay', list); toast('Trainer pay saved'); load('finance', true); } catch (e) { toast(e.message, true); }
    });
  }

  function profitChart(box, months, selKey) {
    box.classList.add('chart');
    const css = getComputedStyle(document.documentElement);
    const POS = css.getPropertyValue('--fin-pos').trim(), NEG = css.getPropertyValue('--fin-neg').trim();
    let lastW = 0;
    const draw = () => {
      if (!box.isConnected) return;
      const W = Math.max(240, box.clientWidth), H = 230, padL = 48, padR = 4, padT = 18, padB = 28;
      if (W === lastW) return;
      if (lastW) box.classList.add('no-anim');
      lastW = W;
      const vals = months.map((m) => m.totals.profit);
      let hi = Math.max(0, ...vals), lo = Math.min(0, ...vals);
      const span = niceMax(Math.max(hi - lo, 1) || 1);
      const step = span / 4;
      hi = Math.ceil(hi / step) * step; lo = Math.floor(lo / step) * step; if (hi === lo) hi = lo + step;
      const ih = H - padT - padB, iw = W - padL - padR, n = months.length, band = iw / n, bw = Math.min(26, band * .6);
      const y = (v) => padT + (hi - v) / (hi - lo) * ih;
      let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '" role="img" aria-label="Profit by month"><defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff" opacity=".0"/><line x1="0" y1="0" x2="0" y2="5" stroke="#fff" stroke-width="2.2" opacity=".55"/></pattern></defs>';
      for (let v = lo; v <= hi + 1e-6; v += step) s += '<line class="grid-l" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '"/><text class="tick" x="' + (padL - 8) + '" y="' + (y(v) + 4).toFixed(1) + '" text-anchor="end">' + (v < 0 ? '−' : '') + '₹' + compact(Math.abs(v)) + '</text>';
      s += '<line class="base-l" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(0).toFixed(1) + '" y2="' + y(0).toFixed(1) + '" style="stroke:var(--ink-2)"/>';
      months.forEach((m, i) => {
        const v = m.totals.profit, cx = padL + band * i + band / 2, x = cx - bw / 2;
        const top = Math.min(y(v), y(0)), hgt = Math.max(1, Math.abs(y(v) - y(0)));
        const r = Math.min(4, hgt), pos = v >= 0;
        const path = pos ? colPath(x, top, bw, hgt, r) : 'M' + x + ',' + top + 'H' + (x + bw) + 'V' + (top + hgt - r) + 'Q' + (x + bw) + ',' + (top + hgt) + ' ' + (x + bw - r) + ',' + (top + hgt) + 'H' + (x + r) + 'Q' + x + ',' + (top + hgt) + ' ' + x + ',' + (top + hgt - r) + 'Z';
        const fut = m.kind === 'future';
        s += '<g class="col" data-i="' + i + '" tabindex="0" aria-label="' + h(m.label + ': ' + sgn(v)) + '"><rect class="band" x="' + (padL + band * i + 2) + '" y="' + padT + '" width="' + (band - 4) + '" height="' + ih + '" rx="8"' + (m.key === selKey ? ' style="opacity:1;fill:rgba(21,21,21,.05)"' : '') + '/>' +
          '<g class="grow-y" style="animation-delay:' + i * 50 + 'ms;transform-origin:50% ' + (pos ? '100%' : '0%') + '"><path class="fade" fill="' + (pos ? POS : NEG) + '" opacity="' + (fut ? .55 : 1) + '" d="' + path + '"/>' + (fut ? '<path fill="url(#hatch)" d="' + path + '"/>' : '') + '</g>' +
          '<text x="' + cx + '" y="' + (H - padB + 16) + '" text-anchor="middle"' + (m.key === selKey ? ' style="fill:var(--ink);font-weight:700"' : '') + '>' + h(m.label.split(' ')[0]) + '</text>' +
          '<rect class="hit" x="' + (padL + band * i) + '" y="' + padT + '" width="' + band + '" height="' + (ih + padB) + '"/></g>';
      });
      box.innerHTML = s + '</svg>';
    };
    draw(); S.charts.push(draw);
    const pick = (t) => t && t.closest && t.closest('g.col');
    const on = (g, x, yy) => {
      box.querySelectorAll('g.col.on').forEach((e) => e !== g && e.classList.remove('on'));
      if (!g) { box.classList.remove('hovering'); hideTip(); return; }
      g.classList.add('on'); box.classList.add('hovering');
      const m = months[+g.dataset.i], T = m.totals;
      showTip('<b>' + h(m.label) + (m.kind === 'future' ? ' · forecast' : '') + '</b>' + tipRow('Revenue', money(T.revenue)) + tipRow('Trainer pay', '−' + money(T.trainer)) + tipRow('Other costs', '−' + money(T.direct + T.overheads)) +
        tipRow(T.profit >= 0 ? 'Profit' : 'Loss', sgn(T.profit)), x, yy);
    };
    box.onpointermove = (e) => on(pick(e.target), e.clientX, e.clientY);
    box.onpointerleave = () => on(null);
    box.onclick = (e) => { const g = pick(e.target); if (g) { FIN.sel = months[+g.dataset.i].key; hideTip(); const v = view(); v.className = 'no-anim'; const yy = window.scrollY; renderFinance(S.cache.finance); window.scrollTo(0, yy); } };
  }

  /* ---------------- studio assistant (admins) ---------------- */
  const CHAT = { el: null, data: null, loadedAt: 0, loading: null };
  function mountAssistant() {
    if (!S.user || S.user.role !== 'Admin' || !window.YSAssistant || document.getElementById('askFab')) return;
    const fab = document.createElement('button');
    fab.id = 'askFab'; fab.className = 'ask-fab'; fab.setAttribute('aria-label', 'Ask the studio assistant');
    fab.innerHTML = icon('sparkle') + '<span>Ask</span>';
    fab.onclick = openChat;
    document.body.appendChild(fab);
  }
  function unmountAssistant() {
    ['askFab', 'chatWrap'].forEach((id) => { const e = document.getElementById(id); if (e) e.remove(); });
    CHAT.el = null; CHAT.data = null; CHAT.loadedAt = 0; CHAT.loading = null;
  }
  function chatOpen() { return !!(CHAT.el && !CHAT.el.hidden); }
  function closeChat() { if (!CHAT.el) return; CHAT.el.hidden = true; document.body.classList.remove('chat-on'); const f = document.getElementById('askFab'); if (f) f.focus(); }
  function loadChatData(force) {
    if (!force && CHAT.data && Date.now() - CHAT.loadedAt < 60000) return Promise.resolve(CHAT.data);
    if (CHAT.loading) return CHAT.loading;
    CHAT.loading = call('apiAssistant').then((d) => { CHAT.data = d; CHAT.loadedAt = Date.now(); return d; }).finally(() => { CHAT.loading = null; });
    return CHAT.loading;
  }
  function openChat() {
    if (!CHAT.el) {
      const w = document.createElement('div'); w.id = 'chatWrap'; w.hidden = true;
      w.innerHTML = '<div class="chat-scrim" data-cx></div><section class="chat" role="dialog" aria-label="Studio assistant">' +
        '<header><span class="chat-ic">' + icon('sparkle') + '</span><div class="grow"><b>Studio assistant</b><span>Answers from your Sheet · private</span></div>' +
        '<button class="icon-btn" id="chatRef" aria-label="Reload data" title="Reload data">' + icon('refresh') + '</button><button class="icon-btn" data-cx aria-label="Close">' + icon('x') + '</button></header>' +
        '<div class="chat-body" id="chatBody" aria-live="polite"></div>' +
        '<form class="chat-in" id="chatForm" autocomplete="off"><input id="chatQ" placeholder="Ask about renewals, business, a member…" aria-label="Your question" maxlength="200">' +
        '<button class="btn" aria-label="Send">' + icon('send') + '</button></form></section>';
      document.body.appendChild(w); CHAT.el = w;
      w.querySelectorAll('[data-cx]').forEach((b) => (b.onclick = closeChat));
      document.getElementById('chatForm').onsubmit = (e) => { e.preventDefault(); const i = document.getElementById('chatQ'); const q = i.value.trim(); if (q) { i.value = ''; ask2(q); } };
      document.getElementById('chatRef').onclick = () => {
        const b = document.getElementById('chatRef'); b.classList.add('spinning');
        loadChatData(true).then(() => toast('Assistant data refreshed')).catch((e) => toast(e.message, true)).finally(() => b.classList.remove('spinning'));
      };
      document.getElementById('chatBody').addEventListener('click', onChatClick);
    }
    CHAT.el.hidden = false; document.body.classList.add('chat-on');
    const body = document.getElementById('chatBody');
    if (!body.children.length) ask2('', true);
    else loadChatData().catch(() => {});
    setTimeout(() => document.getElementById('chatQ').focus(), 80);
  }
  function onChatClick(e) {
    const q = e.target.closest('[data-q]'); if (q) return ask2(q.dataset.q);
    const it = e.target.closest('.a-it');
    if (it && it.dataset.ref) return ask2(it.dataset.ref, false, it.querySelector('b').textContent);
    if (it && it.dataset.batch) return ask2('members in ' + it.dataset.batch);
    const sa = e.target.closest('[data-showall]');
    if (sa) { sa.parentElement.querySelectorAll('.a-it[hidden]').forEach((x) => (x.hidden = false)); sa.remove(); return; }
    const ci = e.target.closest('[data-chatinv]'); if (ci) return invoiceAction(+ci.dataset.chatinv, ci.dataset.iref, canShareFiles() ? 'share' : 'pdf', ci);
    const g = e.target.closest('[data-chatgo]'); if (g) { closeChat(); go(g.dataset.chatgo); }
  }
  async function ask2(q, greet, shown) {
    const body = document.getElementById('chatBody');
    if (!greet) body.insertAdjacentHTML('beforeend', '<div class="msg me"><div class="bubble">' + h(shown || q) + '</div></div>');
    const typing = document.createElement('div'); typing.className = 'msg bot'; typing.innerHTML = '<div class="bubble typing"><i></i><i></i><i></i></div>';
    body.appendChild(typing); body.scrollTop = body.scrollHeight;
    try {
      const [data] = await Promise.all([loadChatData(), new Promise((r) => setTimeout(r, greet ? 150 : 380))]);
      let a = window.YSAssistant.answer(greet ? 'hi' : q, data);
      if (a.kind === 'needFinance') {
        const fin = S.cache.finance && Date.now() - (S.loadedAt.finance || 0) < 60000 ? S.cache.finance : await call('apiFinance');
        S.cache.finance = fin; S.loadedAt.finance = Date.now();
        a = window.YSAssistant.answer(q, Object.assign({}, data, { finance: fin }));
      }
      typing.outerHTML = botHtml(a);
    } catch (e) {
      typing.outerHTML = '<div class="msg bot"><div class="bubble"><p class="a-x">Couldn’t read the data: ' + h(e.message) + '</p></div></div>';
    }
    const last = body.lastElementChild; countUps(last);
    const top = last.offsetTop - 12;
    body.scrollTop = last.offsetHeight > body.clientHeight - 40 ? top : body.scrollHeight;
  }
  function botHtml(a) {
    let s = '<div class="msg bot rise"><div class="bubble">';
    if (a.title && a.kind !== 'member') s += '<div class="a-t">' + h(a.title) + '</div>';
    if (a.big !== undefined) {
      const num = typeof a.big === 'number';
      s += '<div class="a-big"><b' + (num ? ' data-count="' + a.big + '"' : '') + '>' + h(num ? 0 : a.big) + '</b><span>' + h(a.bigLabel || '') + '</span></div>';
    }
    if (a.member) s += memberCard(a.title, a.member);
    if (a.text) s += '<p class="a-x">' + h(a.text).replace(/\n/g, '<br>') + '</p>';
    if (a.items && a.items.length) {
      s += '<div class="a-list">' + a.items.map((it, i) => '<button class="a-it" type="button"' + (i >= 6 ? ' hidden' : '') + (it.ref ? ' data-ref="' + h(it.ref) + '"' : '') + (it.batch ? ' data-batch="' + h(it.batch) + '"' : '') +
        (it.ref || it.batch ? '' : ' tabindex="-1"') + '>' + (it.batch ? '<span class="a-bdot">' + icon('members') + '</span>' : avatar(it.name)) +
        '<span class="a-n"><b>' + h(it.name) + '</b><span>' + h(it.sub || '') + '</span></span>' + (it.right ? '<span class="a-r ' + (it.tone || '') + '">' + h(it.right) + '</span>' : '') + '</button>').join('') +
        (a.items.length > 6 ? '<button class="btn quiet sm" type="button" data-showall>Show all ' + a.items.length + '</button>' : '') + '</div>';
    }
    if (a.action) s += '<button class="btn sm a-act" type="button" data-chatgo="' + h(a.action.go) + '">' + h(a.action.label) + icon('arrow') + '</button>';
    s += '</div>';
    if (a.chips && a.chips.length) s += '<div class="a-chips">' + a.chips.map((c) => '<button type="button" data-q="' + h(c) + '">' + h(c) + '</button>').join('') + '</div>';
    return s + '</div>';
  }
  function memberCard(name, m) {
    let pct = 0;
    if (m.start && m.end) { const tot = diffDays(m.end, m.start) + 1, done = diffDays(todayIso(), m.start) + 1; pct = Math.max(0, Math.min(100, done / tot * 100)); }
    const wa = String(m.phone || '').replace(/\D/g, '');
    return '<div class="a-mem"><div class="person">' + avatar(name) + '<div class="t"><b>' + h(name) + '</b><span>' + h([m.ref, m.batch].filter(Boolean).join(' · ')) + '</span></div><span style="margin-left:auto">' + chip(m.status) + '</span></div>' +
      '<div class="a-plan"><div class="row" style="justify-content:space-between"><b>' + h(m.plan || '—') + ' plan</b><span class="small muted">' +
      (m.daysLeft == null ? '' : m.daysLeft >= 0 ? plural(m.daysLeft, 'day') + ' left' : 'ended ' + plural(-m.daysLeft, 'day') + ' ago') + '</span></div>' +
      '<div class="track" style="margin-top:8px"><div style="width:' + pct.toFixed(1) + '%"></div></div><div class="row small muted" style="justify-content:space-between;margin-top:5px"><span>' + fd(m.start) + '</span><span>' + fd(m.end) + '</span></div></div>' +
      '<div class="a-stats"><div><b>' + money(m.totalPaid) + '</b><span>paid in total</span></div><div><b>' + m.payments + '</b><span>' + (m.payments === 1 ? 'payment' : 'payments') + '</span></div><div><b>' + m.renewals + '</b><span>' + (m.renewals === 1 ? 'renewal' : 'renewals') + '</span></div></div>' +
      (m.since ? '<div class="small muted">Member since ' + fd(m.since) + (m.flex ? ' · flexible (any batch)' : '') + (m.service ? ' · ' + h(m.service) : '') + '</div>' : '') +
      (m.history.length ? '<div class="a-hist">' + m.history.slice(0, 5).map((p) => '<div><span>' + fd(p.date) + ' · ' + h(p.plan) + (p.type === 'Renewal' ? ' (renewal)' : '') + '</span><b>' + money(p.fee) + '</b></div>').join('') + '</div>' : '') +
      '<div class="row" style="gap:8px">' + (wa ? '<a class="btn wa sm" target="_blank" rel="noopener" href="https://wa.me/' + wa + '">' + icon('wa') + 'WhatsApp ' + h(first(name)) + '</a>' : '') +
      (m.history.length && m.history[0].row ? '<button class="btn ghost sm" type="button" data-chatinv="' + m.history[0].row + '" data-iref="' + h(m.ref) + '">' + icon('download') + 'Latest invoice</button>' : '') + '</div></div>';
  }

  /* ---------------- install (PWA) ---------------- */
  const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installEvt = e; setupInstall(); });
  window.addEventListener('appinstalled', () => { S.installEvt = null; setupInstall(); toast('Installed — find Yog Sakshi on your home screen'); });
  function setupInstall() {
    const box = document.getElementById('inst'); if (!box) return;
    box.hidden = !S.installEvt;
    const b = document.getElementById('instBtn'); if (b) b.onclick = doInstall;
  }
  async function doInstall() {
    if (!S.installEvt) return;
    S.installEvt.prompt();
    try { await S.installEvt.userChoice; } catch (e) { /* ignore */ }
    S.installEvt = null; setupInstall();
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  /* ---------------- boot ---------------- */
  (async function boot() {
    const q = Object.fromEntries(new URLSearchParams(location.search));
    if (q.a === 'leave') return renderLeaveLink({ id: q.id, d: q.d, by: q.by, s: q.s });
    if (!API_URL) {
      app.innerHTML = '<div class="lpage"><div class="lcard"><img class="wm" src="logo.svg" alt="Yog Sakshi Studio"><h2>Almost there</h2><p class="muted">Open <b>config.js</b> and paste your Apps Script web app address (it ends with <b>/exec</b>).</p></div></div>';
      return;
    }
    const t = store.get('ys_t');
    if (!t) return renderLogin();
    S.token = t;
    try { await start(); } catch (e) { if (S.token) { S.token = null; store.set('ys_t', null); renderLogin(/session|sign in/i.test(e.message) ? '' : e.message); } }
  })();
})();
