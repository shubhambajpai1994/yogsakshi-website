import fs from 'node:fs';
import path from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
import { renderSeoHeadTags, resolveRouteSeo, SEO_DEFAULTS, SITE_ORIGIN, type SeoEntry } from '../../shared/seo';

/**
 * Static hosting build steps (GitHub Pages or any static host; no server to inject head tags):
 *  - sub-path base: rewrite root-relative url(/images/…), url(/Edensor-FREE.otf) in emitted CSS
 *  - config.js cache-busting (?v=<build id>) so a config change is picked up right after redeploy
 *  - pre-rendered per-route HTML (about/index.html, classes/index.html, blog/<id>/index.html, …)
 *    with the right <title>, description, canonical, og/twitter and robots tags (shared/seo.ts)
 *  - 404.html (SPA deep links on GitHub Pages), .nojekyll, robots.txt, sitemap.xml
 * OWNER: Platform dev.
 */
export interface StaticSiteOptions {
  /** Absolute public URL of the site root incl. sub-path, no trailing slash, e.g.
   *  "https://user.github.io/yogsakshi-website" or "https://yogsakshi.com". */
  siteUrl: string;
  /** research/seed-data.json (blog post ids/titles for pre-rendered blog pages). */
  seedFile: string;
  /** emit pre-rendered pages, 404.html, robots, sitemap (off for the demo build). */
  prerender: boolean;
}

const INDEXABLE_ROUTES = ['/', '/about', '/classes', '/blog', '/contact-us', '/faqs', '/checkout', '/terms'];
const EXTRA_ROUTES = ['/pay-agreed-amount']; // noindex, but deep links should still get a 200 page
/** Never in the sitemap, disallowed in robots.txt: the admin and the studio team portal (<base>portal/, vite/portal.ts). */
const PRIVATE_PREFIXES = ['/admin', '/portal/'];
const isPrivate = (route: string) => PRIVATE_PREFIXES.some((p) => route === p.replace(/\/$/, '') || route.startsWith(p.endsWith('/') ? p : `${p}/`));

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function staticSite(opts: StaticSiteOptions): Plugin {
  let cfg: ResolvedConfig;
  const buildId = Date.now().toString(36);
  const siteUrl = opts.siteUrl.replace(/\/+$/, '');
  return {
    name: 'ys-static-site',
    apply: 'build',
    configResolved(c) {
      cfg = c;
    },
    transformIndexHtml(html) {
      return html.replace(/(<script[^>]+src="[^"]*config\.js)"/, `$1?v=${buildId}"`);
    },
    generateBundle(_o, bundle) {
      if (cfg.base === '/') return;
      // CSS is emitted into assets/, so a relative base ("./", demo) needs "../".
      const prefix = cfg.base.startsWith('/') ? cfg.base : '../';
      for (const f of Object.values(bundle)) {
        if (f.type === 'asset' && f.fileName.endsWith('.css') && typeof f.source === 'string') {
          f.source = f.source.replace(/url\((["']?)\/(images\/|Edensor-FREE\.otf|favicon|apple-touch-icon)/g, `url($1${prefix}$2`);
        }
      }
    },
    closeBundle() {
      if (!opts.prerender) return;
      const outDir = path.resolve(cfg.root, cfg.build.outDir);
      const indexFile = path.join(outDir, 'index.html');
      if (!fs.existsSync(indexFile)) return;
      const template = fs.readFileSync(indexFile, 'utf8');
      const base = cfg.base.endsWith('/') ? cfg.base : `${cfg.base}/`;
      const shareImage = `${siteUrl}/images/share-default.jpg`;

      const render = (route: string, entry?: SeoEntry, forceNoindex = false): string => {
        const seo = resolveRouteSeo(route);
        const e = entry ?? SEO_DEFAULTS[seo.page];
        const canonical = seo.canonical ? siteUrl + seo.canonical.slice(SITE_ORIGIN.length) : null;
        const tags = renderSeoHeadTags({ ...seo, canonical, noindex: seo.noindex || forceNoindex }, e, shareImage);
        return template
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(e.title)}</title>`)
          .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${esc(e.description)}$2`)
          .replace(/<!--\s*SEO_HEAD[\s\S]*?-->/, tags);
      };
      const write = (rel: string, html: string) => {
        const file = path.join(outDir, rel);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, html);
      };

      // blog posts from the bundled seed (later posts work via 404.html → SPA)
      let posts: { _id: string; title: string; excerpt?: string; createdAt?: string; updatedAt?: string }[] = [];
      try {
        const seed = JSON.parse(fs.readFileSync(opts.seedFile, 'utf8')) as { blog?: typeof posts };
        posts = Array.isArray(seed.blog) ? seed.blog.filter((p) => p && typeof p._id === 'string') : [];
      } catch {
        posts = [];
      }

      for (const route of [...INDEXABLE_ROUTES, ...EXTRA_ROUTES]) {
        write(route === '/' ? 'index.html' : `${route.slice(1)}/index.html`, render(route));
      }
      for (const p of posts) {
        const entry: SeoEntry = { title: `${p.title} | Yog Sakshi`, description: p.excerpt || SEO_DEFAULTS.blog.description };
        write(`blog/${encodeURIComponent(p._id)}/index.html`, render(`/blog/${p._id}`, entry));
      }
      // Unknown paths (new blog posts, admin, …) → GitHub Pages serves 404.html → the SPA routes them.
      write('404.html', render('/__not-found__', SEO_DEFAULTS.home, true));
      write('.nojekyll', '');

      const today = new Date().toISOString().slice(0, 10);
      const urls = [
        ...INDEXABLE_ROUTES.filter((r) => !isPrivate(r)).map((r) => ({ loc: r === '/' ? `${siteUrl}/` : siteUrl + r, lastmod: today })),
        ...posts.map((p) => ({ loc: `${siteUrl}/blog/${encodeURIComponent(p._id)}`, lastmod: (p.updatedAt || p.createdAt || today).slice(0, 10) })),
      ];
      write(
        'sitemap.xml',
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
          .map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`)
          .join('\n')}\n</urlset>\n`,
      );
      const disallow = PRIVATE_PREFIXES.map((p) => `Disallow: ${base}${p.slice(1)}\n`).join('');
      write('robots.txt', `User-agent: *\nAllow: /\n${disallow}\nSitemap: ${siteUrl}/sitemap.xml\n`);
    },
  };
}
