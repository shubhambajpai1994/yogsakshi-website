/* ==========================================================================
 * 01_util.js: errors, validation helpers, ids, IST dates, money, crypto.
 * ========================================================================== */

class HttpError_ extends Error {
  constructor(status, message, code, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function httpError_(status, message, code, details) {
  return new HttpError_(status, message, code, details);
}

function notFound_(what) {
  return new HttpError_(404, (what || 'Item') + ' not found', 'NOT_FOUND');
}

/* ---------------------------------------------------------------- types --- */

function isObj_(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !isDate_(v);
}

function isDate_(v) {
  return Object.prototype.toString.call(v) === '[object Date]';
}

function isValidDate_(v) {
  return isDate_(v) && !isNaN(v.getTime());
}

function hasOwn_(o, k) {
  return o !== null && o !== undefined && Object.prototype.hasOwnProperty.call(o, k);
}

function clone_(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
}

function nowIso_() {
  return new Date().toISOString();
}

/* ---------------------------------------------------------------- ids ----- */

function hexId_(len) {
  let s = '';
  while (s.length < len) s += Utilities.getUuid().replace(/-/g, '');
  return s.slice(0, len).toLowerCase();
}

/** 24 hex chars, same shape as the Mongo ObjectIds of the seeded live data. */
function newId_() {
  return hexId_(24);
}

function randomCode_(len) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const hex = hexId_(len * 2);
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet.charAt(parseInt(hex.substr(i * 2, 2), 16) % alphabet.length);
  return out;
}

/* ---------------------------------------------------------- IST dates ----- */

const IST_OFFSET_MS_ = 330 * 60 * 1000; // India has no DST

function pad2_(n) {
  return (n < 10 ? '0' : '') + n;
}

/** Calendar day in India for a Date / ISO string → "YYYY-MM-DD". */
function istDay_(d) {
  const t = new Date((isDate_(d) ? d.getTime() : new Date(d).getTime()) + IST_OFFSET_MS_);
  return t.getUTCFullYear() + '-' + pad2_(t.getUTCMonth() + 1) + '-' + pad2_(t.getUTCDate());
}

/** "2026-12-07 18:05" in IST. */
function istDateTime_(d) {
  const ms = isDate_(d) ? d.getTime() : new Date(d).getTime();
  if (isNaN(ms)) return '';
  const t = new Date(ms + IST_OFFSET_MS_);
  return istDay_(new Date(ms)) + ' ' + pad2_(t.getUTCHours()) + ':' + pad2_(t.getUTCMinutes());
}

/** UTC ms of 00:00 IST on day "YYYY-MM-DD" (null when invalid). */
function istDayStartMs_(day) {
  const p = parseDay_(day);
  if (!p) return null;
  return Date.UTC(p.y, p.m - 1, p.d) - IST_OFFSET_MS_;
}

function parseDay_(s) {
  const m = typeof s === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(s) : null;
  if (!m) return null;
  const y = +m[1];
  const mo = +m[2];
  const d = +m[3];
  if (mo < 1 || mo > 12 || d < 1) return null;
  const dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  if (d > dim) return null;
  return { y: y, m: mo, d: d };
}

/** day + n calendar months - 1 day (end date of a membership). */
function addMonthsDay_(day, months) {
  const p = parseDay_(day);
  if (!p) return null;
  const targetMonthIndex = p.m - 1 + months;
  const y = p.y + Math.floor(targetMonthIndex / 12);
  const mi = ((targetMonthIndex % 12) + 12) % 12;
  const dim = new Date(Date.UTC(y, mi + 1, 0)).getUTCDate();
  const end = new Date(Date.UTC(y, mi, Math.min(p.d, dim)) - 86400000);
  return end.getUTCFullYear() + '-' + pad2_(end.getUTCMonth() + 1) + '-' + pad2_(end.getUTCDate());
}

function toIso_(v) {
  if (v === null || v === undefined || v === '') return null;
  const d = isDate_(v) ? v : new Date(v);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function ms_(v) {
  if (v === null || v === undefined || v === '') return null;
  const t = isDate_(v) ? v.getTime() : new Date(v).getTime();
  return isNaN(t) ? null : t;
}

/* -------------------------------------------------------------- money ----- */

function groupIndian_(intStr) {
  if (intStr.length <= 3) return intStr;
  const last3 = intStr.slice(-3);
  let rest = intStr.slice(0, -3);
  const parts = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return parts.join(',') + ',' + last3;
}

/** 399900 → "₹3,999" ; 399950 → "₹3,999.50" */
function formatInr_(paise) {
  const p = Math.round(Number(paise) || 0);
  const neg = p < 0;
  const abs = Math.abs(p);
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  return (neg ? '-' : '') + '₹' + groupIndian_(String(rupees)) + (rem ? '.' + pad2_(rem) : '');
}

/** 399900 → "3999.00" (CSV) */
function rupeesStr_(paise) {
  const p = Math.round(Number(paise) || 0);
  return (p / 100).toFixed(2);
}

/* ------------------------------------------------------------- crypto ----- */

function bytesToHex_(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = (bytes[i] + 256) % 256;
    s += (b < 16 ? '0' : '') + b.toString(16);
  }
  return s;
}

function hmacHex_(message, secret) {
  return bytesToHex_(Utilities.computeHmacSha256Signature(message, secret));
}

/** Constant-time string comparison (length is not secret here). */
function safeEqual_(a, b) {
  a = String(a === null || a === undefined ? '' : a);
  b = String(b === null || b === undefined ? '' : b);
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function sha256Hex_(s) {
  return bytesToHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8));
}

/* ------------------------------------------------------------- strings ---- */

function escapeHtml_(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// eslint-disable-next-line no-control-regex
const CONTROL_RE_ = /[\u0000-\u001F\u007F]/g;
// eslint-disable-next-line no-control-regex
const MULTILINE_CONTROL_RE_ = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const EMAIL_RE_ = /^[^\s@<>"(),;:]+@[^\s@<>"(),;:]+\.[^\s@<>"(),;:]+$/;
const PHONE_RE_ = /^[\d\s+\-()]+$/;

function cleanLine_(s) {
  return String(s).replace(CONTROL_RE_, ' ').replace(/\s+/g, ' ').trim();
}

function cleanMultiline_(s) {
  return String(s).replace(/\r\n?/g, '\n').replace(MULTILINE_CONTROL_RE_, '').trim();
}

/* ---------------------------------------------------------- validation ---- */
/*
 * Small hand-rolled validator. Every helper pushes {path, message} into `issues`
 * and returns the cleaned value (or undefined). finish_() throws 400 VALIDATION.
 */

function issue_(issues, path, message) {
  issues.push({ path: path, message: message });
}

function label_(path, opts) {
  return (opts && opts.label) || path;
}

function vStr_(issues, src, key, opts) {
  opts = opts || {};
  const path = (opts.prefix || '') + key;
  const raw = src ? src[key] : undefined;
  if (raw === undefined || raw === null) {
    if (opts.required) issue_(issues, path, label_(path, opts) + ' is required.');
    return opts.def;
  }
  if (typeof raw !== 'string') {
    issue_(issues, path, label_(path, opts) + ' must be text.');
    return opts.def;
  }
  let v = opts.multiline ? cleanMultiline_(raw) : opts.raw ? raw : cleanLine_(raw);
  if (!v) {
    if (opts.required) issue_(issues, path, label_(path, opts) + ' is required.');
    return opts.required ? undefined : '';
  }
  if (opts.min && v.length < opts.min) {
    issue_(issues, path, label_(path, opts) + ' must be at least ' + opts.min + ' characters.');
    return undefined;
  }
  if (opts.max && v.length > opts.max) {
    issue_(issues, path, label_(path, opts) + ' must be ' + opts.max + ' characters or fewer.');
    return undefined;
  }
  if (opts.pattern && !opts.pattern.test(v)) {
    issue_(issues, path, opts.patternMsg || label_(path, opts) + ' is not valid.');
    return undefined;
  }
  return v;
}

function vInt_(issues, src, key, opts) {
  opts = opts || {};
  const path = (opts.prefix || '') + key;
  const raw = src ? src[key] : undefined;
  if (raw === undefined || (raw === null && !opts.nullable)) {
    if (opts.required) issue_(issues, path, label_(path, opts) + ' is required.');
    return opts.def;
  }
  if (raw === null) return null;
  if (typeof raw !== 'number' || !isFinite(raw) || Math.floor(raw) !== raw) {
    issue_(issues, path, label_(path, opts) + ' must be a whole number.');
    return undefined;
  }
  if (opts.min !== undefined && raw < opts.min) {
    issue_(issues, path, label_(path, opts) + ' must be at least ' + opts.min + '.');
    return undefined;
  }
  if (opts.max !== undefined && raw > opts.max) {
    issue_(issues, path, label_(path, opts) + ' must be at most ' + opts.max + '.');
    return undefined;
  }
  return raw;
}

function vNum_(issues, src, key, opts) {
  opts = opts || {};
  const path = (opts.prefix || '') + key;
  const raw = src ? src[key] : undefined;
  if (raw === undefined || raw === null) {
    if (opts.required) issue_(issues, path, label_(path, opts) + ' is required.');
    return raw === null && opts.nullable ? null : opts.def;
  }
  if (typeof raw !== 'number' || !isFinite(raw)) {
    issue_(issues, path, label_(path, opts) + ' must be a number.');
    return undefined;
  }
  if ((opts.min !== undefined && raw < opts.min) || (opts.max !== undefined && raw > opts.max)) {
    issue_(issues, path, label_(path, opts) + ' must be between ' + opts.min + ' and ' + opts.max + '.');
    return undefined;
  }
  return raw;
}

function vBool_(issues, src, key, opts) {
  opts = opts || {};
  const path = (opts.prefix || '') + key;
  const raw = src ? src[key] : undefined;
  if (raw === undefined || raw === null) {
    if (opts.required) issue_(issues, path, label_(path, opts) + ' is required.');
    return opts.def;
  }
  if (typeof raw !== 'boolean') {
    issue_(issues, path, label_(path, opts) + ' must be true or false.');
    return undefined;
  }
  return raw;
}

function vEnum_(issues, src, key, list, opts) {
  opts = opts || {};
  const path = (opts.prefix || '') + key;
  const raw = src ? src[key] : undefined;
  if (raw === undefined || raw === null || raw === '') {
    if (opts.required) issue_(issues, path, label_(path, opts) + ' is required.');
    return opts.def;
  }
  if (typeof raw !== 'string' || list.indexOf(raw) < 0) {
    issue_(issues, path, label_(path, opts) + ' must be one of: ' + list.join(', ') + '.');
    return undefined;
  }
  return raw;
}

/** ISO date-time (or null when nullable). Returns normalised ISO string. */
function vDateTime_(issues, src, key, opts) {
  opts = opts || {};
  const path = (opts.prefix || '') + key;
  const raw = src ? src[key] : undefined;
  if (raw === undefined || raw === null || raw === '') {
    if (opts.required) issue_(issues, path, label_(path, opts) + ' is required.');
    return raw === undefined ? opts.def : null;
  }
  if (typeof raw !== 'string' || raw.length > 40 || !/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    issue_(issues, path, label_(path, opts) + ' must be a date.');
    return undefined;
  }
  const t = new Date(raw);
  if (isNaN(t.getTime())) {
    issue_(issues, path, label_(path, opts) + ' must be a date.');
    return undefined;
  }
  return t.toISOString();
}

/** Site path ("/images/x.png", "/uploads/..") or https URL. */
function isImageRef_(s) {
  if (typeof s !== 'string' || !s || s.length > 2000) return false;
  if (/[\s<>"'`\\]/.test(s)) return false;
  if (s.charAt(0) === '/') return s.charAt(1) !== '/';
  if (/^https:\/\/[A-Za-z0-9.-]+(:\d+)?(\/|$)/.test(s)) return true;
  // Local development only: Script Property DEV_ALLOW_HTTP_LOCALHOST=true (set by dev/server.mjs)
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(s) && /^true$/i.test(prop_('DEV_ALLOW_HTTP_LOCALHOST'));
}

/** '' | "/path" | "https://…" (also "#hash" and "mailto:/tel:" are not allowed). */
function isLink_(s) {
  if (s === '') return true;
  return isImageRef_(s);
}

function vImage_(issues, src, key, opts) {
  opts = opts || {};
  const path = (opts.prefix || '') + key;
  const raw = src ? src[key] : undefined;
  if (raw === undefined || raw === null || raw === '') {
    if (opts.required) issue_(issues, path, label_(path, opts) + ' is required.');
    return opts.required ? undefined : '';
  }
  if (typeof raw !== 'string' || !isImageRef_(raw.trim())) {
    issue_(issues, path, label_(path, opts) + ' must be a site path (/images/…) or an https:// link.');
    return undefined;
  }
  return raw.trim();
}

function vLink_(issues, src, key, opts) {
  opts = opts || {};
  const path = (opts.prefix || '') + key;
  const raw = src ? src[key] : undefined;
  if (raw === undefined || raw === null || raw === '') return '';
  if (typeof raw !== 'string' || !isLink_(raw.trim())) {
    issue_(issues, path, label_(path, opts) + ' must be empty, a site path (/…) or an https:// link.');
    return undefined;
  }
  return raw.trim();
}

function finish_(issues) {
  if (issues.length) {
    throw new HttpError_(400, issues[0].message, 'VALIDATION', issues);
  }
}

function requireBody_(body) {
  if (!isObj_(body)) throw new HttpError_(400, 'Request body must be a JSON object.', 'VALIDATION', [{ path: '', message: 'Request body must be a JSON object.' }]);
  return body;
}

/* --------------------------------------------------------- query params --- */

function qStr_(q, key, max) {
  const v = q ? q[key] : undefined;
  if (v === undefined || v === null) return '';
  const s = String(v).trim();
  return s.length > (max || 200) ? s.slice(0, max || 200) : s;
}

function qInt_(q, key, def, min, max) {
  const v = q ? q[key] : undefined;
  if (v === undefined || v === null || v === '') return def;
  const n = typeof v === 'number' ? v : Number(String(v).trim());
  if (!isFinite(n) || Math.floor(n) !== n) throw httpError_(400, key + ' must be a whole number.', 'VALIDATION', [{ path: key, message: key + ' must be a whole number.' }]);
  return Math.max(min, Math.min(max, n));
}

function qBool_(q, key) {
  const v = q ? q[key] : undefined;
  return v === true || v === 'true' || v === '1' || v === 1;
}

/* ------------------------------------------------------------ paging ------ */

function paginate_(items, page, limit) {
  const start = (page - 1) * limit;
  return { items: items.slice(start, start + limit), total: items.length, page: page, limit: limit };
}

function byCreatedDesc_(a, b) {
  const x = ms_(a.createdAt) || 0;
  const y = ms_(b.createdAt) || 0;
  return y - x;
}
