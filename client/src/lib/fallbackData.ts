/**
 * Offline fallback for PUBLIC reads (docs/backend-gas.md §6): when the backend URL is not set,
 * or the Apps Script backend is unreachable / slower than 8 s, public pages render from the bundled
 * live content (research/seed-data.json), exactly like the site looks today.
 * The seed is loaded lazily (separate chunk) so it costs nothing while the backend is healthy.
 * Only the read-only public GET routes below have a fallback; writes never fall back.
 * OWNER: Platform dev.
 */
import { handleMock } from '../../vite/mockRoutes';

const FALLBACK_PATHS = new Set([
  '/site-content',
  '/pricing',
  '/class-schedule/group',
  '/testimonials',
  '/faqs',
  '/blog',
  '/instagram/feed',
  '/popup-banner',
]);

export function hasFallback(path: string): boolean {
  return FALLBACK_PATHS.has(path) || /^\/blog\/[^/]+$/.test(path);
}

let seedPromise: Promise<Record<string, unknown>> | null = null;
const loadSeed = () =>
  (seedPromise ??= import('../../../research/seed-data.json').then((m) => (m.default ?? m) as Record<string, unknown>));

/** Bundled data for a public GET path, or `undefined` when there is none (e.g. unknown blog id). */
export async function fallbackFor(path: string): Promise<{ status: number; data: unknown } | undefined> {
  if (!hasFallback(path)) return undefined;
  const seed = await loadSeed();
  const r = handleMock('GET', path, {}, seed);
  return { status: r.status, data: r.body };
}
