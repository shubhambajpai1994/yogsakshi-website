/*
 * Apps Script global services, evaluated INSIDE the vm context of every execution
 * (so Dates and errors are the context's own). Every service call goes through
 * __host.call(op, args) → {ok} | {err}; Dates travel as {__d: ms}.
 * Only the surface used by the bundle (and a little more) is implemented, and
 * argument validation mirrors Apps Script so misuse throws like it would on Google.
 */
(function (global) {
  'use strict';
  const host = global.__host;
  const RealDate = Date;
  let clockOffset = host.clockOffset || 0;

  function FakeDate() {
    const args = Array.prototype.slice.call(arguments);
    if (!new.target) return new RealDate(RealDate.now() + clockOffset).toString();
    if (args.length === 0) return new RealDate(RealDate.now() + clockOffset);
    return new (Function.prototype.bind.apply(RealDate, [null].concat(args)))();
  }
  FakeDate.prototype = RealDate.prototype;
  FakeDate.now = function () { return RealDate.now() + clockOffset; };
  FakeDate.UTC = RealDate.UTC;
  FakeDate.parse = RealDate.parse;
  global.Date = FakeDate;

  const isDate = function (v) { return Object.prototype.toString.call(v) === '[object Date]'; };
  function enc(v) {
    if (isDate(v)) return { __d: v.getTime() };
    if (Array.isArray(v)) return v.map(enc);
    if (v && typeof v === 'object') {
      const o = {};
      Object.keys(v).forEach(function (k) { if (v[k] !== undefined) o[k] = enc(v[k]); });
      return o;
    }
    return v;
  }
  function dec(v) {
    if (Array.isArray(v)) return v.map(dec);
    if (v && typeof v === 'object') {
      if (typeof v.__d === 'number' && Object.keys(v).length === 1) return new RealDate(v.__d);
      const o = {};
      Object.keys(v).forEach(function (k) { o[k] = dec(v[k]); });
      return o;
    }
    return v;
  }
  function call(op, args) {
    const r = host.call(op, enc(args || {}));
    if (r && r.err !== undefined) {
      const e = new Error(r.err);
      e.name = 'Exception';
      throw e;
    }
    return dec(r ? r.ok : undefined);
  }
  function req(cond, what) {
    if (!cond) {
      const e = new Error('Invalid argument: ' + what);
      e.name = 'Exception';
      throw e;
    }
  }
  const isInt = function (n) { return typeof n === 'number' && Math.floor(n) === n; };

  /* ------------------------------------------------------- SpreadsheetApp -- */
  function Range(sheet, r, c, nr, nc) {
    this._s = sheet;
    this._r = r;
    this._c = c;
    this._nr = nr;
    this._nc = nc;
  }
  Range.prototype = {
    _a: function (extra) {
      const o = { name: this._s._name, r: this._r, c: this._c, nr: this._nr, nc: this._nc };
      if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
      return o;
    },
    getValues: function () { return call('rg.getValues', this._a()); },
    getDisplayValues: function () { return this.getValues().map(function (r) { return r.map(String); }); },
    getFormulas: function () { return call('rg.getFormulas', this._a()); },
    getValue: function () { return call('rg.getValues', { name: this._s._name, r: this._r, c: this._c, nr: 1, nc: 1 })[0][0]; },
    setValues: function (values) {
      req(Array.isArray(values), 'values');
      call('rg.setValues', this._a({ values: values }));
      return this;
    },
    setValue: function (v) {
      call('rg.setValues', { name: this._s._name, r: this._r, c: this._c, nr: 1, nc: 1, values: [[v]] });
      return this;
    },
    setNumberFormat: function (fmt) {
      req(typeof fmt === 'string', 'numberFormat');
      call('rg.setNumberFormat', this._a({ fmt: fmt }));
      return this;
    },
    setFontWeight: function () { return this; },
    setBackground: function () { return this; },
    clearContent: function () {
      call('rg.clearContent', this._a());
      return this;
    },
    getRow: function () { return this._r; },
    getColumn: function () { return this._c; },
    getNumRows: function () { return this._nr; },
    getNumColumns: function () { return this._nc; },
    getLastRow: function () { return this._r + this._nr - 1; },
    getLastColumn: function () { return this._c + this._nc - 1; },
    getSheet: function () { return this._s; },
  };

  function Sheet(name) {
    this._name = name;
  }
  Sheet.prototype = {
    getName: function () { return this._name; },
    getLastRow: function () { return call('sh.getLastRow', { name: this._name }); },
    getLastColumn: function () { return call('sh.getLastColumn', { name: this._name }); },
    getMaxRows: function () { return call('sh.getMaxRows', { name: this._name }); },
    getMaxColumns: function () { return call('sh.getMaxColumns', { name: this._name }); },
    getRange: function (a, b, c, d) {
      if (typeof a === 'string') {
        const x = call('sh.a1', { name: this._name, a1: a });
        return new Range(this, x.r, x.c, x.nr, x.nc);
      }
      const nr = c === undefined ? 1 : c;
      const nc = d === undefined ? 1 : d;
      req(isInt(a) && isInt(b) && isInt(nr) && isInt(nc), 'row/column must be whole numbers');
      call('rg.check', { name: this._name, r: a, c: b, nr: nr, nc: nc });
      return new Range(this, a, b, nr, nc);
    },
    getDataRange: function () {
      const x = call('sh.getDataRange', { name: this._name });
      return new Range(this, x.r, x.c, x.nr, x.nc);
    },
    appendRow: function (row) {
      req(Array.isArray(row), 'rowContents');
      call('sh.appendRow', { name: this._name, row: row });
      return this;
    },
    deleteRow: function (r) {
      req(isInt(r), 'rowPosition');
      call('sh.deleteRow', { name: this._name, row: r });
      return this;
    },
    deleteRows: function (r, n) {
      req(isInt(r) && isInt(n), 'rowPosition/howMany');
      call('sh.deleteRows', { name: this._name, row: r, n: n });
      return this;
    },
    insertColumnsAfter: function (after, n) {
      call('sh.insertColumnsAfter', { name: this._name, after: after, n: n });
      return this;
    },
    insertRowsAfter: function (after, n) {
      call('sh.insertRowsAfter', { name: this._name, after: after, n: n });
      return this;
    },
    setFrozenRows: function (n) {
      call('sh.setFrozenRows', { name: this._name, n: n });
      return this;
    },
  };

  const ssInfo = function () { return call('ss.info'); };
  const Spreadsheet = {
    getSheetByName: function (name) {
      req(typeof name === 'string', 'name');
      return call('ss.getSheetByName', { name: name }) ? new Sheet(name) : null;
    },
    getSheets: function () { return call('ss.getSheets').map(function (n) { return new Sheet(n); }); },
    insertSheet: function (name) {
      call('ss.insertSheet', { name: name });
      return new Sheet(name);
    },
    deleteSheet: function (sheet) { call('ss.deleteSheet', { name: sheet.getName() }); },
    getName: function () { return ssInfo().name; },
    getId: function () { return ssInfo().id; },
    getUrl: function () { return ssInfo().url; },
    getSpreadsheetTimeZone: function () { return ssInfo().tz; },
  };
  global.SpreadsheetApp = {
    getActiveSpreadsheet: function () { return Spreadsheet; },
    getActive: function () { return Spreadsheet; },
    flush: function () { call('ss.flush'); },
  };

  /* ------------------------------------------------------- CacheService ---- */
  const scriptCache = {
    get: function (k) { req(typeof k === 'string', 'key'); return call('cache.get', { key: k }); },
    getAll: function (keys) { req(Array.isArray(keys), 'keys'); return call('cache.getAll', { keys: keys }); },
    put: function (k, v, ttl) {
      req(typeof k === 'string' && typeof v === 'string', 'key/value must be strings');
      call('cache.put', { key: k, value: v, ttl: ttl });
    },
    putAll: function (values, ttl) {
      Object.keys(values).forEach(function (k) { req(typeof values[k] === 'string', 'value must be a string'); });
      call('cache.putAll', { values: values, ttl: ttl });
    },
    remove: function (k) { call('cache.remove', { key: k }); },
    removeAll: function (keys) { call('cache.removeAll', { keys: keys }); },
  };
  global.CacheService = { getScriptCache: function () { return scriptCache; }, getUserCache: function () { return scriptCache; } };

  /* --------------------------------------------------- PropertiesService --- */
  const scriptProps = {
    getProperty: function (k) { return call('props.get', { key: k }); },
    getProperties: function () { return call('props.getAll'); },
    setProperty: function (k, v) {
      req(typeof k === 'string', 'key');
      call('props.set', { key: k, value: v });
      return scriptProps;
    },
    setProperties: function (o) {
      Object.keys(o).forEach(function (k) { call('props.set', { key: k, value: o[k] }); });
      return scriptProps;
    },
    deleteProperty: function (k) {
      call('props.delete', { key: k });
      return scriptProps;
    },
  };
  global.PropertiesService = { getScriptProperties: function () { return scriptProps; } };

  /* ------------------------------------------------------- LockService ----- */
  function Lock() {}
  Lock.prototype = {
    tryLock: function (ms) {
      req(isInt(ms) && ms >= 0, 'timeoutInMillis');
      return host.acquire(ms);
    },
    waitLock: function (ms) {
      req(isInt(ms) && ms >= 0, 'timeoutInMillis');
      if (!host.acquire(ms)) {
        const e = new Error('Lock timeout: another process was holding the lock for too long.');
        e.name = 'Exception';
        throw e;
      }
    },
    releaseLock: function () { call('lock.release'); },
    hasLock: function () { return call('lock.has'); },
  };
  global.LockService = { getScriptLock: function () { return new Lock(); }, getDocumentLock: function () { return new Lock(); } };

  /* --------------------------------------------------------- Utilities ----- */
  function Blob(bytes, type, name) {
    this._b = bytes;
    this._t = type;
    this._n = name;
  }
  Blob.prototype = {
    getBytes: function () { return this._b.slice(); },
    getContentType: function () { return this._t; },
    getName: function () { return this._n; },
    setName: function (n) { this._n = n; return this; },
    getDataAsString: function () { return call('util.b64dec', { value: call('util.b64enc', { value: this._b }) }); },
  };
  global.Utilities = {
    getUuid: function () { return call('util.uuid'); },
    computeHmacSha256Signature: function (value, key) {
      req(typeof value === 'string' && typeof key === 'string', 'value/key must be strings');
      return call('util.hmac', { value: value, key: key });
    },
    computeDigest: function (algo, value) {
      req(typeof value === 'string', 'value');
      return call('util.digest', { algo: algo, value: value });
    },
    DigestAlgorithm: { SHA_256: 'SHA_256', SHA_1: 'SHA_1', MD5: 'MD5' },
    Charset: { UTF_8: 'UTF_8', US_ASCII: 'US_ASCII' },
    base64Encode: function (v) { return call('util.b64enc', { value: v }); },
    base64Decode: function (s) {
      req(typeof s === 'string', 'encoded');
      return call('util.b64dec', { value: s });
    },
    newBlob: function (bytes, type, name) { return new Blob(bytes, type, name); },
    formatDate: function (date, tz, pattern) {
      req(isDate(date), 'date');
      return call('util.formatDate', { date: date, tz: tz, pattern: pattern });
    },
    sleep: function (ms) {
      req(isInt(ms) && ms >= 0 && ms <= 300000, 'milliseconds');
      call('util.sleep', { ms: ms });
      if (host.mode === 'direct') clockOffset += ms;
    },
  };

  /* ------------------------------------------------------------- Mail ------ */
  global.MailApp = {
    sendEmail: function (a, subject, body, options) {
      let msg;
      if (a && typeof a === 'object') msg = a;
      else {
        msg = { to: a, subject: subject, body: body };
        if (options) Object.keys(options).forEach(function (k) { msg[k] = options[k]; });
      }
      req(typeof msg.to === 'string' && msg.to, 'recipient');
      call('mail.send', { msg: msg });
    },
    getRemainingDailyQuota: function () { return call('mail.quota'); },
  };
  global.GmailApp = global.MailApp;

  /* ------------------------------------------------------------ Drive ------ */
  function DFile(info) { this._i = info; }
  DFile.prototype = {
    getId: function () { return this._i.id; },
    getName: function () { return this._i.name; },
    getSize: function () { return this._i.size; },
    setSharing: function (access, permission) {
      req(typeof access === 'string' && typeof permission === 'string', 'access/permission');
      call('drive.setSharing', { id: this._i.id, access: access, permission: permission });
      return this;
    },
    setTrashed: function (t) {
      call('drive.setTrashed', { id: this._i.id, trashed: t });
      return this;
    },
  };
  function DFolder(info) { this._i = info; }
  DFolder.prototype = {
    getId: function () { return this._i.id; },
    getName: function () { return this._i.name; },
    createFile: function (blob) {
      req(blob instanceof Blob, 'blob');
      return new DFile(call('drive.createFile', { folderId: this._i.id, bytes: blob._b, mimeType: blob._t, name: blob._n }));
    },
  };
  function iter(list) {
    let i = 0;
    return { hasNext: function () { return i < list.length; }, next: function () { return list[i++]; } };
  }
  global.DriveApp = {
    Access: { ANYONE: 'ANYONE', ANYONE_WITH_LINK: 'ANYONE_WITH_LINK', PRIVATE: 'PRIVATE', DOMAIN_WITH_LINK: 'DOMAIN_WITH_LINK' },
    Permission: { VIEW: 'VIEW', EDIT: 'EDIT', COMMENT: 'COMMENT' },
    createFolder: function (name) { return new DFolder({ id: call('drive.createFolder', { name: name }), name: name }); },
    getFolderById: function (id) { return new DFolder(call('drive.getFolder', { id: id })); },
    getFoldersByName: function (name) {
      return iter(call('drive.foldersByName', { name: name }).map(function (id) { return new DFolder({ id: id, name: name }); }));
    },
    getFileById: function (id) { return new DFile(call('drive.getFile', { id: id })); },
  };

  /* ------------------------------------------------------ ContentService --- */
  function TextOutput(s) {
    this._c = String(s);
    this._m = 'text/plain';
  }
  TextOutput.prototype = {
    setMimeType: function (m) { this._m = m; return this; },
    getContent: function () { return this._c; },
    getMimeType: function () { return this._m; },
  };
  global.ContentService = {
    MimeType: { JSON: 'application/json', TEXT: 'text/plain', CSV: 'text/csv' },
    createTextOutput: function (s) { return new TextOutput(s === undefined ? '' : s); },
  };

  /* ------------------------------------------------------ ScriptApp -------- */
  function Trigger(t) { this._t = t; }
  Trigger.prototype = {
    getHandlerFunction: function () { return this._t.handler; },
    getUniqueId: function () { return this._t.id; },
  };
  global.ScriptApp = {
    getProjectTriggers: function () { return call('trig.list').map(function (t) { return new Trigger(t); }); },
    deleteTrigger: function (t) { call('trig.delete', { id: t._t.id }); },
    newTrigger: function (handler) {
      const spec = { handler: handler };
      const b = {
        timeBased: function () { return b; },
        everyMinutes: function (n) { spec.everyMinutes = n; return b; },
        create: function () { return new Trigger(call('trig.create', spec)); },
      };
      return b;
    },
    getScriptId: function () { return 'script-id-test'; },
  };

  /* -------------------------------------------------------- UrlFetchApp ---- */
  function HTTPResponse(r) { this._r = r; }
  HTTPResponse.prototype = {
    getResponseCode: function () { return this._r.code; },
    getContentText: function () { return String(this._r.body); },
    getHeaders: function () { return this._r.headers || {}; },
  };
  global.UrlFetchApp = {
    fetch: function (url, params) {
      req(typeof url === 'string', 'url');
      const p = params || {};
      if (p.payload !== undefined && typeof p.payload !== 'string' && !(p.payload && typeof p.payload === 'object')) throw new Error('Invalid argument: payload');
      return new HTTPResponse(call('fetch', { url: url, params: p }));
    },
  };

  /* ------------------------------------------------------ Session / Log ---- */
  global.Session = {
    getEffectiveUser: function () { return { getEmail: function () { return call('session.email'); } }; },
    getActiveUser: function () { return { getEmail: function () { return ''; } }; },
    getScriptTimeZone: function () { return 'Asia/Kolkata'; },
  };
  const log = function () {
    const msg = Array.prototype.slice.call(arguments).map(function (x) { return typeof x === 'string' ? x : JSON.stringify(x); }).join(' ');
    host.log(msg);
  };
  global.Logger = { log: log };
  global.console = { log: log, info: log, warn: log, error: log };
})(globalThis);
