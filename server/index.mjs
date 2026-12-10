/*
 * Serves the pre-built Yog Sakshi Studio site (client/dist) with clean URLs + SPA fallback.
 * The real backend is Google Apps Script, called from the browser — this server only serves files.
 *
 * Deployed by Hostinger's Git-based Node app (push to main -> auto build -> auto restart):
 *   Build command: npm run build   (builds client/dist via the client workspace)
 *   Entry file:     server/index.mjs
 *   Root directory: repo root (npm workspaces need the root install)
 *
 * OWNER: Platform dev. Keep in sync with the logic this replaced in the one-off Hostinger zip deploy.
 */
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..', 'client', 'dist');

const app = express();
app.disable('x-powered-by');

// Security headers (Hostinger's CDN adds only upgrade-insecure-requests). Safe for Razorpay, Meta Pixel
// and embeds: HTTPS only, no camera/mic/location, no plugins, no <base> hijack, no framing by other sites.
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), usb=(), interest-cohort=()');
  res.setHeader('Content-Security-Policy', "base-uri 'self'; object-src 'none'; frame-ancestors 'self'");
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});

const noCacheFor = (filePath) => {
  const base = path.basename(filePath);
  return /\.html$/.test(filePath) || base === 'config.js' || base === 'sw.js' || base === 'manifest.webmanifest';
};

// Standalone static pages (plain HTML with relative asset paths, not React routes) need a trailing
// slash so "app.js" resolves to /offer/app.js. Redirect /offer -> /offer/ keeping the query (UTM tags).
const STANDALONE_DIRS = new Set(['/offer']);
app.use((req, res, next) => {
  if (STANDALONE_DIRS.has(req.path)) {
    const q = req.originalUrl.slice(req.path.length);
    return res.redirect(301, req.path + '/' + q);
  }
  next();
});

// Hashed, content-addressed build assets: safe to cache forever.
app.use('/assets', express.static(path.join(ROOT, 'assets'), { immutable: true, maxAge: '365d' }));

app.use(express.static(ROOT, {
  redirect: false,
  index: false,
  setHeaders(res, filePath) { if (noCacheFor(filePath)) res.setHeader('Cache-Control', 'no-cache'); },
}));

// Clean URLs (per-route prerendered index.html, e.g. /about -> about/index.html) + SPA fallback.
app.get('*', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  const clean = req.path.replace(/\/+$/, '');
  if (clean) {
    const page = path.join(ROOT, clean, 'index.html');
    if (page.startsWith(ROOT + path.sep) && fs.existsSync(page)) return res.sendFile(page);
  }
  res.sendFile(path.join(ROOT, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Yog Sakshi site listening on ' + PORT));
