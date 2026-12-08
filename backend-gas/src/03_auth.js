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
  return { status: 200, data: { token: token, expiresAt: expiresAt, admin: adminUser_(cfg.email, lastLoginAt) } };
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
  return { status: 200, data: { admin: adminUser_(email, prop_('ADMIN_LAST_LOGIN_AT') || null) } };
}
