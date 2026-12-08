#!/usr/bin/env node
/**
 * Download the live site's static assets into client/public/.
 *
 *   npm run fetch-assets                 # skip files that already exist
 *   npm run fetch-assets -- --force      # re-download everything
 *   npm run fetch-assets -- --origin=https://yogsakshi.com --concurrency=6
 *   (also --manifest=<file> --out=<dir>, relative to the repo root)
 *
 * Reads scripts/asset-manifest.json. Accepted shapes:
 *   ["/images/a.png", ...]
 *   { "assets": [ "/images/a.png" | { "path": "/images/a.png" } | { "src": ... } ] }
 *   { "<group>": [ ...same items... ], ... }   (all arrays are merged)
 * Node 18+ (global fetch), no dependencies.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  }),
);
const MANIFEST = path.resolve(ROOT, String(args.manifest ?? 'scripts/asset-manifest.json'));
const PUBLIC_DIR = path.resolve(ROOT, String(args.out ?? 'client/public'));
const ORIGIN = String(args.origin ?? 'https://yogsakshi.com').replace(/\/$/, '');
const FORCE = Boolean(args.force);
const CONCURRENCY = Math.max(1, Number(args.concurrency ?? 4));
const RETRIES = 3;

function collectPaths(node, out = new Set()) {
  if (typeof node === 'string') {
    out.add(node);
  } else if (Array.isArray(node)) {
    node.forEach((n) => collectPaths(n, out));
  } else if (node && typeof node === 'object') {
    const p = node.path ?? node.src ?? node.url;
    if (typeof p === 'string') out.add(p);
    else Object.values(node).forEach((v) => (typeof v === 'object' ? collectPaths(v, out) : undefined));
  }
  return out;
}

/** "/images/x.png", "images/x.png" or "https://yogsakshi.com/images/x.png" -> "/images/x.png" (or null if unsafe/foreign). */
function normalise(p) {
  let pathname = p.trim();
  if (/^https?:\/\//i.test(pathname)) {
    const u = new URL(pathname);
    if (u.origin !== new URL(ORIGIN).origin) return null;
    pathname = u.pathname;
  }
  pathname = pathname.split('?')[0].split('#')[0];
  if (!pathname.startsWith('/')) pathname = '/' + pathname;
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const local = path.resolve(PUBLIC_DIR, '.' + pathname);
  if (!local.startsWith(PUBLIC_DIR + path.sep)) return null; // traversal guard
  if (pathname.endsWith('/')) return null;
  return pathname;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function download(pathname) {
  const dest = path.join(PUBLIC_DIR, pathname);
  if (!FORCE && existsSync(dest) && statSync(dest).size > 0) return 'skipped';

  const url = ORIGIN + pathname.split('/').map(encodeURIComponent).join('/');
  let lastErr;
  for (let attempt = 1; attempt <= RETRIES; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'yogsakshi-fetch-assets/1.0' } });
      if (res.status === 404) throw Object.assign(new Error('404 Not Found'), { fatal: true });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const type = res.headers.get('content-type') ?? '';
      // SPA hosts answer unknown paths with index.html — don't save that as an image.
      if (type.includes('text/html')) throw Object.assign(new Error('got HTML (missing on server?)'), { fatal: true });
      const buf = Buffer.from(await res.arrayBuffer());
      mkdirSync(path.dirname(dest), { recursive: true });
      const tmp = `${dest}.part`;
      writeFileSync(tmp, buf);
      renameSync(tmp, dest);
      return 'downloaded';
    } catch (err) {
      lastErr = err;
      if (err.fatal) break;
      await sleep(500 * attempt);
    }
  }
  try {
    unlinkSync(`${dest}.part`);
  } catch {
    /* nothing to clean */
  }
  throw lastErr;
}

async function main() {
  if (typeof fetch !== 'function') {
    console.error('fetch-assets needs Node 18+ (global fetch).');
    process.exit(1);
  }
  if (!existsSync(MANIFEST)) {
    console.warn(`No manifest at ${path.relative(ROOT, MANIFEST)} — nothing to download.`);
    return;
  }

  let manifest;
  try {
    manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  } catch (err) {
    console.error(`Could not parse ${path.relative(ROOT, MANIFEST)}: ${err.message}`);
    process.exit(1);
  }

  const raw = [...collectPaths(manifest)];
  const paths = [...new Set(raw.map(normalise).filter(Boolean))].sort();
  const rejected = raw.length - paths.length;
  console.log(`Fetching ${paths.length} assets from ${ORIGIN} into ${path.relative(ROOT, PUBLIC_DIR) || PUBLIC_DIR}${FORCE ? ' (force)' : ''}...`);
  if (rejected > 0) console.log(`(ignored ${rejected} duplicate/foreign/unsafe entries)`);

  const counts = { downloaded: 0, skipped: 0, failed: 0 };
  const failures = [];
  let next = 0;
  async function worker() {
    while (next < paths.length) {
      const p = paths[next++];
      try {
        const result = await download(p);
        counts[result]++;
        if (result === 'downloaded') console.log(`  ✓ ${p}`);
      } catch (err) {
        counts.failed++;
        failures.push(`${p} — ${err.message}`);
        console.log(`  ✗ ${p} (${err.message})`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, paths.length) }, worker));

  console.log(`\nDone: ${counts.downloaded} downloaded, ${counts.skipped} already present, ${counts.failed} failed.`);
  if (failures.length) {
    console.log('Failed:\n  ' + failures.join('\n  '));
    process.exitCode = 1;
  }
}

main();
