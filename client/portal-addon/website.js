/* ==========================================================================
   Yog Sakshi — WEBSITE ADD-ON for the studio portal (not part of the upstream portal).
   Source: client/portal-addon/website.js in the website repo. Published inside the portal at
   <site>/portal/website.js by the website build (client/portal-addon/compose.mjs adds it plus a
   3-line hook in index.html / app.js). Docs: docs/portal-integration.md.

   - Adds a "Website" nav group (website admin screens) for the portal role "Admin" only.
   - Every website tab shows ONE same-origin frame with the website admin in embed mode
     (../admin/<screen>?embed=1). The frame stays loaded while you use other portal tabs, so
     switching is instant and unsaved website edits are kept.
   - Single sign-on: the portal session (localStorage "ys_t") is exchanged for a website admin
     session at the website backend (POST /auth/portal); the website token is stored where the
     website admin keeps it, so the embedded screens are signed in. If that fails (401 / 403 /
     502 …) the embedded screen shows its normal email + password sign-in.
   - Frame ⇄ portal messages (postMessage, same origin only):
       frame → portal  {source:'ys-web', type:'ready'|'route'|'dirty'|'signin-needed', …}
       portal → frame  {source:'ys-portal', type:'navigate'|'sso', …}
   ========================================================================== */
(function () {
  'use strict';

  var FRAME_NAME = 'ys-web';
  /* [tab key, label, default path, icon] — order = sidebar order. */
  var SCREENS = [
    ['web-dashboard', 'Dashboard', '/admin', 'globe'],
    ['web-bookings', 'Bookings', '/admin/bookings', 'wallet'],
    ['web-leads', 'Leads', '/admin/leads', 'leads'],
    ['web-enquiries', 'Enquiries', '/admin/enquiries', 'inbox'],
    ['web-testimonials', 'Testimonials', '/admin/testimonials', 'quote'],
    ['web-schedule', 'Class schedule', '/admin/schedule', 'calclock'],
    ['web-pricing', 'Pricing & offers', '/admin/pricing', 'tag'],
    ['web-coupons', 'Coupons', '/admin/coupons', 'ticket'],
    ['web-pages', 'Pages', '/admin/pages/home', 'file'],
    ['web-faqs', 'FAQs', '/admin/faqs', 'help'],
    ['web-blog', 'Blog', '/admin/blog', 'news'],
    ['web-popup', 'Popup banner', '/admin/popup-banner', 'panel'],
    ['web-guide', 'Help & guide', '/admin/guide', 'book'],
  ];
  /* Line icons in the portal's style (24 × 24, stroke 1.8, round caps). */
  var ICONS = {
    'w-globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"/>',
    'w-wallet': '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v3"/><path d="M3 5v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/><path d="M22 12h-5a2 2 0 0 0 0 4h5z"/>',
    'w-leads': '<path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/>',
    'w-inbox': '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="m22 7.5-10 6-10-6"/>',
    'w-quote': '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8.5 9.5h.01M12 9.5h.01M15.5 9.5h.01"/>',
    'w-calclock': '<path d="M21 10.5V6.5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h5"/><path d="M16 2.5v4M8 2.5v4M3 10h7"/><circle cx="17" cy="17" r="4.5"/><path d="M17 15.2V17l1.2 1"/>',
    'w-tag': '<path d="M12.6 2.6a2 2 0 0 0-1.4-.6H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
    'w-ticket': '<path d="M2 9a3 3 0 0 0 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 0 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
    'w-file': '<path d="M14.5 2.5H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h6"/><path d="M8.5 13h7M8.5 17h5"/>',
    'w-help': '<circle cx="12" cy="12" r="9"/><path d="M9.2 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4"/><path d="M12 17.5h.01"/>',
    'w-news': '<path d="M4 21h15a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v14a2 2 0 0 1-4 0V9a2 2 0 0 1 2-2h2"/><path d="M10 7h7M10 11h7M10 15h4"/>',
    'w-panel': '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M3 9h18"/><path d="M8 14h8"/>',
    'w-book': '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    'w-ext': '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  };
  /* Website tabs: the portal's page title bar is replaced by the website screen's own (same look), and the
     frame spans the content area edge to edge, down to the bottom nav on phones. Portal tabs are untouched. */
  var CSS =
    '.web-host{display:none;position:relative;margin:0 -36px -60px}' +
    '.main.web-on>.web-host{display:block}' +
    '.main.web-on>.topbar{display:none}' +
    '.web-host iframe{display:block;width:100%;height:100%;border:0;background:var(--bg)}' +
    '.web-load{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;background:var(--bg);color:var(--muted);font-size:13.5px;text-align:center;padding:24px}' +
    '.web-host.ready .web-load{display:none}' +
    '.nav a.web-ext{display:flex;align-items:center;gap:12px;color:rgba(255,255,255,.66);padding:9px 12px;border-radius:12px;font-weight:500;font-size:14px;text-decoration:none}' +
    '.nav a.web-ext:hover{color:#fff;background:rgba(255,255,255,.06)}' +
    '.nav a.web-ext svg{width:19px;height:19px;flex:none}' +
    '.sheet .nav .group{color:var(--muted)}' +
    /* The studio assistant button would cover the website screens' Save buttons: it is there again on portal tabs. */
    'body:has(.main.web-on) .ask-fab{display:none}' +
    /* Admin sidebar is longer with the Website group: scroll the menu, keep the logo and the sign-out block in view. */
    '@media (min-width:901px){.side:has(.web-ext){overflow:hidden}' +
    '.side:has(.web-ext) .nav{flex:0 1 auto;min-height:0;overflow-y:auto;margin:0 -16px;padding:0 16px 4px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent}}' +
    '.sheet .nav a.web-ext{color:var(--ink-2)}' +
    '@media (max-width:900px){.web-host{margin:0 -16px}}';

  /* localStorage keys of the website admin (client/src/lib/api.ts, components/admin/BackendStatus.tsx, pages/admin/AdminLayout.tsx). */
  var K = { token: 'ys_admin_token', expires: 'ys_admin_expires', user: 'ys_admin_user', sso: 'ys_admin_sso' };
  var PORTAL_TOKEN = 'ys_t'; // the portal's own session key (app.js `store`)
  var GOTO_KEY = 'ys_web_goto'; // sessionStorage: deep link handed over by the website's /admin/<screen> redirect

  var byKey = {};
  SCREENS.forEach(function (s) { byKey[s[0]] = s; });
  var ctx = null;
  var pending = {}; // tab → path to open the next time that tab renders (deep links)
  var framePath = null; // last path the frame reported (e.g. "/admin/pages/about")
  var dirty = false; // the frame has unsaved changes
  var frameReady = false; // the frame's app is listening for messages
  var navQueued = null; // navigate request made while the frame was still loading
  var starting = false; // startFrame is waiting for sign-on
  var ssoInflight = null;
  var ssoFail = null; // {pt, at, r}: last refused single sign-on
  var lastForcedSso = 0;
  var summaryAt = 0;

  /* ---------------- helpers ---------------- */
  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  function isWeb(k) { return !!byKey[k]; }
  function currentTab() {
    var on = document.querySelector('#nav [data-t].on, #bnav [data-t].on');
    return on ? on.getAttribute('data-t') : (location.hash || '').replace(/^#\/?/, '');
  }
  /** "/admin/bookings?x" → "web-bookings" (unknown screens → the dashboard). */
  function tabForPath(path) {
    var seg = String(path || '').replace(/^\/admin\/?/, '').split(/[/?#]/)[0];
    if (!seg) return 'web-dashboard';
    if (seg === 'popup-banner') return 'web-popup';
    if (seg === 'instagram' || seg === 'video-gallery') return 'web-testimonials';
    if (seg === 'hero-images') return 'web-pages';
    return byKey['web-' + seg] ? 'web-' + seg : 'web-dashboard';
  }
  function srcFor(path, extra) {
    var u = new URL('..' + path, location.href);
    u.searchParams.set('embed', '1');
    if (extra) for (var k in extra) u.searchParams.set(k, extra[k]);
    return u.href;
  }
  function frameEl() { return document.querySelector('.web-host iframe'); }
  function post(msg) {
    var f = frameEl();
    if (!f || !f.contentWindow) return;
    msg.source = 'ys-portal';
    try { f.contentWindow.postMessage(msg, location.origin); } catch (e) { /* frame gone */ }
  }

  /* ---------------- website backend (single sign-on) ---------------- */
  /** Website backend URL: client/public/config.js (loaded as ../config.js), or the dev server's "/exec". */
  function apiUrl() {
    var c = window.__YS_CONFIG__ || {};
    var u = String(window.__YS_WEB_DEV_API__ || c.apiUrl || '').trim();
    if (/^https:\/\//i.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(u) || /^\/[^/]/.test(u)) return u;
    return '';
  }
  /** One call to the website backend (POST text/plain envelope, like client/src/lib/api.ts). Resolves to the envelope. */
  function webCall(path, body, token) {
    var url = apiUrl();
    if (!url) return Promise.resolve({ ok: false, status: 503, code: 'NOT_CONFIGURED', error: 'The website backend address is missing in config.js.' });
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 30000);
    var payload = { method: path === '/admin/summary' ? 'GET' : 'POST', path: path };
    if (body) payload.body = body;
    if (token) payload.token = token;
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (env) { return env && typeof env.ok === 'boolean' ? env : { ok: false, status: 502, code: 'BAD_REPLY', error: 'The website backend sent an unexpected reply.' }; })
      .catch(function () { return { ok: false, status: 502, code: 'NETWORK', error: 'Could not reach the website backend. Check your internet and try again.' }; })
      .then(function (env) { clearTimeout(t); return env; });
  }
  function websiteSessionOk() {
    if (!ls.get(K.token)) return false;
    var exp = Number(ls.get(K.expires));
    return !(exp > 0) || exp > Date.now() + 120000;
  }
  /**
   * Makes sure the website admin is signed in. force = ignore a stored website token (it was refused).
   * Resolves {ok:true} or {ok:false, status, code, error}.
   */
  function ensureSession(force) {
    if (!force && websiteSessionOk()) return Promise.resolve({ ok: true, reused: true });
    if (ssoInflight) return ssoInflight;
    var portalToken = ls.get(PORTAL_TOKEN);
    if (!portalToken) return Promise.resolve({ ok: false, status: 401, code: 'UNAUTHORIZED', error: 'No studio portal session.' });
    // A refusal is remembered for 5 minutes (per portal session): no repeated attempts from badges / tab switches.
    if (!force && ssoFail && ssoFail.pt === portalToken && Date.now() - ssoFail.at < 300000) return Promise.resolve(ssoFail.r);
    ssoInflight = webCall('/auth/portal', { portalToken: portalToken }).then(function (env) {
      ssoInflight = null;
      var d = env.ok && env.data;
      if (!d || typeof d.token !== 'string') {
        var r = { ok: false, status: env.status || 502, code: env.code || 'ERROR', error: env.error || 'Single sign-on failed.' };
        ssoFail = { pt: portalToken, at: Date.now(), r: r };
        return r;
      }
      ssoFail = null;
      ls.set(K.token, d.token);
      var exp = Date.parse(d.expiresAt);
      ls.set(K.expires, exp > 0 ? String(exp) : null);
      ls.set(K.user, JSON.stringify({ email: (d.admin && d.admin.email) || '', name: (d.admin && d.admin.name) || '' }));
      ls.set(K.sso, '1');
      return { ok: true };
    });
    return ssoInflight;
  }
  /** Portal sign-out → end the website session too (shared devices). */
  function dropWebsiteSession() {
    var tok = ls.get(K.token);
    if (tok) webCall('/auth/logout', null, tok);
    [K.token, K.expires, K.user, K.sso].forEach(function (k) { ls.set(k, null); });
    ssoFail = null;
    dirty = false; framePath = null; pending = {};
  }
  /** New-enquiries badge on "Enquiries" (like the website admin's sidebar), at most once a minute. */
  function refreshBadges(force) {
    if (!ctx || !document.querySelector('[data-b="web-enquiries"]')) return;
    if (!force && Date.now() - summaryAt < 60000) return;
    summaryAt = Date.now();
    ensureSession(false).then(function (r) {
      if (!r.ok) return null;
      return webCall('/admin/summary', null, ls.get(K.token));
    }).then(function (env) {
      var n = env && env.ok && env.data && env.data.enquiries ? Number(env.data.enquiries['new']) || 0 : null;
      if (n != null && document.querySelector('[data-b="web-enquiries"]')) ctx.setBadge('web-enquiries', n);
    });
  }

  /* ---------------- the frame ---------------- */
  function ensureHost() {
    var main = document.querySelector('.main');
    var host = main && main.querySelector(':scope > .web-host');
    if (!host && main) {
      host = document.createElement('div');
      host.className = 'web-host';
      host.innerHTML = '<div class="web-load" role="status"><span class="spin"></span><span>Opening the website admin…</span></div>';
      main.appendChild(host);
    }
    return host;
  }
  /** Full-height frame: from where it starts down to the bottom of the window (above the bottom nav on phones). */
  function fit() {
    var host = document.querySelector('.main.web-on > .web-host');
    if (!host) return;
    var main = host.parentNode, cs = getComputedStyle(main);
    // Nothing above the frame (desktop, no banner): start at the very top, the screen has its own title bar padding.
    host.style.marginTop = '';
    var pt = parseFloat(cs.paddingTop) || 0;
    if (pt > 0 && Math.abs(host.getBoundingClientRect().top - main.getBoundingClientRect().top - pt) < 2) host.style.marginTop = -pt + 'px';
    var reserve = (parseFloat(cs.paddingBottom) || 0) + (parseFloat(getComputedStyle(host).marginBottom) || 0);
    var top = host.getBoundingClientRect().top + window.scrollY;
    host.style.height = Math.max(320, Math.floor(window.innerHeight - top - reserve)) + 'px';
  }
  /** (Re)creates the frame at `path`, after single sign-on. */
  function startFrame(path) {
    var host = ensureHost();
    if (!host) return;
    var old = frameEl();
    if (old) old.remove();
    host.classList.remove('ready');
    dirty = false;
    frameReady = false;
    navQueued = null;
    framePath = path;
    if (starting) return; // sign-on already running: the frame opens at the latest framePath
    starting = true;
    ensureSession(false).then(function (r) {
      starting = false;
      if (!host.isConnected || frameEl()) return;
      var path = framePath || '/admin';
      var f = document.createElement('iframe');
      f.name = FRAME_NAME;
      f.title = 'Website admin';
      f.setAttribute('allow', 'clipboard-write; fullscreen');
      // Sign-on failed → the screen shows its own email + password sign-in, with the reason.
      f.src = srcFor(path, r.ok ? null : { sso: String(r.status || 502) });
      f.addEventListener('load', function () { host.classList.add('ready'); });
      host.insertBefore(f, host.firstChild);
    });
  }
  function navigateFrame(path) {
    if (!frameEl() || !framePath) return startFrame(path);
    framePath = path;
    if (frameReady) post({ type: 'navigate', path: path });
    else navQueued = path;
  }
  /** TABS[web-…].render: show the frame on the screen for `key`. */
  function render(key) {
    var v = ctx.view();
    v.innerHTML = '<div class="web-slot"></div>';
    var main = document.querySelector('.main');
    if (!main) return;
    main.classList.add('web-on');
    watchView();
    ensureHost();
    fit();
    requestAnimationFrame(fit);
    var want = pending[key];
    delete pending[key];
    var btn = document.querySelector('#nav [data-t="' + key + '"]');
    if (btn && btn.scrollIntoView) btn.scrollIntoView({ block: 'nearest' }); // the Admin menu scrolls now
    if (!frameEl()) startFrame(want || byKey[key][2]);
    else if (want) navigateFrame(want);
    else if (tabForPath(framePath) !== key) navigateFrame(byKey[key][2]);
    refreshBadges(false);
  }
  /* Another portal tab rendered into #view → hide the frame (it stays loaded). */
  var viewObs = null, observedView = null;
  function watchView() {
    var v = ctx.view();
    if (!v || v === observedView) return;
    if (viewObs) viewObs.disconnect();
    observedView = v;
    viewObs = new MutationObserver(function () {
      if (v.querySelector(':scope > .web-slot')) return;
      var main = document.querySelector('.main');
      if (main) main.classList.remove('web-on');
    });
    viewObs.observe(v, { childList: true });
  }

  function leaveOk(text) {
    if (!dirty) return Promise.resolve(true);
    return ctx.ask({ title: 'Leave without saving?', text: text || 'You have unsaved changes on a website screen. They will be lost.', ok: 'Leave without saving', danger: true })
      .then(function (yes) { if (yes) dirty = false; return yes; });
  }

  /* ---------------- messages from the frame ---------------- */
  window.addEventListener('message', function (e) {
    var f = frameEl();
    if (e.origin !== location.origin || !f || e.source !== f.contentWindow) return;
    var m = e.data;
    if (!m || m.source !== 'ys-web') return;
    if (m.type === 'ready') {
      var host = document.querySelector('.web-host');
      if (host) host.classList.add('ready');
      frameReady = true;
      if (navQueued) { post({ type: 'navigate', path: navQueued }); navQueued = null; }
    } else if (m.type === 'dirty') {
      dirty = !!m.dirty;
    } else if (m.type === 'route' && typeof m.path === 'string' && /^\/admin(\/|\?|$)/.test(m.path)) {
      framePath = m.path;
      var cur = currentTab();
      var tab = tabForPath(m.path);
      if (isWeb(cur) && tab !== cur && document.querySelector('.main.web-on')) ctx.go(tab); // highlight the right tab; the frame is already there
      refreshBadges(false);
    } else if (m.type === 'signin-needed') {
      // The website refused the stored token (expired / password changed): get a new one once, else let the screen ask for a password.
      var now = Date.now();
      var again = now - lastForcedSso < 30000;
      if (!again) lastForcedSso = now;
      (again ? Promise.resolve({ ok: false, status: 401, code: 'UNAUTHORIZED', error: 'Single sign-on did not work.' }) : ensureSession(true)).then(function (r) {
        post({ type: 'sso', ok: !!r.ok, status: r.status || 0, code: r.code || '', error: r.error || '' });
      });
    }
  });

  /* Unsaved changes: ask before signing out of the portal or reloading a website screen (capture phase = before the portal). */
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest && e.target.closest('#lo, #slo, #ref, #mref');
    if (!el) return;
    var signOut = el.id === 'lo' || el.id === 'slo';
    var onWeb = isWeb(currentTab()) && document.querySelector('.main.web-on');
    if (!signOut && !onWeb) return; // portal refresh on portal tabs: unchanged
    if (signOut && !dirty) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    leaveOk().then(function (yes) {
      if (!yes) return;
      if (signOut) { el.click(); return; }
      startFrame(framePath || byKey[currentTab()][2]); // website tabs have no portal data: reload the screen where it is
    });
  }, true);
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('resize', fit);

  /* Portal shell appears / disappears (sign-in, sign-out, session expiry). */
  function watchShell() {
    var app = document.getElementById('app');
    if (!app) return;
    var signedIn = false;
    new MutationObserver(function () {
      if (app.querySelector('.shell')) {
        if (!signedIn) setTimeout(function () { refreshBadges(true); }, 1200);
        signedIn = true;
      } else if (app.querySelector('.login')) {
        if (signedIn) dropWebsiteSession();
        signedIn = false;
      }
    }).observe(app, { childList: true });
  }
  /* Phone "More" sheet: a "Website" heading above the website tabs (the sheet lists every tab). */
  function watchSheet() {
    var layer = document.getElementById('layer');
    if (!layer) return;
    new MutationObserver(function () {
      var nav = layer.querySelector('.sheet .nav');
      var first = nav && nav.querySelector('[data-st^="web-"]');
      if (!first || nav.querySelector('.web-group')) return;
      var g = document.createElement('div');
      g.className = 'group web-group';
      g.textContent = 'Website';
      nav.insertBefore(g, first);
      nav.appendChild(extLink());
    }).observe(layer, { childList: true });
  }
  function extLink() {
    var a = document.createElement('a');
    a.className = 'web-ext';
    a.href = new URL('../', location.href).href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS['w-ext'] + '</svg><span>View website</span>';
    return a;
  }
  /* Deep link from the website: /admin/pages/about → #/web-pages showing /admin/pages/about. */
  function takeGoto() {
    var p = null;
    try { p = sessionStorage.getItem(GOTO_KEY); sessionStorage.removeItem(GOTO_KEY); } catch (e) { p = null; }
    if (p && /^\/admin(\/|\?|$)/.test(p)) pending[tabForPath(p)] = p;
  }

  window.YSWebsiteAddon = {
    /** Called once by app.js (hook added by client/portal-addon/compose.mjs) with the portal internals it needs. */
    init: function (c) {
      ctx = c;
      for (var k in ICONS) c.IC[k] = ICONS[k];
      SCREENS.forEach(function (s) {
        c.TABS[s[0]] = { label: s[1], icon: 'w-' + s[3], roles: ['Admin'], render: function () { render(s[0]); } };
      });
      var st = document.createElement('style');
      st.id = 'ys-website-addon';
      st.textContent = CSS;
      document.head.appendChild(st);
      takeGoto();
      watchShell();
      watchSheet();
      return {
        /** "Website" nav group (after the portal's own groups) with the tabs this user may open. */
        navGroup: function (keys, navBtn) {
          var mine = SCREENS.map(function (s) { return s[0]; }).filter(function (k) { return keys.indexOf(k) >= 0; });
          if (!mine.length) return '';
          var a = extLink();
          return '<div class="group">Website</div>' + mine.map(navBtn).join('') + a.outerHTML;
        },
      };
    },
    tabForPath: tabForPath,
  };
})();
