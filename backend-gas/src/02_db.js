/* ==========================================================================
 * 02_db.js: header-mapped Sheet repository, chunked cache, script lock.
 *
 * - Columns are located by header name (case/space-insensitive), never by
 *   position. Extra owner columns and owner formulas are preserved on update.
 * - Blank rows and rows that do not make sense for a tab are skipped.
 * - All writes must run inside withLock_(); reads outside the lock are
 *   snapshot reads (fine for lists), writes always re-read under the lock.
 * ========================================================================== */

/** Per-execution state (Apps Script starts every request with fresh globals). */
const EXEC_ = { ss: null, sheets: {}, tables: {}, headers: {}, lockDepth: 0, gen: null, tz: null, token: null };

function ss_() {
  if (!EXEC_.ss) {
    EXEC_.ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!EXEC_.ss) throw httpError_(503, 'This script is not attached to a Google Sheet.', 'SETUP_REQUIRED');
  }
  return EXEC_.ss;
}

function sheetTz_() {
  if (!EXEC_.tz) {
    let tz = '';
    try {
      tz = ss_().getSpreadsheetTimeZone();
    } catch (e) {
      tz = '';
    }
    EXEC_.tz = tz || SHEET_TZ_FALLBACK_;
  }
  return EXEC_.tz;
}

function getSheet_(tab, optional) {
  if (EXEC_.sheets[tab]) return EXEC_.sheets[tab];
  const sh = ss_().getSheetByName(tab);
  if (!sh) {
    if (optional) return null;
    throw httpError_(503, 'The website database is not set up yet (missing "' + tab + '" tab). Run setup() in Apps Script.', 'SETUP_REQUIRED');
  }
  EXEC_.sheets[tab] = sh;
  return sh;
}

/** Forget cached reads. With a tab: only that tab's rows (headers only change in ensureFields_). */
function invalidateMemo_(tab) {
  if (tab) {
    delete EXEC_.tables[tab];
  } else {
    EXEC_.tables = {};
    EXEC_.headers = {};
  }
}

/* --------------------------------------------------------- cell codecs ---- */

const NUMERIC_LIKE_RE_ = /^\s*[+-]?(\d[\d,]*(\.\d*)?|\.\d+)(e[+-]?\d+)?\s*%?\s*$/i;
const DATE_LIKE_RE_ = /^\s*\d{1,4}[-/.]\d{1,2}([-/.]\d{1,4})?/;
const TIME_LIKE_RE_ = /^\s*\d{1,2}:\d{2}/;

/**
 * true when Google Sheets would NOT store the string literally: formulas (= + - @),
 * numbers, dates, times, booleans, currency. Such values get a leading apostrophe,
 * which also neutralises formula injection.
 */
function needsEscape_(s) {
  return (
    /^[=+\-@'\t\r]/.test(s) ||
    NUMERIC_LIKE_RE_.test(s) ||
    DATE_LIKE_RE_.test(s) ||
    TIME_LIKE_RE_.test(s) ||
    /^\s*(true|false)\s*$/i.test(s) ||
    /^\s*[$₹€£]\s*\d/.test(s)
  );
}

function toCellStr_(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (s === '') return '';
  if (s.length > CELL_MAX_CHARS_ - 1) s = s.slice(0, CELL_MAX_CHARS_ - 1);
  return needsEscape_(s) ? "'" + s : s;
}

function unescapeStr_(s) {
  if (s.charAt(0) === "'" && needsEscape_(s.slice(1))) return s.slice(1);
  return s;
}

function cellToValue_(v, type) {
  const empty = v === null || v === undefined || v === '';
  switch (type) {
    case 'i':
    case 'n': {
      if (empty || typeof v === 'boolean' || isDate_(v)) return null;
      let n = v;
      if (typeof v === 'string') {
        const s = unescapeStr_(v).replace(/[,\s₹]/g, '');
        if (!s) return null;
        n = Number(s);
      }
      if (typeof n !== 'number' || !isFinite(n)) return null;
      return type === 'i' ? Math.round(n) : n;
    }
    case 'b':
      if (typeof v === 'boolean') return v;
      if (typeof v === 'number') return v !== 0;
      if (typeof v === 'string') return /^\s*(true|yes|y|1)\s*$/i.test(unescapeStr_(v));
      return false;
    case 't':
      if (empty) return null;
      if (isDate_(v)) return isNaN(v.getTime()) ? null : v.toISOString();
      if (typeof v === 'string') {
        const s = unescapeStr_(v).trim();
        if (parseDay_(s)) return new Date(istDayStartMs_(s)).toISOString(); // a plain day typed by the owner = IST midnight
        return toIso_(s);
      }
      return null;
    case 'd':
      if (empty) return '';
      if (isDate_(v)) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, sheetTz_(), 'yyyy-MM-dd');
      if (typeof v === 'string') {
        const s = unescapeStr_(v).trim();
        return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : s;
      }
      return String(v);
    case 'h':
      if (empty) return '';
      if (isDate_(v)) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, sheetTz_(), 'h:mm a');
      return typeof v === 'string' ? unescapeStr_(v).trim() : String(v);
    case 'j':
      if (empty) return null;
      if (typeof v !== 'string') return null;
      try {
        return JSON.parse(unescapeStr_(v));
      } catch (e) {
        return null;
      }
    case 'l': {
      if (empty) return [];
      if (typeof v !== 'string') return [String(v)];
      const s = unescapeStr_(v).trim();
      if (s.charAt(0) === '[') {
        try {
          const arr = JSON.parse(s);
          if (Array.isArray(arr)) return arr.map(String);
        } catch (e) {
          /* fall through */
        }
      }
      return s.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    }
    default: // 's'
      if (empty) return '';
      if (isDate_(v)) return isNaN(v.getTime()) ? '' : v.toISOString();
      if (typeof v === 'string') return unescapeStr_(v);
      return String(v);
  }
}

function valueToCell_(v, type) {
  switch (type) {
    case 'i':
    case 'n':
      return typeof v === 'number' && isFinite(v) ? v : '';
    case 'b':
      return v === true;
    case 'j': {
      if (v === null || v === undefined) return '';
      const s = JSON.stringify(v);
      if (s.length > CELL_MAX_CHARS_ - 2) throw httpError_(400, 'This content is too large to save. Please shorten it.', 'VALIDATION');
      return toCellStr_(s);
    }
    case 'l':
      return toCellStr_(Array.isArray(v) ? v.join(', ') : v);
    case 't':
      return toCellStr_(v ? toIso_(v) : '');
    default:
      return toCellStr_(v);
  }
}

/* ------------------------------------------------------------- headers ---- */

function normHeader_(h) {
  return String(h === null || h === undefined ? '' : h).trim().toLowerCase().replace(/[\s_\-.]+/g, '');
}

function tabTypes_(tab) {
  const out = {};
  TABS_[tab].cols.forEach(function (c) { out[c[0]] = c[1]; });
  return out;
}

/** Map our field names onto the sheet's header row. */
function headerInfoFromRow_(tab, headerRow) {
  const byNorm = {};
  TABS_[tab].cols.forEach(function (c) { byNorm[normHeader_(c[0])] = c[0]; });
  const fieldToCol = {};
  let width = 0;
  for (let i = 0; i < headerRow.length; i++) {
    const raw = headerRow[i];
    if (raw !== '' && raw !== null && raw !== undefined) width = i + 1;
    const f = byNorm[normHeader_(raw)];
    if (f && fieldToCol[f] === undefined) fieldToCol[f] = i;
  }
  return { fieldToCol: fieldToCol, width: width };
}

function readHeaderInfo_(tab) {
  if (EXEC_.headers[tab]) return EXEC_.headers[tab];
  const sh = getSheet_(tab);
  const lastCol = sh.getLastColumn();
  const row = lastCol > 0 ? sh.getRange(1, 1, 1, lastCol).getValues()[0] : [];
  const info = headerInfoFromRow_(tab, row);
  EXEC_.headers[tab] = info;
  return info;
}

function colLetter_(n) {
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/**
 * Adds any of our columns that are missing from the header row (at the end, so the
 * owner's own order is kept). Must run inside the lock (or from setup()).
 */
function ensureFields_(tab) {
  const sh = getSheet_(tab);
  const info = readHeaderInfo_(tab);
  const missing = TABS_[tab].cols.filter(function (c) { return info.fieldToCol[c[0]] === undefined; });
  if (!missing.length) return info;
  const start = info.width + 1;
  const needed = info.width + missing.length;
  const maxCols = sh.getMaxColumns();
  if (maxCols < needed) sh.insertColumnsAfter(maxCols, needed - maxCols);
  sh.getRange(1, start, 1, missing.length).setValues([missing.map(function (c) { return c[0]; })]);
  missing.forEach(function (c, i) {
    if (c[1] !== 'i' && c[1] !== 'n' && c[1] !== 'b') {
      const L = colLetter_(start + i);
      sh.getRange(L + ':' + L).setNumberFormat('@');
    }
  });
  delete EXEC_.headers[tab];
  invalidateMemo_(tab);
  return readHeaderInfo_(tab);
}

/* -------------------------------------------------------------- tables ---- */

function rowIsBlank_(values) {
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v !== '' && v !== null && v !== undefined && !(typeof v === 'string' && !v.trim())) return false;
  }
  return true;
}

function recFromValues_(tab, info, values) {
  const types = tabTypes_(tab);
  const rec = {};
  Object.keys(types).forEach(function (f) {
    const c = info.fieldToCol[f];
    rec[f] = cellToValue_(c === undefined ? '' : values[c], types[f]);
  });
  return rec;
}

/** Garbage-row filter per tab: rows the owner added that cannot be used are skipped. */
function rowUsable_(tab, r) {
  switch (tab) {
    case 'Testimonials':
      return !!(r.text && r.author);
    case 'Faqs':
      return !!(r.question && r.answer);
    case 'Blog':
      return !!r.title;
    case 'Instagram':
      return !!(r.url && r.image);
    case 'Coupons':
      return !!r.code && (r.type === 'percent' || r.type === 'flat') && typeof r.value === 'number' && r.value > 0;
    case 'Schedule':
      return !!r.time;
    case 'Pricing':
      return PLAN_IDS_.indexOf(r.planId || r.id) >= 0 && typeof r.amountPaise === 'number' && r.amountPaise >= MIN_ORDER_PAISE_;
    case 'PageContent':
      return CONTENT_PAGE_KEYS_.indexOf(r.id) >= 0;
    case 'Settings':
      return !!r.key;
    case 'Bookings':
      return !!(r.id || r.razorpayPaymentId);
    case 'Orders':
      return typeof r.id === 'string' && r.id.indexOf('order_') === 0;
    case 'Enquiries':
      return !!(r.name || r.message);
    case 'ContentHistory':
      return !!(r.id && r.entity);
    default:
      return true;
  }
}

/**
 * Reads a whole tab with ONE getValues() call.
 * → { tab, info, rows: [{rowNum, values, rec}], lastRow }
 */
function readTable_(tab, fresh) {
  if (!fresh && EXEC_.tables[tab]) return EXEC_.tables[tab];
  const sh = getSheet_(tab);
  const all = sh.getDataRange().getValues();
  const info = headerInfoFromRow_(tab, all.length ? all[0] : []);
  EXEC_.headers[tab] = info;
  const key = TABS_[tab].key;
  const rows = [];
  for (let i = 1; i < all.length; i++) {
    const values = all[i];
    if (rowIsBlank_(values)) continue;
    const rec = recFromValues_(tab, info, values);
    if (!rowUsable_(tab, rec)) continue;
    rows.push({ rowNum: i + 1, values: values, rec: rec });
  }
  const table = { tab: tab, info: info, rows: rows, lastRow: all.length };
  EXEC_.tables[tab] = table;
  return table;
}

/** Rows of a tab as plain records. Rows without an id get one (written back when possible). */
function listRecords_(tab) {
  let table = readTable_(tab);
  const key = TABS_[tab].key;
  if (key && table.rows.some(function (r) { return !r.rec[key]; })) {
    const done = tryWithLock_(function () {
      const t = readTable_(tab, true);
      assignMissingIds_(t);
      return true;
    }, 3000);
    table = readTable_(tab, !done.ok);
    table.rows.forEach(function (r) {
      if (!r.rec[key]) r.rec[key] = 'row-' + r.rowNum;
    });
  }
  return table.rows.map(function (r) { return r.rec; });
}

/** Writes new ids into rows the owner added by hand (single column write). Inside the lock. */
function assignMissingIds_(table) {
  const key = TABS_[table.tab].key;
  const missing = table.rows.filter(function (r) { return !r.rec[key]; });
  if (!missing.length) return;
  const info = ensureFields_(table.tab);
  const col = info.fieldToCol[key];
  const sh = getSheet_(table.tab);
  const first = missing[0].rowNum;
  const last = missing[missing.length - 1].rowNum;
  const current = sh.getRange(first, col + 1, last - first + 1, 1).getValues();
  missing.forEach(function (r) {
    const id = newId_();
    current[r.rowNum - first][0] = toCellStr_(id);
    r.rec[key] = id;
  });
  sh.getRange(first, col + 1, last - first + 1, 1).setValues(current);
  invalidateMemo_(table.tab);
}

function findRow_(table, id) {
  const key = TABS_[table.tab].key;
  for (let i = 0; i < table.rows.length; i++) {
    const r = table.rows[i];
    if (r.rec[key] === id || (!r.rec[key] && 'row-' + r.rowNum === id)) return r;
  }
  return null;
}

/**
 * Fast lookup: reads only the header row and one column, then the matching row.
 * Returns {rowNum, values, rec} or null.
 */
function findRowByField_(tab, field, value) {
  if (value === null || value === undefined || value === '') return null;
  const sh = getSheet_(tab);
  const info = readHeaderInfo_(tab);
  const col = info.fieldToCol[field];
  const lastRow = sh.getLastRow();
  if (col === undefined || lastRow < 2) return null;
  const colValues = sh.getRange(2, col + 1, lastRow - 1, 1).getValues();
  const type = tabTypes_(tab)[field];
  for (let i = colValues.length - 1; i >= 0; i--) {
    if (cellToValue_(colValues[i][0], type) === value) {
      const rowNum = i + 2;
      const width = Math.max(info.width, 1);
      const values = sh.getRange(rowNum, 1, 1, width).getValues()[0];
      const rec = recFromValues_(tab, info, values);
      if (!rowUsable_(tab, rec)) continue;
      return { rowNum: rowNum, values: values, rec: rec };
    }
  }
  return null;
}

/** Build a full row array from a record, keeping unknown columns from `base`. */
function buildRow_(tab, info, rec, base) {
  const types = tabTypes_(tab);
  const width = info.width;
  const out = new Array(width);
  for (let i = 0; i < width; i++) out[i] = base && i < base.length ? base[i] : '';
  Object.keys(types).forEach(function (f) {
    const c = info.fieldToCol[f];
    if (c !== undefined && hasOwn_(rec, f)) out[c] = valueToCell_(rec[f], types[f]);
  });
  return out;
}

/** Append a record (inside the lock). */
function appendRecord_(tab, rec) {
  const info = ensureFields_(tab);
  getSheet_(tab).appendRow(buildRow_(tab, info, rec, null));
  invalidateMemo_(tab);
  return rec;
}

/** Write one of our cells in a known row (inside the lock). Checks the row still holds `id`. */
function setCellIfRow_(tab, rowNum, id, field, value) {
  const info = readHeaderInfo_(tab);
  const key = TABS_[tab].key;
  const sh = getSheet_(tab);
  if (!rowNum || rowNum > sh.getLastRow() || info.fieldToCol[field] === undefined) return false;
  const cur = cellToValue_(sh.getRange(rowNum, info.fieldToCol[key] + 1).getValue(), 's');
  if (cur !== id) return false;
  sh.getRange(rowNum, info.fieldToCol[field] + 1).setValue(valueToCell_(value, tabTypes_(tab)[field]));
  invalidateMemo_(tab);
  return true;
}

/** Append many records with ONE setValues (inside the lock). */
function appendRecords_(tab, recs) {
  if (!recs.length) return;
  const info = ensureFields_(tab);
  const sh = getSheet_(tab);
  const rows = recs.map(function (r) { return buildRow_(tab, info, r, null); });
  const start = sh.getLastRow() + 1;
  const needRows = start + rows.length - 1;
  const maxRows = sh.getMaxRows();
  if (needRows > maxRows) sh.insertRowsAfter(maxRows, needRows - maxRows);
  sh.getRange(start, 1, rows.length, info.width).setValues(rows);
  invalidateMemo_(tab);
}

/**
 * Update one row in place (inside the lock). Unknown columns and owner formulas
 * in the row are preserved.
 */
function updateRow_(tab, row, patch) {
  const info = ensureFields_(tab);
  const sh = getSheet_(tab);
  const range = sh.getRange(row.rowNum, 1, 1, info.width);
  const values = range.getValues()[0];
  const formulas = range.getFormulas()[0];
  const ours = {};
  Object.keys(info.fieldToCol).forEach(function (f) { ours[info.fieldToCol[f]] = true; });
  for (let i = 0; i < values.length; i++) {
    if (!ours[i] && formulas[i]) values[i] = formulas[i];
  }
  const next = {};
  Object.keys(row.rec).forEach(function (k) { next[k] = row.rec[k]; });
  Object.keys(patch).forEach(function (k) { next[k] = patch[k]; });
  const out = buildRow_(tab, info, patch, values);
  range.setValues([out]);
  invalidateMemo_(tab);
  row.rec = next;
  return next;
}

/** Delete rows (inside the lock), bottom-up so row numbers stay valid. */
function deleteRows_(tab, rowNums) {
  const sh = getSheet_(tab);
  rowNums.slice().sort(function (a, b) { return b - a; }).forEach(function (n) { sh.deleteRow(n); });
  invalidateMemo_(tab);
}

/**
 * Rewrite one column for many rows with ONE setValues (inside the lock).
 * `valuesByRow` maps rowNum → new value.
 */
function writeColumn_(tab, field, valuesByRow) {
  const info = ensureFields_(tab);
  const col = info.fieldToCol[field];
  const sh = getSheet_(tab);
  const rowNums = Object.keys(valuesByRow).map(Number);
  if (!rowNums.length) return;
  const first = Math.min.apply(null, rowNums);
  const last = Math.max.apply(null, rowNums);
  const range = sh.getRange(first, col + 1, last - first + 1, 1);
  const current = range.getValues();
  const formulas = range.getFormulas();
  const type = tabTypes_(tab)[field];
  for (let i = 0; i < current.length; i++) {
    const rn = first + i;
    if (hasOwn_(valuesByRow, rn)) current[i][0] = valueToCell_(valuesByRow[rn], type);
    else if (formulas[i][0]) current[i][0] = formulas[i][0];
  }
  range.setValues(current);
  invalidateMemo_(tab);
}

/* --------------------------------------------------------------- lock ----- */

function withLock_(fn, waitMs) {
  if (EXEC_.lockDepth > 0) {
    EXEC_.lockDepth++;
    try {
      return fn();
    } finally {
      EXEC_.lockDepth--;
    }
  }
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(waitMs || LOCK_WAIT_MS_);
  } catch (e) {
    throw httpError_(503, 'The server is busy right now. Please try again in a moment.', 'BUSY');
  }
  EXEC_.lockDepth = 1;
  EXEC_.tables = {}; // re-read rows under the lock (headers stay memoised)
  try {
    return fn();
  } finally {
    try {
      SpreadsheetApp.flush();
    } catch (e) {
      /* ignore */
    }
    EXEC_.lockDepth = 0;
    EXEC_.tables = {};
    lock.releaseLock();
  }
}

/** Like withLock_ but never throws BUSY: → {ok:true, value} | {ok:false}. */
function tryWithLock_(fn, waitMs) {
  if (EXEC_.lockDepth > 0) return { ok: true, value: withLock_(fn) };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(waitMs || 1000)) return { ok: false };
  EXEC_.lockDepth = 1;
  EXEC_.tables = {};
  try {
    return { ok: true, value: fn() };
  } finally {
    try {
      SpreadsheetApp.flush();
    } catch (e) {
      /* ignore */
    }
    EXEC_.lockDepth = 0;
    EXEC_.tables = {};
    lock.releaseLock();
  }
}

function assertLocked_() {
  if (EXEC_.lockDepth < 1) throw new Error('internal: write outside the lock');
}

/* -------------------------------------------------------------- cache ----- */

const CACHE_CHUNK_CHARS_ = 30000; // ≤ 90 KB even for 3-byte UTF-8 chars (limit is 100 KB per value)
const CACHE_MAX_CHARS_ = 2000000;

function cache_() {
  return CacheService.getScriptCache();
}

function cacheGetJson_(key) {
  try {
    const c = cache_();
    const head = c.get(key);
    if (head === null || head === undefined) return null;
    let s = head;
    const m = /^chunks:(\d+):/.exec(head);
    if (m) {
      const n = +m[1];
      const keys = [];
      for (let i = 0; i < n; i++) keys.push(key + '#' + i);
      const parts = c.getAll(keys);
      s = '';
      for (let i = 0; i < n; i++) {
        const p = parts[keys[i]];
        if (p === null || p === undefined) return null;
        s += p;
      }
      if (s.length !== +head.split(':')[2]) return null;
    }
    return JSON.parse(s);
  } catch (e) {
    return null;
  }
}

function cachePutJson_(key, value, ttlSec) {
  try {
    const s = JSON.stringify(value);
    if (s.length > CACHE_MAX_CHARS_) return false;
    const c = cache_();
    const ttl = Math.min(ttlSec || CONTENT_TTL_S_, 21600);
    if (s.length <= CACHE_CHUNK_CHARS_) {
      c.put(key, s, ttl);
      return true;
    }
    const parts = {};
    let n = 0;
    for (let i = 0; i < s.length; i += CACHE_CHUNK_CHARS_) parts[key + '#' + n++] = s.slice(i, i + CACHE_CHUNK_CHARS_);
    c.putAll(parts, ttl);
    c.put(key, 'chunks:' + n + ':' + s.length, ttl);
    return true;
  } catch (e) {
    return false;
  }
}

function contentGen_() {
  if (EXEC_.gen) return EXEC_.gen;
  let g = null;
  try {
    g = cache_().get('gen:content');
    if (!g) {
      g = hexId_(10);
      cache_().put('gen:content', g, 21600);
    }
  } catch (e) {
    g = 'nocache' + hexId_(6);
  }
  EXEC_.gen = g;
  return g;
}

/** Invalidate every cached public read (after any content write, or by the owner). */
function bumpContentGen_() {
  EXEC_.gen = null;
  try {
    cache_().put('gen:content', hexId_(10), 21600);
  } catch (e) {
    /* ignore */
  }
}

/** Cache a derived public value under the current content generation. */
function cachedContent_(name, builder) {
  const key = 'cc:' + name + ':' + contentGen_();
  const hit = cacheGetJson_(key);
  if (hit !== null) return hit;
  const v = builder();
  cachePutJson_(key, v, CONTENT_TTL_S_);
  return v;
}

/* ---------------------------------------------------------------- log ----- */

function logEvent_(level, kind, message, details) {
  try {
    let d = '';
    if (details !== undefined && details !== null) {
      d = typeof details === 'string' ? details : JSON.stringify(details);
      if (d.length > 5000) d = d.slice(0, 5000) + '…';
    }
    try {
      console.log('[' + level + '] ' + kind + ': ' + message + (d ? ' ' + d : ''));
    } catch (e) {
      /* ignore */
    }
    const sh = getSheet_('Log', true);
    if (!sh) return;
    const info = readHeaderInfo_('Log');
    if (!info.width) return;
    sh.appendRow(buildRow_('Log', info, {
      createdAt: nowIso_(),
      level: level,
      kind: kind,
      message: String(message || '').slice(0, 1000),
      details: d,
    }, null));
    const last = sh.getLastRow();
    if (last > LOG_MAX_ROWS_ + 51) {
      tryWithLock_(function () {
        const l = sh.getLastRow();
        const excess = l - 1 - LOG_MAX_ROWS_;
        if (excess > 0) sh.deleteRows(2, excess);
      }, 500);
    }
  } catch (e) {
    /* logging must never break a request */
  }
}
