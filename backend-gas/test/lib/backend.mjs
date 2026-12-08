/**
 * In-memory "Google" for the Apps Script bundle: Spreadsheet, CacheService,
 * PropertiesService, LockService, MailApp, DriveApp, ScriptApp triggers,
 * UrlFetchApp routing, Session. Lives in the host (Node main thread).
 *
 * The bundle talks to it only through `handle(op, args, execId)` (sync) or
 * `handleAsync` (lock waits), with Dates encoded as {__d: ms} on the wire.
 *
 * Faithfulness notes (things that surface real bugs):
 *  - 2D arrays, 1-based rows/cols, range bounds and setValues shape checks
 *  - input parsing like the Sheets UI/API: "=…" formulas, numbers, dates, times,
 *    TRUE/FALSE are converted unless the column is plain text (@) or the value
 *    starts with an apostrophe (which is stripped)
 *  - 50,000 chars per cell, 10,000,000 cells per spreadsheet
 *  - cache: 100 KB per value, 250-char keys, TTL ≤ 21600 s; properties: 9 KB/value
 *  - script lock with real contention (FIFO waiters, timeouts) in async mode
 */
import { createHash, createHmac, randomUUID } from 'node:crypto';

export const enc = (v) => {
  if (v instanceof Date || Object.prototype.toString.call(v) === '[object Date]') return { __d: v.getTime() };
  if (Array.isArray(v)) return v.map(enc);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v)) o[k] = enc(v[k]);
    return o;
  }
  return v;
};
export const dec = (v) => {
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === 'object') {
    if (typeof v.__d === 'number' && Object.keys(v).length === 1) return new Date(v.__d);
    const o = {};
    for (const k of Object.keys(v)) o[k] = dec(v[k]);
    return o;
  }
  return v;
};

/* ---------------------------------------------------------- time zones ---- */

const dtfCache = new Map();
function dtf(tz) {
  if (!dtfCache.has(tz)) {
    dtfCache.set(
      tz,
      new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short',
      }),
    );
  }
  return dtfCache.get(tz);
}
export function zonedParts(ms, tz) {
  const p = {};
  for (const { type, value } of dtf(tz).formatToParts(new Date(ms))) p[type] = value;
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, s: +p.second, wd: p.weekday, ms: ((ms % 1000) + 1000) % 1000 };
}
function tzOffset(ms, tz) {
  const p = zonedParts(ms, tz);
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000;
}
export function zonedToUtc(y, mo, d, h, mi, s, tz) {
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  let t = guess - tzOffset(guess, tz);
  const off2 = tzOffset(t, tz);
  if (guess - off2 !== t) t = guess - off2;
  return t;
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** java.text.SimpleDateFormat subset used by Utilities.formatDate */
export function formatDate(date, tz, pattern) {
  const ms = date.getTime();
  if (Number.isNaN(ms)) throw new Error('Invalid argument: date');
  const p = zonedParts(ms, tz);
  const pad = (n, w) => String(n).padStart(w, '0');
  let out = '';
  for (let i = 0; i < pattern.length; ) {
    const ch = pattern[i];
    if (ch === "'") {
      const j = pattern.indexOf("'", i + 1);
      out += pattern.slice(i + 1, j < 0 ? pattern.length : j);
      i = j < 0 ? pattern.length : j + 1;
      continue;
    }
    if (!/[A-Za-z]/.test(ch)) {
      out += ch;
      i++;
      continue;
    }
    let n = 1;
    while (pattern[i + n] === ch) n++;
    i += n;
    switch (ch) {
      case 'y': out += n === 2 ? pad(p.y % 100, 2) : pad(p.y, n); break;
      case 'M': out += n >= 4 ? MONTHS[p.mo - 1] : n === 3 ? MONTHS[p.mo - 1].slice(0, 3) : pad(p.mo, n); break;
      case 'd': out += pad(p.d, n); break;
      case 'H': out += pad(p.h, n); break;
      case 'h': out += pad(p.h % 12 === 0 ? 12 : p.h % 12, n); break;
      case 'm': out += pad(p.mi, n); break;
      case 's': out += pad(p.s, n); break;
      case 'S': out += pad(p.ms, 3).slice(0, n); break;
      case 'a': out += p.h < 12 ? 'AM' : 'PM'; break;
      case 'E': out += n >= 4 ? { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }[p.wd] : p.wd; break;
      case 'Z': {
        const off = tzOffset(ms, tz) / 60000;
        out += (off < 0 ? '-' : '+') + pad(Math.floor(Math.abs(off) / 60), 2) + pad(Math.abs(off) % 60, 2);
        break;
      }
      default: throw new Error('Unsupported date pattern letter: ' + ch);
    }
  }
  return out;
}

/* ------------------------------------------------------------ sheets ------ */

const CELL_LIMIT = 50000;
const SS_CELL_LIMIT = 10_000_000;
const NUM_RE = /^\s*([+-]?)(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?([eE][+-]?\d+)?\s*(%?)\s*$/;

class SheetModel {
  constructor(name, maxRows = 1000, maxCols = 26) {
    this.name = name;
    this.id = Math.floor(Math.random() * 2 ** 30);
    this.maxRows = maxRows;
    this.maxCols = maxCols;
    this.values = []; // rows (0-based) → array of values (length maxCols)
    this.formulas = []; // rows → array | undefined
    this.colFormats = {}; // 0-based col → '@'
    this.frozen = 0;
  }
  ensureRow(r) {
    while (this.values.length <= r) {
      this.values.push(new Array(this.maxCols).fill(''));
      this.formulas.push(undefined);
    }
  }
  lastRow() {
    for (let r = this.values.length - 1; r >= 0; r--) {
      const row = this.values[r];
      if (row.some((v) => v !== '') || (this.formulas[r] && this.formulas[r].some(Boolean))) return r + 1;
    }
    return 0;
  }
  lastCol() {
    let last = 0;
    for (let r = 0; r < this.values.length; r++) {
      const row = this.values[r];
      for (let c = row.length - 1; c >= last; c--) {
        if (row[c] !== '') {
          last = c + 1;
          break;
        }
      }
    }
    return last;
  }
}

export class GoogleBackend {
  constructor(opts = {}) {
    this.tz = opts.tz || 'Asia/Kolkata';
    this.ssName = opts.ssName || 'Yog Sakshi Website';
    this.ssId = '1fqLmxQe4wbIJcfWIyHixIZ_g4PTgB4w8r2KYO4TfHSQ';
    this.sheets = [new SheetModel('Sheet1')];
    this.cache = new Map();
    this.cacheDisabled = false;
    this.props = new Map(Object.entries(opts.props || {}));
    this.lock = { holder: null, queue: [] };
    this.mail = [];
    this.mailQuota = opts.mailQuota ?? 100;
    this.drive = { folders: new Map(), files: new Map() };
    this.triggers = [];
    this.clockOffset = 0;
    this.fetchRoutes = []; // [{test(url), handle(req)}]
    this.fetchLog = [];
    this.logs = [];
    this.user = opts.user || 'owner@example.com';
    this.latency = opts.latency || null; // async mode: () => ms
    this.callCounts = new Map(); // execId → {total, sheet}
    this.verbose = !!opts.verbose;
    this.onSheetWrite = null;
  }

  now() {
    return Date.now() + this.clockOffset;
  }
  advance(ms) {
    this.clockOffset += ms;
  }

  /* -------------------------------------------------------- utilities ---- */
  sheet(name) {
    return this.sheets.find((s) => s.name === name) || null;
  }
  mustSheet(name) {
    const s = this.sheet(name);
    if (!s) throw new Error('Sheet ' + name + ' not found (it may have been deleted)');
    return s;
  }
  totalCells() {
    return this.sheets.reduce((n, s) => n + s.maxRows * s.maxCols, 0);
  }
  checkRange(s, r, c, nr, nc) {
    if (!Number.isInteger(r) || !Number.isInteger(c) || !Number.isInteger(nr) || !Number.isInteger(nc)) throw new Error('Invalid argument: range coordinates must be integers');
    if (nr < 1) throw new Error('The number of rows in the range must be at least 1.');
    if (nc < 1) throw new Error('The number of columns in the range must be at least 1.');
    if (r < 1 || c < 1 || r + nr - 1 > s.maxRows || c + nc - 1 > s.maxCols) throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
  }
  /** Parse one value the way Sheets does on input. Returns {v, f}. */
  parseInput(raw, s, col) {
    if (raw === null || raw === undefined) return { v: '', f: undefined };
    if (raw instanceof Date) {
      if (Number.isNaN(raw.getTime())) return { v: '#NUM!', f: undefined };
      return { v: new Date(raw.getTime()), f: undefined };
    }
    if (typeof raw === 'number') return { v: Number.isFinite(raw) ? raw : '#NUM!', f: undefined };
    if (typeof raw === 'boolean') return { v: raw, f: undefined };
    if (typeof raw === 'object') return { v: String(raw), f: undefined }; // Java toString-ish
    let str = String(raw);
    if (str.length > CELL_LIMIT) throw new Error('Your input contains more than the maximum of 50000 characters in a single cell.');
    if (str === '') return { v: '', f: undefined };
    if (str[0] === "'") return { v: str.slice(1), f: undefined };
    if (s.colFormats[col] === '@') return { v: str, f: undefined };
    if (str[0] === '=') return { v: '#ERROR!', f: str };
    const m = NUM_RE.exec(str);
    if (m && (m[2] || m[4])) {
      let n = Number((m[1] || '') + (m[2] || '0').replace(/,/g, '') + (m[4] || '') + (m[5] || ''));
      if (m[6]) n /= 100;
      return { v: n, f: undefined };
    }
    if (/^[+-]/.test(str)) return { v: '#ERROR!', f: '=' + str.slice(1) };
    if (/^\s*(true|false)\s*$/i.test(str)) return { v: /true/i.test(str), f: undefined };
    let dm = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(str);
    if (dm) return { v: new Date(zonedToUtc(+dm[1], +dm[2], +dm[3], 0, 0, 0, this.tz)), f: undefined };
    dm = /^\s*(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?\s*$/.exec(str);
    if (dm) {
      // Sheets drops the zone and milliseconds and reads the wall time in the sheet's zone
      return { v: new Date(zonedToUtc(+dm[1], +dm[2], +dm[3], +dm[4], +dm[5], +(dm[6] || 0), this.tz)), f: undefined };
    }
    const tm = /^\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?\s*$/i.exec(str);
    if (tm) {
      let h = +tm[1];
      if (tm[4]) h = (h % 12) + (/pm/i.test(tm[4]) ? 12 : 0);
      if (h < 24 && +tm[2] < 60) return { v: new Date(zonedToUtc(1899, 12, 30, h, +tm[2], +(tm[3] || 0), this.tz)), f: undefined };
    }
    return { v: str, f: undefined };
  }
  writeCell(s, r0, c0, raw) {
    s.ensureRow(r0);
    const { v, f } = this.parseInput(raw, s, c0);
    s.values[r0][c0] = v;
    if (f) {
      if (!s.formulas[r0]) s.formulas[r0] = new Array(s.maxCols).fill('');
      s.formulas[r0][c0] = f;
    } else if (s.formulas[r0]) s.formulas[r0][c0] = '';
  }
  readCell(s, r0, c0) {
    const row = s.values[r0];
    const v = row ? row[c0] : '';
    return v instanceof Date ? new Date(v.getTime()) : v === undefined ? '' : v;
  }

  /* ---------------------------------------------------------- dispatch --- */
  count(execId, op) {
    if (execId === undefined || execId === null) return;
    let c = this.callCounts.get(execId);
    if (!c) this.callCounts.set(execId, (c = { total: 0, sheet: 0, ops: {} }));
    c.total++;
    if (op.startsWith('ss.') || op.startsWith('sh.') || op.startsWith('rg.')) c.sheet++;
    c.ops[op] = (c.ops[op] || 0) + 1;
  }

  /** Synchronous op (direct mode, or async mode for everything except lock waits). */
  handle(op, encArgs, execId) {
    this.count(execId, op);
    try {
      return { ok: enc(this.dispatch(op, dec(encArgs || {}), execId)) };
    } catch (e) {
      return { err: e && e.message ? e.message : String(e) };
    }
  }

  /** Async op (worker mode): lock waits really wait. */
  async handleAsync(op, encArgs, execId) {
    if (this.latency && (op.startsWith('rg.') || op.startsWith('sh.'))) {
      const ms = this.latency();
      if (ms > 0) await new Promise((r) => setTimeout(r, ms));
    }
    if (op === 'lock.acquire') {
      this.count(execId, op);
      const a = encArgs;
      try {
        return { ok: await this.acquireAsync(execId, a.timeoutMs) };
      } catch (e) {
        return { err: e.message };
      }
    }
    if (op === 'util.sleep') {
      this.count(execId, op);
      await new Promise((r) => setTimeout(r, Math.min(encArgs.ms, 50)));
      return { ok: null };
    }
    return this.handle(op, encArgs, execId);
  }

  acquireSync(execId) {
    if (this.lock.holder === null || this.lock.holder === execId) {
      this.lock.holder = execId;
      return true;
    }
    return false;
  }
  acquireAsync(execId, timeoutMs) {
    if (this.acquireSync(execId)) return Promise.resolve(true);
    return new Promise((resolve) => {
      const waiter = { execId, resolve, timer: null };
      waiter.timer = setTimeout(() => {
        const i = this.lock.queue.indexOf(waiter);
        if (i >= 0) this.lock.queue.splice(i, 1);
        resolve(false);
      }, Math.max(0, timeoutMs));
      this.lock.queue.push(waiter);
    });
  }
  release(execId) {
    if (this.lock.holder !== execId) return;
    this.lock.holder = null;
    const next = this.lock.queue.shift();
    if (next) {
      clearTimeout(next.timer);
      this.lock.holder = next.execId;
      next.resolve(true);
    }
  }
  /** Called when an execution ends: Apps Script releases its locks. */
  endExec(execId) {
    this.release(execId);
    const c = this.callCounts.get(execId);
    this.callCounts.delete(execId);
    return c || { total: 0, sheet: 0, ops: {} };
  }

  dispatch(op, a, execId) {
    switch (op) {
      /* ----- spreadsheet ----- */
      case 'ss.info':
        return { id: this.ssId, name: this.ssName, tz: this.tz, url: 'https://docs.google.com/spreadsheets/d/' + this.ssId + '/edit' };
      case 'ss.getSheetByName':
        return !!this.sheet(a.name);
      case 'ss.getSheets':
        return this.sheets.map((s) => s.name);
      case 'ss.insertSheet': {
        if (typeof a.name !== 'string' || !a.name) throw new Error('Invalid argument: sheetName');
        if (this.sheet(a.name)) throw new Error('A sheet with the name "' + a.name + '" already exists. Please enter another name.');
        if (this.totalCells() + 26000 > SS_CELL_LIMIT) throw new Error('This action would increase the number of cells in the workbook above the limit of 10000000 cells.');
        this.sheets.push(new SheetModel(a.name));
        return true;
      }
      case 'ss.deleteSheet': {
        if (this.sheets.length <= 1) throw new Error("You can't remove all the sheets in a document.");
        this.sheets = this.sheets.filter((s) => s.name !== a.name);
        return true;
      }
      case 'ss.flush':
        return true;
      /* ----- sheet ----- */
      case 'sh.getLastRow':
        return this.mustSheet(a.name).lastRow();
      case 'sh.getLastColumn':
        return this.mustSheet(a.name).lastCol();
      case 'sh.getMaxRows':
        return this.mustSheet(a.name).maxRows;
      case 'sh.getMaxColumns':
        return this.mustSheet(a.name).maxCols;
      case 'sh.getDataRange': {
        const s = this.mustSheet(a.name);
        return { r: 1, c: 1, nr: Math.max(1, s.lastRow()), nc: Math.max(1, s.lastCol()) };
      }
      case 'sh.insertColumnsAfter': {
        const s = this.mustSheet(a.name);
        if (a.after < 1 || a.after > s.maxCols || a.n < 1) throw new Error('Those columns are out of bounds.');
        if (this.totalCells() + s.maxRows * a.n > SS_CELL_LIMIT) throw new Error('This action would increase the number of cells in the workbook above the limit of 10000000 cells.');
        for (const row of s.values) row.splice(a.after, 0, ...new Array(a.n).fill(''));
        for (const f of s.formulas) if (f) f.splice(a.after, 0, ...new Array(a.n).fill(''));
        const nf = {};
        for (const [k, v] of Object.entries(s.colFormats)) nf[+k >= a.after ? +k + a.n : +k] = v;
        s.colFormats = nf;
        s.maxCols += a.n;
        return true;
      }
      case 'sh.insertRowsAfter': {
        const s = this.mustSheet(a.name);
        if (a.after < 1 || a.after > s.maxRows || a.n < 1) throw new Error('Those rows are out of bounds.');
        if (this.totalCells() + s.maxCols * a.n > SS_CELL_LIMIT) throw new Error('This action would increase the number of cells in the workbook above the limit of 10000000 cells.');
        if (s.values.length > a.after) {
          s.values.splice(a.after, 0, ...Array.from({ length: a.n }, () => new Array(s.maxCols).fill('')));
          s.formulas.splice(a.after, 0, ...new Array(a.n).fill(undefined));
        }
        s.maxRows += a.n;
        return true;
      }
      case 'sh.appendRow': {
        const s = this.mustSheet(a.name);
        const row = a.row;
        if (!Array.isArray(row) || row.length < 1) throw new Error('Invalid argument: rowContents');
        if (row.length > s.maxCols) throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
        const r0 = s.lastRow();
        if (r0 + 1 > s.maxRows) {
          if (this.totalCells() + s.maxCols > SS_CELL_LIMIT) throw new Error('This action would increase the number of cells in the workbook above the limit of 10000000 cells.');
          s.maxRows = r0 + 1;
        }
        row.forEach((v, c) => this.writeCell(s, r0, c, v));
        this.onSheetWrite && this.onSheetWrite();
        return r0 + 1;
      }
      case 'sh.deleteRow':
      case 'sh.deleteRows': {
        const s = this.mustSheet(a.name);
        const n = op === 'sh.deleteRow' ? 1 : a.n;
        if (a.row < 1 || n < 1 || a.row + n - 1 > s.maxRows) throw new Error('Those rows are out of bounds.');
        if (n >= s.maxRows) throw new Error("You can't delete all the rows on the sheet.");
        s.values.splice(a.row - 1, n);
        s.formulas.splice(a.row - 1, n);
        s.maxRows -= n;
        this.onSheetWrite && this.onSheetWrite();
        return true;
      }
      case 'sh.setFrozenRows':
        this.mustSheet(a.name).frozen = a.n;
        return true;
      case 'sh.a1': {
        const s = this.mustSheet(a.name);
        const m = /^([A-Z]+)(\d+)?(?::([A-Z]+)(\d+)?)?$/.exec(String(a.a1).toUpperCase());
        if (!m) throw new Error('Range not found');
        const col = (L) => [...L].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
        const c1 = col(m[1]);
        const c2 = m[3] ? col(m[3]) : c1;
        const r1 = m[2] ? +m[2] : 1;
        const r2 = m[4] ? +m[4] : m[2] && !m[3] ? +m[2] : s.maxRows;
        this.checkRange(s, r1, c1, r2 - r1 + 1, c2 - c1 + 1);
        return { r: r1, c: c1, nr: r2 - r1 + 1, nc: c2 - c1 + 1 };
      }
      /* ----- range ----- */
      case 'rg.check': {
        this.checkRange(this.mustSheet(a.name), a.r, a.c, a.nr, a.nc);
        return true;
      }
      case 'rg.getValues': {
        const s = this.mustSheet(a.name);
        this.checkRange(s, a.r, a.c, a.nr, a.nc);
        const out = [];
        for (let i = 0; i < a.nr; i++) {
          const row = [];
          for (let j = 0; j < a.nc; j++) row.push(this.readCell(s, a.r - 1 + i, a.c - 1 + j));
          out.push(row);
        }
        return out;
      }
      case 'rg.getFormulas': {
        const s = this.mustSheet(a.name);
        this.checkRange(s, a.r, a.c, a.nr, a.nc);
        const out = [];
        for (let i = 0; i < a.nr; i++) {
          const f = s.formulas[a.r - 1 + i];
          const row = [];
          for (let j = 0; j < a.nc; j++) row.push(f ? f[a.c - 1 + j] || '' : '');
          out.push(row);
        }
        return out;
      }
      case 'rg.setValues': {
        const s = this.mustSheet(a.name);
        this.checkRange(s, a.r, a.c, a.nr, a.nc);
        const vals = a.values;
        if (!Array.isArray(vals)) throw new Error('Invalid argument: values');
        if (vals.length !== a.nr) throw new Error(`The number of rows in the data does not match the number of rows in the range. The data has ${vals.length} but the range has ${a.nr}.`);
        for (const row of vals) {
          if (!Array.isArray(row) || row.length !== a.nc) throw new Error(`The number of columns in the data does not match the number of columns in the range. The data has ${Array.isArray(row) ? row.length : 0} but the range has ${a.nc}.`);
        }
        // validate all cells first (Sheets rejects the whole write)
        for (const row of vals) for (const v of row) if (typeof v === 'string' && v.length > CELL_LIMIT) throw new Error('Your input contains more than the maximum of 50000 characters in a single cell.');
        vals.forEach((row, i) => row.forEach((v, j) => this.writeCell(s, a.r - 1 + i, a.c - 1 + j, v)));
        this.onSheetWrite && this.onSheetWrite();
        return true;
      }
      case 'rg.setNumberFormat': {
        const s = this.mustSheet(a.name);
        this.checkRange(s, a.r, a.c, a.nr, a.nc);
        if (a.r === 1 && a.nr === s.maxRows) for (let j = 0; j < a.nc; j++) s.colFormats[a.c - 1 + j] = a.fmt;
        return true;
      }
      case 'rg.clearContent': {
        const s = this.mustSheet(a.name);
        this.checkRange(s, a.r, a.c, a.nr, a.nc);
        for (let i = 0; i < a.nr; i++) for (let j = 0; j < a.nc; j++) if (s.values[a.r - 1 + i]) this.writeCell(s, a.r - 1 + i, a.c - 1 + j, '');
        return true;
      }
      /* ----- cache ----- */
      case 'cache.get':
        return this.cacheGet(a.key);
      case 'cache.getAll': {
        const o = {};
        for (const k of a.keys) {
          const v = this.cacheGet(k);
          if (v !== null) o[k] = v;
        }
        return o;
      }
      case 'cache.put':
        this.cachePut(a.key, a.value, a.ttl);
        return true;
      case 'cache.putAll':
        for (const k of Object.keys(a.values)) this.cachePut(k, a.values[k], a.ttl);
        return true;
      case 'cache.remove':
        this.cache.delete(a.key);
        return true;
      case 'cache.removeAll':
        for (const k of a.keys) this.cache.delete(k);
        return true;
      /* ----- properties ----- */
      case 'props.get':
        return this.props.has(a.key) ? this.props.get(a.key) : null;
      case 'props.getAll':
        return Object.fromEntries(this.props);
      case 'props.set': {
        const v = String(a.value);
        if (Buffer.byteLength(v) > 9 * 1024) throw new Error('Argument too large: value');
        let total = 0;
        for (const [k, x] of this.props) if (k !== a.key) total += Buffer.byteLength(k) + Buffer.byteLength(x);
        if (total + Buffer.byteLength(v) > 500 * 1024) throw new Error('You have exceeded the property storage quota.');
        this.props.set(String(a.key), v);
        return true;
      }
      case 'props.delete':
        this.props.delete(a.key);
        return true;
      /* ----- lock (sync / direct mode) ----- */
      case 'lock.acquire':
        return this.acquireSync(execId);
      case 'lock.release':
        this.release(execId);
        return true;
      case 'lock.has':
        return this.lock.holder === execId;
      /* ----- utilities ----- */
      case 'util.uuid':
        return randomUUID();
      case 'util.hmac':
        return [...createHmac('sha256', Buffer.from(a.key, 'utf8')).update(Buffer.from(a.value, 'utf8')).digest()].map((b) => (b > 127 ? b - 256 : b));
      case 'util.digest':
        return [...createHash(a.algo.toLowerCase().replace('_', '')).update(Buffer.from(a.value, 'utf8')).digest()].map((b) => (b > 127 ? b - 256 : b));
      case 'util.b64enc':
        return (Array.isArray(a.value) ? Buffer.from(a.value.map((b) => (b + 256) % 256)) : Buffer.from(String(a.value), 'utf8')).toString('base64');
      case 'util.b64dec': {
        const s = String(a.value);
        if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s) || s.length % 4 === 1) throw new Error('Could not decode string.');
        return [...Buffer.from(s, 'base64')].map((b) => (b > 127 ? b - 256 : b));
      }
      case 'util.formatDate':
        return formatDate(a.date, a.tz, a.pattern);
      case 'util.sleep':
        this.advance(a.ms);
        return null;
      /* ----- mail ----- */
      case 'mail.quota':
        return this.mailQuota;
      case 'mail.send': {
        const m = a.msg;
        const to = String(m.to || '').split(',').filter(Boolean);
        if (!to.length) throw new Error('Invalid argument: recipient');
        if (this.mailQuota < to.length) throw new Error('Service invoked too many times for one day: email.');
        if (!m.subject && m.subject !== '') throw new Error('Invalid argument: subject');
        this.mailQuota -= to.length;
        this.mail.push({ ...m, at: this.now() });
        return true;
      }
      /* ----- drive ----- */
      case 'drive.createFolder': {
        const id = 'fld_' + randomUUID().replace(/-/g, '').slice(0, 20);
        this.drive.folders.set(id, { id, name: a.name, trashed: false });
        return id;
      }
      case 'drive.getFolder': {
        const f = this.drive.folders.get(a.id);
        if (!f || f.trashed) throw new Error('No item with the given ID could be found, or you do not have permission to access it.');
        return { id: f.id, name: f.name };
      }
      case 'drive.foldersByName':
        return [...this.drive.folders.values()].filter((f) => f.name === a.name && !f.trashed).map((f) => f.id);
      case 'drive.createFile': {
        const folder = this.drive.folders.get(a.folderId);
        if (!folder || folder.trashed) throw new Error('No item with the given ID could be found, or you do not have permission to access it.');
        const id = '1' + randomUUID().replace(/-/g, '') + 'Ab';
        const bytes = Buffer.from(a.bytes.map((b) => (b + 256) % 256));
        this.drive.files.set(id, { id, name: a.name, mimeType: a.mimeType, folderId: a.folderId, bytes, sharing: null, trashed: false });
        return { id, size: bytes.length, name: a.name };
      }
      case 'drive.getFile': {
        const f = this.drive.files.get(a.id);
        if (!f) throw new Error('No item with the given ID could be found, or you do not have permission to access it.');
        return { id: f.id, name: f.name, size: f.bytes.length };
      }
      case 'drive.setSharing': {
        const f = this.drive.files.get(a.id);
        if (!f) throw new Error('No item with the given ID could be found.');
        f.sharing = { access: a.access, permission: a.permission };
        return true;
      }
      case 'drive.setTrashed': {
        const f = this.drive.files.get(a.id);
        if (!f) throw new Error('No item with the given ID could be found.');
        f.trashed = !!a.trashed;
        return true;
      }
      /* ----- triggers ----- */
      case 'trig.list':
        return this.triggers.map((t) => ({ ...t }));
      case 'trig.create': {
        if (![1, 5, 10, 15, 30].includes(a.everyMinutes)) throw new Error('The value you passed to everyMinutes must be 1, 5, 10, 15 or 30.');
        if (this.triggers.length >= 20) throw new Error('This script has too many triggers. Triggers must be deleted from the script before more can be added.');
        const t = { id: 'trg_' + randomUUID().slice(0, 8), handler: a.handler, everyMinutes: a.everyMinutes };
        this.triggers.push(t);
        return t;
      }
      case 'trig.delete':
        this.triggers = this.triggers.filter((t) => t.id !== a.id);
        return true;
      /* ----- url fetch ----- */
      case 'fetch': {
        const req = { url: a.url, method: String(a.params.method || 'get').toLowerCase(), headers: a.params.headers || {}, payload: a.params.payload, contentType: a.params.contentType };
        this.fetchLog.push({ url: req.url, method: req.method, at: this.now() });
        const route = this.fetchRoutes.find((r) => r.test(req.url));
        if (!route) throw new Error('Address unavailable: ' + req.url);
        const res = route.handle(req); // may throw (network failure)
        if (!a.params.muteHttpExceptions && res.code >= 400) {
          throw new Error(`Request failed for ${new URL(req.url).origin} returned code ${res.code}. Truncated server response: ${String(res.body).slice(0, 100)}`);
        }
        return { code: res.code, body: res.body, headers: res.headers || {} };
      }
      /* ----- session / logging ----- */
      case 'session.email':
        return this.user;
      case 'log':
        this.logs.push(a.msg);
        if (this.logs.length > 5000) this.logs.splice(0, 1000);
        if (this.verbose) console.log('[gas]', a.msg);
        return null;
      default:
        throw new Error('Unknown backend op ' + op);
    }
  }

  cacheGet(key) {
    if (this.cacheDisabled) return null;
    const e = this.cache.get(key);
    if (!e) return null;
    if (e.exp <= this.now()) {
      this.cache.delete(key);
      return null;
    }
    return e.v;
  }
  cachePut(key, value, ttl) {
    if (typeof key !== 'string' || key.length > 250) throw new Error('Argument too large: key');
    if (typeof value !== 'string') throw new Error('Invalid argument: value');
    if (Buffer.byteLength(value) > 100 * 1024) throw new Error('Argument too large: value');
    const t = ttl === undefined ? 600 : ttl;
    if (!(t >= 1 && t <= 21600)) throw new Error('Invalid argument: expirationInSeconds (max 21600)');
    if (this.cacheDisabled) return;
    this.cache.set(key, { v: value, exp: this.now() + t * 1000 });
  }

  /* ----------------------------------------------------- test helpers ---- */
  /** Raw view of a tab: array of row arrays (values). */
  rows(name) {
    const s = this.sheet(name);
    if (!s) return null;
    const last = s.lastRow();
    return s.values.slice(0, last).map((r) => r.slice(0, Math.max(1, s.lastCol())));
  }
  /** Records of a tab (row 1 = headers). */
  records(name) {
    const rows = this.rows(name);
    if (!rows || !rows.length) return [];
    const [h, ...rest] = rows;
    return rest.filter((r) => r.some((v) => v !== '')).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
  }
  /** Simulate the owner typing into the Sheet UI (input parsing applies). */
  ownerSet(name, row, col, value) {
    const s = this.mustSheet(name);
    if (row > s.maxRows) s.maxRows = row;
    this.writeCell(s, row - 1, col - 1, value);
  }
  ownerInsertColumnAt(name, col, header) {
    const s = this.mustSheet(name);
    this.dispatch('sh.insertColumnsAfter', { name, after: col - 1, n: 1 });
    this.writeCell(s, 0, col - 1, header);
  }
  /** Move a column (owner drags it): from/to are 1-based. */
  ownerMoveColumn(name, from, to) {
    const s = this.mustSheet(name);
    for (const row of s.values) {
      const [v] = row.splice(from - 1, 1);
      row.splice(to - 1, 0, v);
    }
    for (const f of s.formulas) {
      if (!f) continue;
      const [v] = f.splice(from - 1, 1);
      f.splice(to - 1, 0, v);
    }
    const fmts = [];
    for (let c = 0; c < s.maxCols; c++) fmts.push(s.colFormats[c]);
    const [fv] = fmts.splice(from - 1, 1);
    fmts.splice(to - 1, 0, fv);
    s.colFormats = {};
    fmts.forEach((f, i) => f && (s.colFormats[i] = f));
  }
  headerIndex(name, header) {
    const rows = this.rows(name);
    return rows[0].indexOf(header) + 1;
  }

  /* --------------------------------------------------- persistence ------ */
  serialize() {
    return JSON.stringify(
      enc({
        v: 1,
        tz: this.tz,
        sheets: this.sheets.map((s) => ({ name: s.name, maxRows: s.maxRows, maxCols: s.maxCols, values: s.values.slice(0, s.lastRow()), formulas: s.formulas.slice(0, s.lastRow()), colFormats: s.colFormats, frozen: s.frozen })),
        props: Object.fromEntries(this.props),
        triggers: this.triggers,
        mailQuota: this.mailQuota,
        folders: [...this.drive.folders.values()],
        files: [...this.drive.files.values()].map((f) => ({ ...f, bytes: undefined })),
      }),
    );
  }
  load(json) {
    const d = dec(JSON.parse(json));
    this.tz = d.tz || this.tz;
    this.sheets = d.sheets.map((x) => {
      const s = new SheetModel(x.name, x.maxRows, x.maxCols);
      s.values = x.values.map((r) => r.map((v) => (v === null ? '' : v)));
      s.formulas = x.formulas.map((f) => f || undefined);
      s.colFormats = x.colFormats || {};
      s.frozen = x.frozen || 0;
      return s;
    });
    this.props = new Map(Object.entries(d.props || {}));
    this.triggers = d.triggers || [];
    this.mailQuota = d.mailQuota ?? 100;
    this.drive.folders = new Map((d.folders || []).map((f) => [f.id, f]));
    this.drive.files = new Map((d.files || []).map((f) => [f.id, { ...f, bytes: Buffer.alloc(0) }]));
  }
}
