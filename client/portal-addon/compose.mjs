/**
 * Builds the portal that the website serves at <base>portal/ from
 *
 *   client/portal-upstream/   the studio team portal, byte-for-byte as on GitHub (never edited here)
 *   client/portal-addon/website.js   the "Website" nav group (website admin screens, Admin role only)
 *   + the PATCH below          3 tiny insertions into the upstream index.html / app.js
 *
 * Used by scripts/sync-portal.mjs (check + --verify-dist) and client/vite/portal.ts (dev server + build).
 * Every anchor must be found EXACTLY ONCE in the upstream file, otherwise composing throws
 * PortalPatchError: a portal update that moved one of these lines must be looked at by a developer
 * (update the anchor here, run `npm run sync-portal -- --check`), never silently skipped.
 * OWNER: Admin/Integration dev. Docs: docs/portal-integration.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const UPSTREAM_DIR = path.resolve(HERE, '..', 'portal-upstream');
export const ADDON_DIR = HERE;
/** Files of client/portal-addon/ that are published inside the portal (besides the patched upstream files). */
export const ADDON_FILES = ['website.js'];
/** Files of the upstream repo that are never published (git metadata). */
export const SKIP = new Set(['.git', '.github', '.gitignore', '.gitattributes', '.DS_Store']);

/**
 * The whole patch. `anchor` is an exact substring of the upstream file; `insert` goes right `before` or
 * `after` it (`replace` swaps it). Keep these small: everything else lives in website.js.
 */
export const PATCH = [
  {
    file: 'index.html',
    why: 'load the website config (window.__YS_CONFIG__.apiUrl, for single sign-on) and the add-on before the portal app',
    anchor: '<script src="app.js"></script>',
    before: '<script src="../config.js"></script>\n<script src="website.js"></script>\n',
  },
  {
    file: 'app.js',
    why: 'register the website tabs (roles: Admin) in TABS, right after TABS / myTabs / roleLabel are defined',
    anchor: "  const roleLabel = (r) => (r === 'Admin' ? 'Full access' : r === 'Renewals' ? 'Renewals' : 'Trainer');\n",
    after:
      '  /* [website add-on] Website tabs for the Admin role: client/portal-addon/website.js (website repo). */\n' +
      '  const WEB = window.YSWebsiteAddon ? window.YSWebsiteAddon.init({ TABS: TABS, IC: IC, view: view, ask: ask, toast: toast, setBadge: setBadge, go: function (k) { go(k); } }) : null;\n',
  },
  {
    file: 'app.js',
    why: 'add the "Website" nav group after the Admin groups (Overview…, Studio, Reach out)',
    anchor: "'<div class=\"group\">Reach out</div>' + g3.map(navBtn).join('');",
    replace: "'<div class=\"group\">Reach out</div>' + g3.map(navBtn).join('') + (WEB ? WEB.navGroup(keys, navBtn) : '');",
  },
];

export class PortalPatchError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PortalPatchError';
  }
}

const count = (hay, needle) => {
  let n = 0;
  for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + needle.length)) n++;
  return n;
};

/** Applies PATCH to one upstream file's text. Throws PortalPatchError when an anchor is missing or ambiguous. */
export function patchText(file, text) {
  let out = text;
  for (const p of PATCH.filter((x) => x.file === file)) {
    const n = count(out, p.anchor);
    if (n !== 1) {
      throw new PortalPatchError(
        `portal patch: the anchor for "${p.why}" was found ${n} times in ${file} (expected exactly once).\n` +
          `  anchor: ${JSON.stringify(p.anchor)}\n` +
          '  The upstream portal changed. Update PATCH in client/portal-addon/compose.mjs, then run `npm run sync-portal -- --check`.',
      );
    }
    const i = out.indexOf(p.anchor);
    const end = i + p.anchor.length;
    if (p.replace != null) out = out.slice(0, i) + p.replace + out.slice(end);
    else if (p.before != null) out = out.slice(0, i) + p.before + out.slice(i);
    else out = out.slice(0, end) + p.after + out.slice(end);
  }
  return out;
}

/** relative path → Buffer for every file under dir (git metadata skipped). */
export function readTree(dir) {
  const out = new Map();
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) out.set(path.relative(dir, p).split(path.sep).join('/'), fs.readFileSync(p));
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return out;
}

/**
 * The served portal: Map(relative path → Buffer). Upstream files are copied byte for byte except the
 * patched ones; the add-on files are added. `opts.devApiUrl` (vite dev server only, never in a build) makes
 * website.js use the dev backend ("/exec") instead of the URL in the website's config.js.
 */
export function composePortal({ upstreamDir = UPSTREAM_DIR, addonDir = ADDON_DIR, devApiUrl } = {}) {
  const files = readTree(upstreamDir);
  if (!files.has('index.html') || !files.has('app.js')) {
    throw new PortalPatchError(`portal patch: ${upstreamDir} does not look like the studio portal (no index.html / app.js).`);
  }
  for (const f of new Set(PATCH.map((p) => p.file))) {
    files.set(f, Buffer.from(patchText(f, files.get(f).toString('utf8')), 'utf8'));
  }
  for (const f of ADDON_FILES) {
    if (files.has(f)) throw new PortalPatchError(`portal patch: the upstream portal now has its own ${f}; rename the add-on file.`);
    let buf = fs.readFileSync(path.join(addonDir, f));
    if (devApiUrl && f === 'website.js') buf = Buffer.concat([Buffer.from(`window.__YS_WEB_DEV_API__ = ${JSON.stringify(devApiUrl)};\n`), buf]);
    files.set(f, buf);
  }
  return files;
}
