#!/usr/bin/env node
/**
 * Local stand-in for the Apps Script web app.
 *
 *   GET  http://localhost:5000/exec?path=%2Fsite-content
 *   POST http://localhost:5000/exec   (text/plain body: {method, path, query?, body?, token?})
 *
 * Runs the REAL bundle (dist/Code.gs) in the test harness against an in-memory Google
 * backend persisted to dev/.data/sheet.json (setup() runs automatically on first start).
 *
 * Env: PORT (5000) · ADMIN_EMAIL (admin@yogsakshi.local) · ADMIN_PASSWORD (ChangeMe123!)
 *      ALLOW_MOCK_PAYMENTS (true) · FAKE_RAZORPAY=1 → real Razorpay code path against a fake API
 *      STUDIO_NOTIFY_EMAIL · GAS_VERBOSE=1 (print Logger output) · DEV_DATA_DIR (default dev/.data)
 *
 * Dev helpers (not part of the Apps Script contract):
 *   POST /__fake-razorpay/pay {orderId, status?: 'captured'|'authorized'} → checkout handler fields
 *   POST /__dev/run/<setup|checkSetup|reconcilePayments|refreshCache>
 *   GET  /__dev/mail       → emails "sent" so far
 *   GET  /__drive/<fileId> → uploaded files
 *   POST /__portal/exec    → mock studio portal API (dev/mock-portal.mjs; sign in as admin@studio.test / 1234).
 *                            It is also this server's PORTAL_API_URL, so POST /auth/portal (single sign-on from
 *                            the portal) works locally. Env PORTAL_API_URL overrides (then it is not mocked).
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const dataDir = process.env.DEV_DATA_DIR || join(here, '.data'); // DEV_DATA_DIR: a separate sandbox (e.g. for automated checks)
const sheetFile = join(dataDir, 'sheet.json');
const driveDir = join(dataDir, 'drive');

// Always (re)build first so the server runs the current source.
process.chdir(root);
await import(new URL('../build.mjs', import.meta.url).href);

const { GoogleBackend } = await import('../test/lib/backend.mjs');
const { createHarness, RZP_KEYS } = await import('../test/harness.mjs');
const { createMockPortal } = await import('./mock-portal.mjs');

const PORT = Number(process.env.PORT || 5000);
const fakeRzp = /^(1|true|yes)$/i.test(process.env.FAKE_RAZORPAY || '');
const props = {
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@yogsakshi.local',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'ChangeMe123!',
  ALLOW_MOCK_PAYMENTS: process.env.ALLOW_MOCK_PAYMENTS ?? 'true',
  UPLOADS_URL_BASE: `http://localhost:${PORT}/__drive/`,
  DEV_ALLOW_HTTP_LOCALHOST: 'true', // dev upload URLs are http://localhost:…; production stays https-only
  PORTAL_API_URL: process.env.PORTAL_API_URL || `http://localhost:${PORT}/__portal/exec`,
};
if (process.env.STUDIO_NOTIFY_EMAIL) props.STUDIO_NOTIFY_EMAIL = process.env.STUDIO_NOTIFY_EMAIL;

mkdirSync(driveDir, { recursive: true });
const backend = new GoogleBackend({ props, verbose: !!process.env.GAS_VERBOSE, user: 'owner@yogsakshi.local' });
const fresh = !existsSync(sheetFile);
if (!fresh) {
  backend.load(readFileSync(sheetFile, 'utf8'));
  for (const f of backend.drive.files.values()) {
    const p = join(driveDir, f.id);
    if (existsSync(p)) f.bytes = readFileSync(p);
  }
}
// env always wins over persisted dev properties
for (const [k, v] of Object.entries(props)) backend.props.set(k, v);
if (fakeRzp) {
  backend.props.set('RAZORPAY_KEY_ID', RZP_KEYS.keyId);
  backend.props.set('RAZORPAY_KEY_SECRET', RZP_KEYS.secret);
} else {
  backend.props.delete('RAZORPAY_KEY_ID');
  backend.props.delete('RAZORPAY_KEY_SECRET');
}

const h = createHarness({ backend, allowEscape: true });

// Mock studio portal: answers the browser (POST /__portal/exec) and this backend's /auth/portal check (UrlFetchApp).
const mockPortal = createMockPortal();
const mockPortalUrl = `http://localhost:${PORT}/__portal/exec`;
if (props.PORTAL_API_URL === mockPortalUrl) {
  backend.fetchRoutes.unshift({ test: (u) => u === mockPortalUrl, handle: (req) => ({ code: 200, body: mockPortal.handleText(String(req.payload || '')) }) });
}

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 150);
}
function saveNow() {
  clearTimeout(saveTimer);
  const tmp = sheetFile + '.tmp';
  writeFileSync(tmp, backend.serialize());
  renameSync(tmp, sheetFile);
  for (const f of backend.drive.files.values()) {
    const p = join(driveDir, f.id);
    if (f.bytes && f.bytes.length && !existsSync(p)) writeFileSync(p, f.bytes);
  }
}

if (fresh || !backend.sheet('Bookings')) {
  console.log(h.setup());
  saveNow();
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { ...cors, 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let n = 0;
    req.on('data', (c) => {
      n += c.length;
      if (n > limit) {
        reject(Object.assign(new Error('too large'), { tooLarge: true }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
const envelopeErr = (status, error, code) => JSON.stringify({ ok: false, status, error, code });

function execute(fn, event) {
  const r = h.run(fn, event);
  if (r.escaped) {
    console.error('[dev] exception escaped', fn, r.escaped);
    return envelopeErr(500, 'Something went wrong on our side. Please try again.', 'INTERNAL');
  }
  return r.result;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const t0 = performance.now();
  try {
    if (req.method === 'OPTIONS') return send(res, 204, '');
    if (url.pathname === '/exec' || url.pathname === '/exec/') {
      if (req.method === 'GET') {
        const parameter = Object.fromEntries(url.searchParams);
        const out = execute('doGet', { parameter, parameters: {}, queryString: url.search.slice(1), contentLength: -1 });
        log(req, parameter.path || '/health', t0);
        return send(res, 200, out);
      }
      if (req.method === 'POST') {
        let contents;
        try {
          contents = await readBody(req, 11 * 1024 * 1024);
        } catch (e) {
          return send(res, 200, envelopeErr(413, 'The request is too large.', 'PAYLOAD_TOO_LARGE'));
        }
        const out = execute('doPost', {
          parameter: Object.fromEntries(url.searchParams), parameters: {},
          postData: { contents, type: req.headers['content-type'] || 'text/plain', length: contents.length, name: 'postData' },
          contentLength: contents.length,
        });
        let label = 'POST';
        try {
          const p = JSON.parse(contents);
          label = `${p.method || 'POST'} ${p.path}`;
        } catch {
          /* ignore */
        }
        log(req, label, t0);
        save();
        return send(res, 200, out);
      }
      return send(res, 405, 'Method not allowed', 'text/plain');
    }
    if (url.pathname === '/__portal/exec' && req.method === 'POST') {
      const out = mockPortal.handleText(await readBody(req, 5 * 1024 * 1024));
      log(req, 'mock portal', t0);
      return send(res, 200, out);
    }
    if (url.pathname === '/__fake-razorpay/pay' && req.method === 'POST') {
      if (!fakeRzp) return send(res, 400, JSON.stringify({ error: 'Start the server with FAKE_RAZORPAY=1' }));
      const b = JSON.parse((await readBody(req, 100000)) || '{}');
      try {
        return send(res, 200, JSON.stringify(h.razorpay.pay(b.orderId, { status: b.status || 'captured' })));
      } catch (e) {
        return send(res, 404, JSON.stringify({ error: e.message }));
      }
    }
    const m = /^\/__dev\/run\/(setup|checkSetup|reconcilePayments|refreshCache)$/.exec(url.pathname);
    if (m && req.method === 'POST') {
      const out = h.run(m[1]).result;
      save();
      return send(res, 200, String(out), 'text/plain; charset=utf-8');
    }
    if (url.pathname === '/__dev/mail') return send(res, 200, JSON.stringify(backend.mail.slice(-50), null, 2));
    const d = /^\/__drive\/([A-Za-z0-9_-]+)$/.exec(url.pathname);
    if (d) {
      const f = backend.drive.files.get(d[1]);
      if (!f || f.trashed || !f.bytes) return send(res, 404, 'Not found', 'text/plain');
      res.writeHead(200, { ...cors, 'Content-Type': f.mimeType || 'application/octet-stream' });
      return res.end(f.bytes);
    }
    if (url.pathname === '/') {
      return send(res, 200, `Yog Sakshi backend (Apps Script dev stand-in). Use /exec. Payments: ${fakeRzp ? 'fake Razorpay (test keys)' : props.ALLOW_MOCK_PAYMENTS === 'true' ? 'mock' : 'disabled'}.\n`, 'text/plain; charset=utf-8');
    }
    return send(res, 404, 'Not found', 'text/plain');
  } catch (e) {
    console.error('[dev]', e);
    return send(res, 200, envelopeErr(500, 'Dev server error', 'INTERNAL'));
  }
});

function log(req, label, t0) {
  if (process.env.QUIET) return;
  console.log(`[dev] ${label} ${(performance.now() - t0).toFixed(0)}ms`);
}

if (fakeRzp) setInterval(() => { h.run('reconcilePayments'); save(); }, 10 * 60 * 1000).unref();

server.listen(PORT, () => {
  console.log(`[dev] Apps Script stand-in on http://localhost:${PORT}/exec (data: ${sheetFile})`);
  console.log(`[dev] admin: ${props.ADMIN_EMAIL} / ${props.ADMIN_PASSWORD} · payments: ${fakeRzp ? 'FAKE Razorpay' : props.ALLOW_MOCK_PAYMENTS === 'true' ? 'mock' : 'disabled'}`);
});
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    try {
      saveNow();
    } catch {
      /* ignore */
    }
    process.exit(0);
  });
}
