import fs from 'node:fs';
import path from 'node:path';
import type { Connect, Plugin } from 'vite';
import { composePortal, UPSTREAM_DIR, ADDON_DIR } from '../portal-addon/compose.mjs';

/**
 * Studio team portal at <base>portal/ = client/portal-upstream/ (byte-for-byte copy of the portal repo)
 * + client/portal-addon/website.js + the 3-hook patch (client/portal-addon/compose.mjs). OWNER: Admin/Integration dev.
 *
 *  - `vite build` (not the demo build): writes the composed portal to <outDir>/portal/. A patch anchor that
 *    no longer matches the upstream portal FAILS the build (PortalPatchError) — nothing is published half-patched.
 *  - `vite` (dev): serves the composed portal from memory (recomposed when a source file changes).
 *    Dev only: website.js talks to the dev backend (VITE_API_URL, "/exec"), and PORTAL_DEV_API_URL (set by
 *    `npm run dev`: "/__portal/exec", the mock portal API of backend-gas/dev/server.mjs) replaces the portal's
 *    config.js so no real member data is used. Builds never contain either.
 *  - `vite` / `vite preview`: `<base>portal` → 301 `<base>portal/`, and `<base>portal/` → its index.html
 *    (GitHub Pages does both itself).
 */
export function portalStatic(opts: { emit: boolean }): Plugin {
  let base = '/';
  let outDir = 'dist';
  let isServe = false;
  let cache: { key: string; files: Map<string, Buffer> } | null = null;

  const srcKey = () => {
    const parts: string[] = [];
    for (const dir of [UPSTREAM_DIR, ADDON_DIR]) {
      for (const f of fs.readdirSync(dir)) {
        const st = fs.statSync(path.join(dir, f));
        if (st.isFile()) parts.push(`${dir}/${f}:${st.mtimeMs}:${st.size}`);
      }
    }
    return parts.join('|');
  };
  const devFiles = () => {
    const key = srcKey();
    if (!cache || cache.key !== key) {
      const files = composePortal({ devApiUrl: process.env.VITE_API_URL || undefined });
      const mock = process.env.PORTAL_DEV_API_URL;
      if (mock) files.set('config.js', Buffer.from(`/* DEV ONLY (vite/portal.ts): mock portal API */\nwindow.YS_CONFIG = { apiUrl: ${JSON.stringify(mock)} };\n`));
      cache = { key, files };
    }
    return cache.files;
  };
  const TYPES: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.woff2': 'font/woff2',
    '.webmanifest': 'application/manifest+json',
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/plain; charset=utf-8',
  };

  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    const url = req.url ?? '';
    const q = url.indexOf('?');
    const pathname = q >= 0 ? url.slice(0, q) : url;
    const search = q >= 0 ? url.slice(q) : '';
    const root = `${base}portal`;
    if (pathname === root) {
      res.statusCode = 301;
      res.setHeader('Location', `${root}/${search}`);
      res.end();
      return;
    }
    if (!pathname.startsWith(`${root}/`)) return next();
    if (!isServe) {
      // preview: files are in dist/portal/ already
      if (pathname === `${root}/`) req.url = `${root}/index.html${search}`;
      return next();
    }
    let rel = decodeURIComponent(pathname.slice(root.length + 1)) || 'index.html';
    if (rel.endsWith('/')) rel += 'index.html';
    let files: Map<string, Buffer>;
    try {
      files = devFiles();
    } catch (e) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(String((e as Error).message));
      return;
    }
    const buf = files.get(rel);
    if (!buf) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Not found');
      return;
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', TYPES[path.extname(rel)] ?? 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-cache');
    if (rel === 'sw.js') res.setHeader('Service-Worker-Allowed', `${root}/`);
    res.end(buf);
  };

  return {
    name: 'ys-portal',
    configResolved(c) {
      base = c.base.startsWith('/') ? c.base : '/';
      outDir = path.resolve(c.root, c.build.outDir);
      isServe = c.command === 'serve';
    },
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
    writeBundle() {
      if (!opts.emit) return;
      const files = composePortal(); // throws PortalPatchError → the build fails
      const dest = path.join(outDir, 'portal');
      fs.rmSync(dest, { recursive: true, force: true });
      for (const [rel, buf] of files) {
        const p = path.join(dest, rel);
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, buf);
      }
      console.log(`[portal] studio portal + website add-on → ${path.relative(process.cwd(), dest)}/ (${files.size} files)`);
    },
  };
}
