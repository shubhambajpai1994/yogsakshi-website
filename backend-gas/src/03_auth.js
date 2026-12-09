/* ==========================================================================
 * 03_auth.js: admin login (Script Properties credentials), cache tokens,
 * login rate limit.
 * ========================================================================== */

function props_() {
  return PropertiesService.getScriptProperties();
}

/** Script Property (trimmed, '' when unset). All properties are read once per execution. */
function prop_(name) {
  try {
    if (!EXEC_.props) EXEC_.props = props_().getProperties() || {};
    const v = EXEC_.props[name];
    return v === null || v === undefined ? '' : String(v).trim();
  } catch (e) {
    return '';
  }
}

function setProp_(name, value) {
  props_().setProperty(name, value);
  if (EXEC_.props) EXEC_.props[name] = value;
}

function adminConfig_() {
  return { email: prop_('ADMIN_EMAIL').toLowerCase(), password: prop_('ADMIN_PASSWORD') };
}

/** Changes whenever the admin email/password change → old tokens stop working. */
function credentialVersion_(cfg) {
  return sha256Hex_(cfg.email + '\n' + cfg.password).slice(0, 16);
}

function rateKey_(prefix, id) {
  return prefix + ':' + sha256Hex_(String(id)).slice(0, 32);
}

/** Simple fixed-window counter in CacheService. Returns the new count. */
function bumpCounter_(key, windowSec) {
  const c = cache_();
  const raw = c.get(key);
  let obj = null;
  try {
    obj = raw ? JSON.parse(raw) : null;
  } catch (e) {
    obj = null;
  }
  const now = Date.now();
  if (!obj || typeof obj.n !== 'number' || now - obj.t > windowSec * 1000) obj = { n: 0, t: now };
  obj.n++;
  const remaining = Math.max(1, Math.ceil((obj.t + windowSec * 1000 - now) / 1000));
  c.put(key, JSON.stringify(obj), remaining);
  return obj.n;
}

function readCounter_(key, windowSec) {
  try {
    const raw = cache_().get(key);
    if (!raw) return 0;
    const obj = JSON.parse(raw);
    if (Date.now() - obj.t > windowSec * 1000) return 0;
    return obj.n || 0;
  } catch (e) {
    return 0;
  }
}

function adminUser_(email, lastLoginAt) {
  return { _id: 'admin', email: email, name: DEFAULT_ADMIN_NAME_, role: 'admin', lastLoginAt: lastLoginAt || null };
}

/* POST /auth/login */
function hLogin_(req) {
  const body = requireBody_(req.body);
  const issues = [];
  const email = vStr_(issues, body, 'email', { required: true, max: 254, label: 'Email' });
  const password = vStr_(issues, body, 'password', { required: true, max: 200, raw: true, label: 'Password' });
  finish_(issues);
  const cfg = adminConfig_();
  if (!cfg.email || cfg.password.length < 8) {
    throw httpError_(503, 'Admin login is not set up yet. Add ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in Script Properties.', 'SETUP_REQUIRED');
  }
  const emailNorm = email.toLowerCase();
  const rk = rateKey_('login', emailNorm);
  if (readCounter_(rk, LOGIN_WINDOW_S_) >= LOGIN_MAX_FAILS_) {
    throw httpError_(429, 'Too many failed sign-in attempts. Please wait 15 minutes and try again.', 'RATE_LIMITED');
  }
  const okEmail = safeEqual_(emailNorm, cfg.email);
  const okPass = safeEqual_(password, cfg.password);
  if (!(okEmail && okPass)) {
    bumpCounter_(rk, LOGIN_WINDOW_S_);
    logEvent_('warn', 'auth', 'Failed admin login', { email: emailNorm.slice(0, 80) });
    throw httpError_(401, 'Invalid email or password', 'UNAUTHORIZED');
  }
  try {
    cache_().remove(rk);
  } catch (e) {
    /* ignore */
  }
  return { status: 200, data: issueSession_(cfg, null) };
}

/** New admin session (same token, TTL and credential-version rules for every way of signing in). */
function issueSession_(cfg, name) {
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  const now = Date.now();
  const expiresAt = new Date(now + TOKEN_TTL_S_ * 1000).toISOString();
  const lastLoginAt = prop_('ADMIN_LAST_LOGIN_AT') || null;
  const session = { email: cfg.email, exp: now + TOKEN_TTL_S_ * 1000, cv: credentialVersion_(cfg) };
  cache_().put('tok:' + sha256Hex_(token), JSON.stringify(session), TOKEN_TTL_S_);
  try {
    setProp_('ADMIN_LAST_LOGIN_AT', new Date(now).toISOString());
  } catch (e) {
    /* ignore */
  }
  const admin = adminUser_(cfg.email, lastLoginAt);
  if (name) admin.name = name;
  return { token: token, expiresAt: expiresAt, admin: admin };
}

/* ---------------------------------------------------------------------------
 * POST /auth/portal {portalToken} — single sign-on from the studio team portal.
 * The portal's own Apps Script (Script Property PORTAL_API_URL, default = the URL in
 * the portal's config.js) is asked who the token belongs to ({fn:'apiInit', args:[token]}).
 * Only the portal role "Admin" gets a website admin session. 403 for other roles, 401 for an
 * ended portal session, 502 when the portal can't be reached, 429 after too many failures.
 * ------------------------------------------------------------------------- */
function portalApiUrl_() {
  const v = prop_('PORTAL_API_URL');
  if (!v) return DEFAULT_PORTAL_API_URL_;
  if (/^https:\/\/[^\s]+$/i.test(v) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(v) && /^true$/i.test(prop_('DEV_ALLOW_HTTP_LOCALHOST'))) return v;
  throw httpError_(503, 'PORTAL_API_URL in Script Properties must be the portal web app address (https://…/exec).', 'SETUP_REQUIRED');
}

/** Asks the portal backend. Returns {role, name} or throws an HttpError. */
function portalWhoIs_(portalToken) {
  let resp;
  try {
    resp = UrlFetchApp.fetch(portalApiUrl_(), {
      method: 'post',
      contentType: 'text/plain;charset=utf-8',
      payload: JSON.stringify({ fn: 'apiInit', args: [portalToken] }),
      muteHttpExceptions: true,
      followRedirects: true,
    });
  } catch (e) {
    if (e && e.status) throw e;
    logEvent_('warn', 'auth', 'Studio portal unreachable', { error: String((e && e.message) || e).slice(0, 200) });
    throw httpError_(502, PORTAL_TIMEOUT_NOTE_, 'PORTAL_UNREACHABLE');
  }
  const code = resp.getResponseCode();
  let j = null;
  try {
    j = JSON.parse(resp.getContentText());
  } catch (e) {
    j = null;
  }
  if (code >= 400 || !j || typeof j !== 'object' || typeof j.ok !== 'boolean') {
    logEvent_('warn', 'auth', 'Studio portal sent an unexpected reply', { code: code });
    throw httpError_(502, 'The studio portal sent an unexpected reply. Please try again in a minute.', 'PORTAL_UNREACHABLE');
  }
  if (!j.ok) {
    const msg = String(j.error || '');
    if (/session|sign in|expired|token|log ?in/i.test(msg)) throw httpError_(401, 'Your studio portal session has ended. Sign in to the portal again.', 'UNAUTHORIZED');
    throw httpError_(502, 'The studio portal could not check your sign-in: ' + msg.slice(0, 200), 'PORTAL_UNREACHABLE');
  }
  const user = j.data && j.data.user;
  if (!user || typeof user !== 'object' || typeof user.role !== 'string') {
    throw httpError_(502, 'The studio portal sent an unexpected reply. Please try again in a minute.', 'PORTAL_UNREACHABLE');
  }
  const em = typeof user.email === 'string' && EMAIL_RE_.test(user.email.trim()) ? user.email.trim().toLowerCase().slice(0, 254) : '';
  return { role: user.role, name: typeof user.name === 'string' ? user.name.slice(0, 80) : '', email: em };
}

function hPortalLogin_(req) {
  const body = requireBody_(req.body);
  const issues = [];
  const portalToken = vStr_(issues, body, 'portalToken', { required: true, max: 512, raw: true, label: 'portalToken' });
  if (portalToken && (portalToken.length < 8 || !/^[\x21-\x7e]+$/.test(portalToken))) issue_(issues, 'portalToken', 'portalToken is not a portal session token');
  finish_(issues);
  // The studio portal's own user list decides who is an admin: no ADMIN_EMAIL / ADMIN_PASSWORD needed here.
  const rk = rateKey_('portal', portalToken);
  if (readCounter_(rk, LOGIN_WINDOW_S_) >= PORTAL_MAX_FAILS_ || readCounter_('portal:all', LOGIN_WINDOW_S_) >= PORTAL_MAX_FAILS_GLOBAL_) {
    throw httpError_(429, 'Too many failed studio sign-ins. Please wait 15 minutes and try again.', 'RATE_LIMITED');
  }
  const ck = 'psso:' + sha256Hex_(portalToken);
  let who = null;
  try {
    const raw = cache_().get(ck);
    who = raw ? JSON.parse(raw) : null;
  } catch (e) {
    who = null;
  }
  if (!who || typeof who.role !== 'string') {
    try {
      who = portalWhoIs_(portalToken);
    } catch (e) {
      if (e && (e.status === 401 || e.status === 403)) {
        bumpCounter_(rk, LOGIN_WINDOW_S_);
        bumpCounter_('portal:all', LOGIN_WINDOW_S_);
      }
      throw e;
    }
    try {
      cache_().put(ck, JSON.stringify(who), PORTAL_SSO_CACHE_S_);
    } catch (e) {
      /* ignore */
    }
  }
  if (who.role !== 'Admin') {
    bumpCounter_(rk, LOGIN_WINDOW_S_);
    bumpCounter_('portal:all', LOGIN_WINDOW_S_);
    logEvent_('warn', 'auth', 'Studio portal sign-in refused (role)', { role: String(who.role).slice(0, 30) });
    throw httpError_(403, 'Only studio admins can open the website screens.', 'FORBIDDEN');
  }
  return { status: 200, data: issuePortalSession_(portalToken, who) };
}

/**
 * Website session for a portal admin. It follows the portal: the portal is asked again every
 * PORTAL_RECHECK_S_ seconds (requireAdmin_), so removing the Admin role or signing out of the
 * portal ends website access too. A portal outage does not sign anyone out.
 */
function issuePortalSession_(portalToken, who) {
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  const now = Date.now();
  const expiresAt = new Date(now + TOKEN_TTL_S_ * 1000).toISOString();
  const email = who.email || '';
  const session = { kind: 'portal', email: email || 'portal-admin', name: who.name || '', exp: now + TOKEN_TTL_S_ * 1000, pt: portalToken, chk: now + PORTAL_RECHECK_S_ * 1000 };
  cache_().put('tok:' + sha256Hex_(token), JSON.stringify(session), TOKEN_TTL_S_);
  const admin = adminUser_(email, null);
  admin.name = who.name || DEFAULT_ADMIN_NAME_;
  admin.via = 'portal';
  return { token: token, expiresAt: expiresAt, admin: admin };
}

/** Re-checks a portal session with the portal (inside requireAdmin_). Throws 401 when the portal says no. */
function recheckPortalSession_(tok, session) {
  if (Date.now() < (session.chk || 0)) return session;
  let who = null;
  try {
    who = portalWhoIs_(session.pt);
  } catch (e) {
    if (e && (e.status === 401 || e.status === 403)) {
      cache_().remove('tok:' + sha256Hex_(tok));
      throw httpError_(401, 'Your studio portal session has ended. Sign in to the portal again.', 'UNAUTHORIZED');
    }
    return session; // portal unreachable: keep working, ask again next time
  }
  if (who.role !== 'Admin') {
    cache_().remove('tok:' + sha256Hex_(tok));
    throw httpError_(401, 'Only studio admins can open the website screens.', 'UNAUTHORIZED');
  }
  session.chk = Date.now() + PORTAL_RECHECK_S_ * 1000;
  session.name = who.name || session.name;
  if (who.email) session.email = who.email;
  try {
    const left = Math.max(1, Math.floor((session.exp - Date.now()) / 1000));
    cache_().put('tok:' + sha256Hex_(tok), JSON.stringify(session), left);
  } catch (e) {
    /* ignore */
  }
  return session;
}

/** Validates req.token. Returns the admin email or throws 401. */
function requireAdmin_(req) {
  const tok = req.token;
  const unauth = function () {
    return httpError_(401, 'Admin authentication required', 'UNAUTHORIZED');
  };
  if (typeof tok !== 'string' || !/^[a-f0-9]{32,128}$/.test(tok)) throw unauth();
  let session = null;
  try {
    const raw = cache_().get('tok:' + sha256Hex_(tok));
    session = raw ? JSON.parse(raw) : null;
  } catch (e) {
    session = null;
  }
  if (!session || typeof session.exp !== 'number' || session.exp <= Date.now()) throw unauth();
  if (session.kind === 'portal' && typeof session.pt === 'string') {
    session = recheckPortalSession_(tok, session);
    EXEC_.adminEmail = session.email;
    EXEC_.adminName = session.name || '';
    return session.email;
  }
  const cfg = adminConfig_();
  if (!cfg.email || session.cv !== credentialVersion_(cfg)) throw unauth();
  EXEC_.adminEmail = session.email;
  return session.email;
}

/* POST /auth/logout */
function hLogout_(req) {
  if (typeof req.token === 'string' && req.token) {
    try {
      cache_().remove('tok:' + sha256Hex_(req.token));
    } catch (e) {
      /* ignore */
    }
  }
  return { status: 200, data: { ok: true } };
}

/* GET /auth/me */
function hMe_(req) {
  const email = requireAdmin_(req);
  const admin = adminUser_(email, prop_('ADMIN_LAST_LOGIN_AT') || null);
  if (EXEC_.adminName) {
    admin.name = EXEC_.adminName;
    admin.via = 'portal';
  }
  return { status: 200, data: { admin: admin } };
}
