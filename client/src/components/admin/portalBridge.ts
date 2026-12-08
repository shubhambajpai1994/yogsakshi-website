/**
 * The website admin lives inside the studio team portal (<base>portal/, "Website" nav group, Admin role).
 * This module decides how /admin is shown and talks to the portal. OWNER: Admin/Integration dev.
 * Docs: docs/portal-integration.md. The portal side is client/portal-addon/website.js — keep tabForPath() and
 * the message types in sync with it.
 *
 *  - embed      inside the portal's website frame (`?embed=1`, frame name "ys-web"): no sidebar / top bar /
 *               bottom nav; navigation, unsaved changes and sign-in go through postMessage.
 *  - standalone `/admin?standalone=1` (remembered for this browser tab), the static demo build, or no portal
 *               (never redirect inside a frame): the full website admin with its own sidebar — the escape hatch.
 *  - redirect   everything else: /admin/<screen> → <base>portal/#/web-<screen>.
 */
import { IS_DEMO, withBase } from '@/config';

export type AdminMode = 'embed' | 'standalone' | 'redirect';

export const PORTAL_FRAME_NAME = 'ys-web';
const STANDALONE_KEY = 'ys_admin_standalone'; // sessionStorage
const GOTO_KEY = 'ys_web_goto'; // sessionStorage, read by website.js

function inFrame(): boolean {
  try {
    return window.parent !== window;
  } catch {
    return true;
  }
}

function computeMode(): AdminMode {
  if (typeof window === 'undefined') return 'standalone';
  const q = new URLSearchParams(window.location.search);
  if (inFrame() && (q.get('embed') === '1' || window.name === PORTAL_FRAME_NAME)) return 'embed';
  if (IS_DEMO || inFrame()) return 'standalone';
  try {
    if (q.get('standalone') === '1') sessionStorage.setItem(STANDALONE_KEY, '1');
    if (sessionStorage.getItem(STANDALONE_KEY) === '1') return 'standalone';
  } catch {
    if (q.get('standalone') === '1') return 'standalone';
  }
  return 'redirect';
}

/** Fixed for the life of the page: in-app navigation drops `?embed=1` / `?standalone=1`, the mode stays. */
export const ADMIN_MODE: AdminMode = computeMode();
export const IS_EMBED = ADMIN_MODE === 'embed';

/** sso=<status> on the frame URL: the portal's single sign-on already failed (401 / 403 / 502 …). */
export const INITIAL_SSO_STATUS: number | null = (() => {
  if (!IS_EMBED) return null;
  const v = Number(new URLSearchParams(window.location.search).get('sso'));
  return Number.isFinite(v) && v > 0 ? v : null;
})();

/** Router path ("/admin/pages/about") → portal tab ("web-pages"). Same rules as website.js. */
export function tabForPath(path: string): string {
  const seg = path.replace(/^\/admin\/?/, '').split(/[/?#]/)[0] ?? '';
  if (!seg) return 'web-dashboard';
  if (seg === 'popup-banner') return 'web-popup';
  if (seg === 'instagram' || seg === 'video-gallery') return 'web-testimonials';
  if (seg === 'hero-images') return 'web-pages';
  const known = ['bookings', 'leads', 'enquiries', 'testimonials', 'schedule', 'pricing', 'coupons', 'pages', 'faqs', 'blog', 'guide'];
  return known.includes(seg) ? `web-${seg}` : 'web-dashboard';
}

/** Default screen of each tab (website.js SCREENS): a deep link that is just the default needs no hand-over. */
const TAB_DEFAULT: Record<string, string> = { 'web-dashboard': '/admin', 'web-pages': '/admin/pages/home', 'web-popup': '/admin/popup-banner' };

/** Portal URL for an admin path: "/admin/bookings" → "<base>portal/#/web-bookings". */
export function portalUrlFor(path = '/admin'): string {
  return `${withBase('/portal/')}#/${tabForPath(path)}`;
}

/** /admin/<screen> → the portal tab showing that screen (the exact path is handed over in sessionStorage). */
export function redirectToPortal(path: string, search: string): void {
  const tab = tabForPath(path);
  const clean = new URLSearchParams(search);
  clean.delete('standalone');
  clean.delete('embed');
  const qs = clean.toString();
  const full = path.replace(/\/+$/, '') + (qs ? `?${qs}` : '');
  const def = TAB_DEFAULT[tab] ?? `/admin/${tab.replace(/^web-/, '')}`;
  try {
    if (full && full !== def) sessionStorage.setItem(GOTO_KEY, full);
    else sessionStorage.removeItem(GOTO_KEY);
  } catch {
    /* private mode: the tab's default screen opens */
  }
  window.location.replace(portalUrlFor(path));
}

/* ------------------------------------------------------------------------ */
/* postMessage bridge (embed mode)                                           */
/* ------------------------------------------------------------------------ */

export type ToPortal =
  | { type: 'ready' }
  | { type: 'route'; path: string; title?: string }
  | { type: 'dirty'; dirty: boolean }
  | { type: 'signin-needed'; reason: 'no-token' | 'unauthorized' };

export type FromPortal = { type: 'navigate'; path: string } | { type: 'sso'; ok: boolean; status: number; code: string; error: string };

export function postToPortal(msg: ToPortal): void {
  if (!IS_EMBED) return;
  try {
    window.parent.postMessage({ source: 'ys-web', ...msg }, window.location.origin);
  } catch {
    /* parent gone */
  }
}

/** Messages from the portal page (same origin, our parent only). Returns an unsubscribe function. */
export function onPortalMessage(fn: (m: FromPortal) => void): () => void {
  const handler = (e: MessageEvent) => {
    if (e.origin !== window.location.origin || e.source !== window.parent) return;
    const m = e.data as (FromPortal & { source?: string }) | null;
    if (!m || m.source !== 'ys-portal' || typeof m.type !== 'string') return;
    fn(m);
  };
  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}

/** Why automatic sign-in from the portal did not work, for the email + password screen. */
export function ssoNotice(status: number | null | undefined, error?: string): string {
  if (status === 403) return 'Your studio portal role cannot open the website screens. Sign in with the website admin email and password.';
  if (status === 401) return 'Your studio portal session could not be used for the website. Sign in to the portal again, or sign in here with the website admin email and password.';
  if (status === 429) return 'Too many sign-in attempts from the portal. Wait 15 minutes, or sign in here with the website admin email and password.';
  if (status === 503) return `${error || 'Single sign-on is not set up on the website backend.'} You can still sign in with the website admin email and password.`;
  return 'The website could not check your studio sign-in right now (the studio portal did not answer). Sign in with the website admin email and password, or try again in a minute.';
}
