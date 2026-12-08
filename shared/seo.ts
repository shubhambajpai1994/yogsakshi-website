/**
 * Route → SEO map, identical to the live site (docs/_spec/11-misc.md §M.1, §M.6).
 * Used by BOTH the server (injects <title>/meta/canonical/og/robots into index.html)
 * and the client (`SeoHead` updates document.title + meta[name=description] on navigation,
 * like the live site — no react-helmet).
 * OWNER: Team Lead.
 */

export const SITE_ORIGIN = 'https://yogsakshi.com';
export const SITE_NAME = 'Yog Sakshi Studio';
export const DEFAULT_SHARE_IMAGE = `${SITE_ORIGIN}/images/share-default.jpg`;

export type SeoPage = 'home' | 'about' | 'classes' | 'checkout' | 'contact' | 'faq' | 'blog' | 'terms' | 'admin';

export interface SeoEntry {
  title: string;
  description: string;
}

/** Defaults; CMS can override via site-content `pages.<page>.text.seo.{title,description}`. */
export const SEO_DEFAULTS: Record<SeoPage, SeoEntry> = {
  home: {
    title: 'Online Group Yoga Classes Live on Zoom | Yog Sakshi',
    description:
      'Live online group yoga with Sakshi Dubey, a certified trainer with 14+ years of experience. Small batches, posture corrections, morning and evening slots.',
  },
  about: {
    title: 'About Sakshi Dubey, Holistic Wellness Coach | Yog Sakshi',
    description:
      'Meet Sakshi Dubey, founder of Yog Sakshi Studio: 14+ years of yoga, pranayama and meditation, and 10,000+ students guided worldwide.',
  },
  classes: {
    title: 'Online Yoga Classes: Timings and Plans | Yog Sakshi',
    description:
      'Live group yoga on Zoom, 20 classes a month. See morning and evening batch timings, what each class includes, and the 1, 3 and 6 month plans.',
  },
  checkout: {
    title: 'Book Your Online Yoga Class | Yog Sakshi',
    description:
      'Choose a plan, pick your batch and book your live online group yoga classes with Yog Sakshi Studio. Secure payment by Razorpay.',
  },
  contact: {
    title: 'Contact Yog Sakshi Studio | Online Yoga Classes',
    description:
      'Questions about batches, plans or your first class? Message Yog Sakshi Studio on WhatsApp or email, or send us a message here.',
  },
  faq: {
    title: 'Online Yoga Class FAQs | Yog Sakshi',
    description:
      'Answers about Yog Sakshi online group yoga classes: batch timings, Zoom, levels, plans, payments and what you need to start.',
  },
  blog: {
    title: 'Yoga Blog: Practice, Breath and Wellness | Yog Sakshi',
    description: 'Articles from Yog Sakshi Studio on yoga practice, pranayama, meditation and everyday wellness.',
  },
  terms: {
    title: 'Terms and Conditions | Yog Sakshi',
    description:
      'Booking terms for Yog Sakshi online group yoga classes: no refunds, no plan holds or extensions, no transfers, and booking emails.',
  },
  admin: { title: 'Admin · Yog Sakshi', description: '' },
};

export interface RouteSeo {
  page: SeoPage;
  /** Absolute canonical URL, or null when the live site omits it. */
  canonical: string | null;
  noindex: boolean;
}

/** Live `Hn()` logic: maps a pathname to its SEO page, canonical and robots. */
export function resolveRouteSeo(pathname: string, search = ''): RouteSeo {
  const path = pathname.replace(/\/+$/, '') || '/';
  const preview = /(?:^|[?&])preview=1(?:&|$)/.test(search);
  const indexed = (page: SeoPage, canonicalPath: string): RouteSeo => ({
    page,
    canonical: preview ? null : SITE_ORIGIN + canonicalPath,
    noindex: preview,
  });

  if (path === '/' || path === '/index.html') return indexed('home', '/');
  if (path.startsWith('/admin')) return { page: 'admin', canonical: null, noindex: true };

  const fixed: Record<string, SeoPage> = {
    '/about': 'about',
    '/classes': 'classes',
    '/blog': 'blog',
    '/contact-us': 'contact',
    '/faqs': 'faq',
    '/checkout': 'checkout',
    '/terms': 'terms',
  };
  if (fixed[path]) return indexed(fixed[path], path);
  if (/^\/blog\/[^/]+$/.test(path)) return indexed('blog', path);
  if (path === '/pay-agreed-amount') return { page: 'checkout', canonical: null, noindex: true };
  if (/^\/yoga\/[^/]+$/.test(path)) return { page: 'classes', canonical: `${SITE_ORIGIN}/classes`, noindex: true };
  // Unknown path: home SEO, noindex, no canonical (live has no 404 page).
  return { page: 'home', canonical: null, noindex: true };
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Server-side: the tags the live server injects after the #site-content script. */
export function renderSeoHeadTags(seo: RouteSeo, entry: SeoEntry, shareImage = DEFAULT_SHARE_IMAGE): string {
  const t = esc(entry.title);
  const d = esc(entry.description);
  return [
    seo.canonical ? `<link rel="canonical" href="${esc(seo.canonical)}">` : '',
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:title" content="${t}">`,
    `<meta property="og:description" content="${d}">`,
    seo.canonical ? `<meta property="og:url" content="${esc(seo.canonical)}">` : '',
    `<meta property="og:image" content="${esc(shareImage)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    seo.noindex ? `<meta name="robots" content="noindex">` : '',
  ]
    .filter(Boolean)
    .join('\n    ');
}
