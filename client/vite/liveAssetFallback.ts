import fs from 'node:fs';
import path from 'node:path';
import type { Connect, Plugin } from 'vite';

export interface LiveAssetFallbackOptions {
  /** Directory that would contain the asset (Vite `publicDir`). */
  publicDir: string;
  /** Live origin to redirect to. */
  origin?: string;
  /** Path prefixes / exact paths that may fall back to the live site. */
  match?: (pathname: string) => boolean;
}

const defaultMatch = (p: string) =>
  p.startsWith('/images/') || p === '/Edensor-FREE.otf' || p.startsWith('/favicon') || p.startsWith('/apple-touch-icon');

/**
 * Dev/preview helper: a request for a public asset (e.g. `/images/sakshi.JPG`)
 * that does NOT exist in `client/public` is answered with a 302 to
 * `https://yogsakshi.com<path>`. So the site renders with the real images
 * before `npm run fetch-assets` has been run. Once the file exists locally,
 * Vite serves it normally and this middleware does nothing.
 */
export function liveAssetFallback(opts: LiveAssetFallbackOptions): Plugin {
  const origin = (opts.origin ?? 'https://yogsakshi.com').replace(/\/$/, '');
  const match = opts.match ?? defaultMatch;
  const publicRoot = path.resolve(opts.publicDir);

  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const rawUrl = req.url ?? '/';
    const qIndex = rawUrl.indexOf('?');
    const rawPath = qIndex === -1 ? rawUrl : rawUrl.slice(0, qIndex);

    let pathname: string;
    try {
      pathname = decodeURIComponent(rawPath);
    } catch {
      return next();
    }
    if (!match(pathname)) return next();

    const filePath = path.resolve(publicRoot, '.' + pathname);
    // Path traversal guard: must stay inside public/.
    if (!filePath.startsWith(publicRoot + path.sep)) return next();
    if (fs.existsSync(filePath)) return next();

    res.statusCode = 302;
    res.setHeader('Location', origin + rawUrl);
    res.setHeader('Cache-Control', 'no-store');
    res.end();
  };

  return {
    name: 'live-asset-fallback',
    apply: () => true,
    configureServer(server) {
      // Registered directly (not in a returned hook) so it runs BEFORE Vite's
      // static/SPA middlewares, which would otherwise answer with index.html.
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
