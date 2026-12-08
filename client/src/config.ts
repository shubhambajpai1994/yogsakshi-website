/**
 * Runtime configuration (NOT bundled): `client/public/config.js` sets `window.__YS_CONFIG__` and is
 * loaded by a plain <script> before the app, so the owner can paste her Apps Script web-app URL in
 * GitHub's web editor and the site redeploys without a code change (docs/backend-gas.md §6).
 *
 *   apiUrl   Apps Script web app ".../exec" URL. "" = no backend yet → public pages use the bundled
 *            live content (research/seed-data.json) and online booking shows the WhatsApp notice.
 *   whatsapp Studio WhatsApp number, digits with country code (used by the "booking unavailable" notice).
 *
 * Dev override: `VITE_API_URL` (e.g. "/exec", proxied by Vite to the local backend-gas dev server)
 * wins over config.js. OWNER: Platform dev.
 */

export interface RuntimeConfig {
  apiUrl?: string;
  whatsapp?: string;
}

declare global {
  interface Window {
    __YS_CONFIG__?: RuntimeConfig;
  }
}

/** Vite base ("/", "/yogsakshi-website/", or "./" for the static demo build). */
export const BASE_URL: string = import.meta.env.BASE_URL || '/';
/** Static demo build (npm run build:demo): API answered in-browser from the bundled seed. */
export const IS_DEMO = import.meta.env.VITE_DEMO === '1';

const DEFAULT_WHATSAPP = '917893751525';

function readRuntime(): RuntimeConfig {
  if (typeof window === 'undefined') return {};
  const c = window.__YS_CONFIG__;
  return c && typeof c === 'object' ? c : {};
}

function normaliseApiUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const v = raw.trim();
  if (!v) return '';
  // Absolute https URL (Apps Script), http://localhost for local testing, or a same-origin path ("/exec").
  if (/^https:\/\//i.test(v) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(v) || /^\/[^/]/.test(v)) return v;
  console.warn('[config] ignoring invalid apiUrl in config.js (must start with https://):', v);
  return '';
}

const runtime = readRuntime();

export const config = {
  /** Backend base URL ("" = not configured). */
  apiUrl: normaliseApiUrl(import.meta.env.VITE_API_URL) || normaliseApiUrl(runtime.apiUrl),
  /** WhatsApp number, digits only, e.g. "917893751525". */
  whatsapp: (typeof runtime.whatsapp === 'string' && runtime.whatsapp.replace(/\D/g, '')) || DEFAULT_WHATSAPP,
} as const;

/** true when a backend URL is configured (or the demo build answers the API in-browser). */
export const isApiConfigured = (): boolean => IS_DEMO || config.apiUrl !== '';

/** "917893751525" → "+91 78937 51525" */
export function whatsappDisplay(digits = config.whatsapp): string {
  const m = digits.match(/^91(\d{5})(\d{5})$/);
  return m ? `+91 ${m[1]} ${m[2]}` : `+${digits}`;
}

/** "https://wa.me/917893751525" (+ optional prefilled text) */
export function whatsappHref(text?: string, digits = config.whatsapp): string {
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/**
 * Prefix an app path with the deploy base for plain <a href>/window.open/iframe use:
 * withBase('/about') → "/yogsakshi-website/about" on GitHub Pages, "/about" on a custom domain.
 * (React Router <Link>/navigate() already apply the basename — don't double-prefix those.)
 */
export function withBase(path: string): string {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  const base = BASE_URL.endsWith('/') ? BASE_URL.slice(0, -1) : BASE_URL;
  if (base === '' || base === '.') return path;
  if (path === base || path.startsWith(base + '/')) return path;
  return base + path;
}

/** React Router basename ("/yogsakshi-website" or undefined for "/" and the relative demo base). */
export const ROUTER_BASENAME: string | undefined =
  BASE_URL.startsWith('/') && BASE_URL !== '/' ? BASE_URL.replace(/\/$/, '') : undefined;
