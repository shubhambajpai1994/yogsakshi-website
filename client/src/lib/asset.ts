/**
 * Asset URL helpers.
 *
 * Site images are referenced by their ORIGINAL live paths ("/images/sakshi.JPG").
 *  - dev: served from client/public if fetched, else the Vite liveAssetFallback
 *    plugin 302s to https://yogsakshi.com/<path>.
 *  - build: served from client/public (run `npm run fetch-assets` first), or
 *    set VITE_ASSET_ORIGIN=https://yogsakshi.com to hot-link the live site.
 */
const ASSET_ORIGIN = (import.meta.env.VITE_ASSET_ORIGIN ?? '').replace(/\/$/, '');
/**
 * Deploy base for public files: "" on "/" (custom domain), "/yogsakshi-website" on GitHub Pages,
 * "." in the static demo (relative). Platform dev: sub-path deploys, see lib/basePath.ts.
 */
const BASE_PREFIX = ASSET_ORIGIN ? '' : (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

/** Site asset path -> URL. Absolute URLs, data:/blob: URLs and /uploads/* pass through. */
export function asset(path: string): string {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path) || path.startsWith('/uploads/')) return path;
  const p = path.startsWith('/') ? path : `/${path}`;
  if (BASE_PREFIX.startsWith('/') && p.startsWith(`${BASE_PREFIX}/`)) return p; // already prefixed
  try {
    // normalise: encode spaces etc. without double-encoding existing %XX
    return ASSET_ORIGIN + BASE_PREFIX + encodeURI(decodeURI(p));
  } catch {
    return ASSET_ORIGIN + BASE_PREFIX + p;
  }
}

/**
 * Admin/CMS media (Cloudinary URLs, "/uploads/..", or a site path) -> URL.
 * Optional Cloudinary width transform for responsive thumbnails.
 */
export function mediaUrl(src: string | null | undefined, opts: { width?: number } = {}): string {
  if (!src) return '';
  if (opts.width && src.includes('res.cloudinary.com') && src.includes('/upload/')) {
    return src.replace('/upload/', `/upload/f_auto,q_auto,w_${opts.width}/`);
  }
  return asset(src);
}

/**
 * Live Cloudinary width transform (popup banner / offer strip): inserts or replaces
 * `f_auto,q_auto,w_<N>/` right after `/image/upload/`. Non-Cloudinary URLs are unchanged.
 */
export function cloudinaryWidth(src: string, width: number): string {
  return src.replace(
    /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(f_auto,q_auto,w_\d+\/)?/,
    `$1f_auto,q_auto,w_${width}/`,
  );
}

/** Promo link validator (live): '' or "/path" (not "//" or "/\\") or a valid https URL, no whitespace. */
export function isValidPromoLink(link: string): boolean {
  if (link === '') return true;
  if (/\s/.test(link)) return false;
  if (link.startsWith('/')) return !link.startsWith('//') && !link.startsWith('/\\');
  try {
    return new URL(link).protocol === 'https:';
  } catch {
    return false;
  }
}
