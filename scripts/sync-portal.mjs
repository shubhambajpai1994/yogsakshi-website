#!/usr/bin/env node
/**
 * Studio team portal → website.
 *
 *   npm run sync-portal                    pull the latest portal from GitHub into client/portal-upstream/ (byte for byte)
 *                                          and check that the website add-on patch still applies
 *   npm run sync-portal -- --ref <sha>     pull a specific branch / tag / commit
 *   npm run sync-portal -- --from <dir>    take the portal from a local folder (a clone) instead of GitHub
 *   npm run sync-portal -- --check         only compare client/portal-upstream/ with GitHub (or --from) and
 *                                          check the patch; changes nothing. Exit 1 when behind or the patch fails.
 *   npm run sync-portal -- --verify-dist   after a build: client/dist/portal/ must be exactly
 *                                          upstream + client/portal-addon/website.js + the patch (sha256)
 *
 * client/portal-upstream/ is the portal repo (https://github.com/queriesyogsakshi-oss/yogsakshi-portal) UNCHANGED,
 * including its config.js (its own Apps Script). The website build publishes it at <base>portal/ with the
 * add-on (client/portal-addon/compose.mjs: website.js + 3 small hooks in index.html / app.js, Admin role only).
 * If an upstream change moves one of the hook lines, this script FAILS (exit 2) and client/portal-upstream/ is
 * left as it was: update PATCH in client/portal-addon/compose.mjs, then run it again.
 * Never edit client/portal-upstream/ by hand. Docs: docs/portal-integration.md.
 *
 * Source: env PORTAL_REPO (default queriesyogsakshi-oss/yogsakshi-portal). Uses `git clone --depth 1`,
 * falls back to the GitHub tarball (curl + tar) when git is not available.
 */
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { composePortal, PortalPatchError, readTree, SKIP } from '../client/portal-addon/compose.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEST = path.join(ROOT, 'client', 'portal-upstream');
const REPO = process.env.PORTAL_REPO || 'queriesyogsakshi-oss/yogsakshi-portal';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : undefined;
};
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

/** Differences going from tree b to tree a ("added" = only in a, "removed" = only in b). Trees: Map(path → Buffer). */
function compare(a, b) {
  const diff = [];
  for (const [f, buf] of a) if (!b.has(f)) diff.push(`added    ${f}`);
  else if (sha(b.get(f)) !== sha(buf)) diff.push(`changed  ${f}`);
  for (const f of b.keys()) if (!a.has(f)) diff.push(`removed  ${f}`);
  return diff;
}

function fail(msg, code = 1) {
  console.error(msg);
  process.exit(code);
}

/** Checks that the add-on patch applies to `dir`. Exits 2 (loudly) when it doesn't. */
function checkPatch(dir, label) {
  try {
    const files = composePortal({ upstreamDir: dir });
    console.log(`Website add-on patch applies to ${label} (${files.size} files published at <base>portal/).`);
    return files;
  } catch (e) {
    if (e instanceof PortalPatchError) {
      fail(`\n✖ ${e.message}\n\nNothing was changed. The website build would fail the same way.`, 2);
    }
    throw e;
  }
}

if (flag('--verify-dist')) {
  const dist = path.resolve(ROOT, opt('--dist') || 'client/dist', 'portal');
  if (!fs.existsSync(dist)) fail(`${path.relative(ROOT, dist)}/ not found — run a build first (npm run build:pages).`);
  const want = checkPatch(DEST, 'client/portal-upstream/');
  const diff = compare(readTree(dist), want);
  if (diff.length) fail(`${path.relative(ROOT, dist)}/ is not upstream + add-on:\n  ${diff.join('\n  ')}`);
  const up = readTree(DEST);
  const same = [...up.keys()].filter((f) => want.has(f) && sha(want.get(f)) === sha(up.get(f))).length;
  console.log(`${path.relative(ROOT, dist)}/ = upstream + add-on (${want.size} files, sha256; ${same} of ${up.size} upstream files byte-identical, the rest patched).`);
  process.exit(0);
}

function fetchRepo(ref) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-portal-'));
  const dir = path.join(tmp, 'repo');
  const url = `https://github.com/${REPO}.git`;
  const isSha = ref && /^[0-9a-f]{7,40}$/i.test(ref);
  try {
    execFileSync('git', ['clone', '--quiet', '--depth', '1', ...(ref && !isSha ? ['--branch', ref] : []), url, dir], { stdio: ['ignore', 'ignore', 'inherit'] });
    if (isSha) {
      execFileSync('git', ['-C', dir, 'fetch', '--quiet', '--depth', '1', 'origin', ref], { stdio: ['ignore', 'ignore', 'inherit'] });
      execFileSync('git', ['-C', dir, 'checkout', '--quiet', 'FETCH_HEAD'], { stdio: ['ignore', 'ignore', 'inherit'] });
    }
    const head = execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD']).toString().trim();
    return { dir, tmp, rev: `${REPO}@${head.slice(0, 12)}` };
  } catch (e) {
    if (e && e.code !== 'ENOENT') console.warn(`git clone failed (${String(e.message).split('\n')[0]}); trying the GitHub tarball…`);
  }
  const tgz = path.join(tmp, 'portal.tgz');
  execFileSync('curl', ['-fsSL', '-o', tgz, `https://codeload.github.com/${REPO}/tar.gz/${ref || 'HEAD'}`], { stdio: ['ignore', 'ignore', 'inherit'] });
  fs.mkdirSync(dir);
  execFileSync('tar', ['-xzf', tgz, '-C', dir, '--strip-components=1']);
  return { dir, tmp, rev: `${REPO}@${ref || 'HEAD'} (tarball)` };
}

function copyTree(src, dst) {
  fs.rmSync(dst, { recursive: true, force: true });
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyTree(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}

const from = opt('--from');
const src = from ? { dir: path.resolve(from), tmp: null, rev: path.resolve(from) } : fetchRepo(opt('--ref'));
try {
  if (!fs.existsSync(path.join(src.dir, 'index.html')) || !fs.existsSync(path.join(src.dir, 'app.js'))) {
    fail(`${src.rev} does not look like the studio portal (no index.html / app.js).`);
  }
  const upstream = readTree(src.dir);
  const diff = compare(upstream, readTree(DEST));
  checkPatch(src.dir, src.rev); // before touching anything
  if (flag('--check')) {
    console.log(diff.length ? `client/portal-upstream/ is behind ${src.rev}:\n  ${diff.join('\n  ')}` : `client/portal-upstream/ matches ${src.rev}.`);
    process.exit(diff.length ? 1 : 0);
  }
  if (!diff.length) {
    console.log(`Already up to date with ${src.rev} (${upstream.size} files).`);
  } else {
    copyTree(src.dir, DEST);
    const after = compare(upstream, readTree(DEST));
    if (after.length) fail('copy verification failed:\n  ' + after.join('\n  '));
    console.log(`Updated client/portal-upstream/ to ${src.rev}:\n  ${diff.join('\n  ')}`);
    console.log('Commit the changes and push: the website redeploys with the new portal (website tabs included).');
  }
} finally {
  if (src.tmp) fs.rmSync(src.tmp, { recursive: true, force: true });
}
