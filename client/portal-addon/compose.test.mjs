/**
 * The published portal = upstream + website add-on (compose.mjs). Run: node --test client/portal-addon/compose.test.mjs
 * (part of `npm test`). The browser checks (every portal tab for every role, pixel-compared with the untouched
 * portal; SSO; CRUD in each website screen) are described in docs/portal-integration.md → "Testing".
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { ADDON_DIR, composePortal, PATCH, patchText, PortalPatchError, readTree, UPSTREAM_DIR } from './compose.mjs';

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

test('every upstream file is published byte for byte, except the 2 patched ones; website.js is added', () => {
  const up = readTree(UPSTREAM_DIR);
  const out = composePortal();
  const patched = new Set(PATCH.map((p) => p.file));
  assert.deepEqual([...patched].sort(), ['app.js', 'index.html']);
  for (const [f, buf] of up) {
    assert.ok(out.has(f), `missing ${f}`);
    if (!patched.has(f)) assert.equal(sha(out.get(f)), sha(buf), `${f} changed`);
  }
  assert.deepEqual([...out.keys()].filter((f) => !up.has(f)), ['website.js']);
  assert.equal(sha(out.get('website.js')), sha(fs.readFileSync(path.join(ADDON_DIR, 'website.js'))));
  assert.equal(fs.readFileSync(path.join(UPSTREAM_DIR, 'config.js'), 'utf8'), out.get('config.js').toString(), "the portal's own config.js (its Apps Script) is kept");
});

test('the patch only adds: removing the inserted text gives the upstream file back', () => {
  const out = composePortal();
  for (const file of ['index.html', 'app.js']) {
    let text = out.get(file).toString('utf8');
    for (const p of PATCH.filter((x) => x.file === file)) {
      if (p.before) text = text.replace(p.before, '');
      if (p.after) text = text.replace(p.after, '');
      if (p.replace) text = text.replace(p.replace, p.anchor);
    }
    assert.equal(text, fs.readFileSync(path.join(UPSTREAM_DIR, file), 'utf8'), file);
  }
  const html = out.get('index.html').toString();
  assert.ok(html.indexOf('src="../config.js"') < html.indexOf('src="website.js"') && html.indexOf('src="website.js"') < html.indexOf('src="app.js"'), 'script order');
});

test('patched app.js and website.js are valid scripts', () => {
  const out = composePortal();
  new vm.Script(out.get('app.js').toString(), { filename: 'app.js' });
  new vm.Script(out.get('website.js').toString(), { filename: 'website.js' });
});

test('a moved anchor fails loudly (never a half-patched portal)', () => {
  const app = fs.readFileSync(path.join(UPSTREAM_DIR, 'app.js'), 'utf8');
  assert.throws(() => patchText('app.js', app.replace("const roleLabel = (r) =>", 'const roleLabel = (role) =>')), PortalPatchError);
  assert.throws(() => patchText('app.js', app + '\n' + PATCH[2].anchor), /found 2 times/);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-compose-'));
  try {
    for (const [f, buf] of readTree(UPSTREAM_DIR)) fs.writeFileSync(path.join(tmp, f), buf);
    fs.writeFileSync(path.join(tmp, 'index.html'), fs.readFileSync(path.join(tmp, 'index.html'), 'utf8').replace('<script src="app.js"></script>', '<script defer src="app.js"></script>'));
    assert.throws(() => composePortal({ upstreamDir: tmp }), /index\.html/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('dev only: devApiUrl adds a one-line prelude to website.js, builds never do', () => {
  assert.ok(!composePortal().get('website.js').toString().includes('__YS_WEB_DEV_API__ ='));
  assert.match(composePortal({ devApiUrl: '/exec' }).get('website.js').toString().split('\n')[0], /^window\.__YS_WEB_DEV_API__ = "\/exec";$/);
});

test('website.js: tabs for Admin only, tab ⇄ path mapping (same rules as client/src/components/admin/portalBridge.ts)', () => {
  const ctx = { URL, window: {}, document: { addEventListener() {} }, location: { href: 'https://x.github.io/site/portal/', origin: 'https://x.github.io', hash: '' } };
  ctx.window.addEventListener = () => {};
  vm.runInNewContext(fs.readFileSync(path.join(ADDON_DIR, 'website.js'), 'utf8'), Object.assign(ctx, { window: ctx.window }), { filename: 'website.js' });
  const A = ctx.window.YSWebsiteAddon;
  const cases = {
    '/admin': 'web-dashboard', '/admin/': 'web-dashboard', '/admin/bookings': 'web-bookings', '/admin/leads': 'web-leads', '/admin/enquiries?x=1': 'web-enquiries',
    '/admin/pages/about': 'web-pages', '/admin/hero-images': 'web-pages', '/admin/popup-banner': 'web-popup', '/admin/instagram': 'web-testimonials',
    '/admin/video-gallery': 'web-testimonials', '/admin/guide': 'web-guide', '/admin/nope': 'web-dashboard',
  };
  for (const [p, t] of Object.entries(cases)) assert.equal(A.tabForPath(p), t, p);
  const TABS = {};
  const IC = {};
  const head = { appendChild() {} };
  ctx.document.createElement = () => ({});
  ctx.document.head = head;
  ctx.document.getElementById = () => null;
  ctx.sessionStorage = { getItem: () => null, removeItem() {} };
  ctx.window.sessionStorage = ctx.sessionStorage;
  const api = A.init({ TABS, IC, view: () => null, ask: async () => true, toast() {}, setBadge() {}, go() {} });
  const keys = Object.keys(TABS);
  assert.equal(keys.length, 13);
  for (const k of keys) {
    assert.match(k, /^web-/);
    assert.equal(JSON.stringify(TABS[k].roles), '["Admin"]');
    assert.ok(IC[TABS[k].icon], `icon for ${k}`);
  }
  const nav = api.navGroup(['overview', ...keys], (k) => `<b>${k}</b>`);
  assert.match(nav, /^<div class="group">Website<\/div><b>web-dashboard<\/b>/);
  assert.equal(api.navGroup(['renewals'], (k) => k), '', 'no Website group without website tabs');
});
