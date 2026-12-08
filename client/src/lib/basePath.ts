/**
 * Sub-path deploys (GitHub Pages "/<repo>/", static demo "./"): the live site references assets and
 * pages by ROOT-relative paths ("/images/sakshi.JPG", <a href="/about">, url(/Edensor-FREE.otf)).
 * `asset()` already prefixes the base at source; this runtime fixer catches everything else
 * (hard-coded <img src>, srcset, inline style url(), plain <a href>) by rewriting attributes as
 * elements appear (MutationObserver). CSS files are rewritten at build time (vite.config.ts).
 * Not installed when the base is "/" (custom domain). OWNER: Platform dev.
 */

const ASSET_RE = /^\/(images\/|Edensor-FREE\.otf|favicon|apple-touch-icon|config\.js)/;

export interface BaseFixerOptions {
  /** "/yogsakshi-website/" or "./" */
  base: string;
  /** also prefix root-relative page links (<a href="/about">, iframes). Off for the MemoryRouter demo. */
  links: boolean;
}

export function installBaseFixer({ base, links }: BaseFixerOptions): void {
  const prefix = base.endsWith('/') ? base : `${base}/`;
  const absBase = prefix.startsWith('/') ? prefix.slice(0, -1) : null; // "/yogsakshi-website"

  const isRootRelative = (v: string) => v.startsWith('/') && !v.startsWith('//');
  const already = (v: string) => absBase !== null && (v === absBase || v.startsWith(prefix));
  const fixUrl = (v: string, asLink: boolean): string => {
    if (!isRootRelative(v) || already(v)) return v;
    if (ASSET_RE.test(v) || (asLink && links)) return prefix + v.slice(1);
    return v;
  };

  const fixElement = (el: Element) => {
    const tag = el.tagName;
    for (const attr of ['src', 'href', 'poster'] as const) {
      const v = el.getAttribute(attr);
      if (!v) continue;
      // every root-relative resource lives under the base on a sub-path deploy
      const asLink = tag === 'A' || tag === 'IFRAME' || tag === 'LINK' || tag === 'IMG' || tag === 'SOURCE' || tag === 'VIDEO';
      const next = fixUrl(v, asLink);
      if (next !== v) el.setAttribute(attr, next);
    }
    const srcset = el.getAttribute('srcset');
    if (srcset && srcset.includes('/')) {
      const next = srcset
        .split(',')
        .map((part) => {
          const m = part.match(/^(\s*)(\S+)(.*)$/);
          return m ? m[1] + fixUrl(m[2], true) + m[3] : part;
        })
        .join(',');
      if (next !== srcset) el.setAttribute('srcset', next);
    }
    const style = el.getAttribute('style');
    if (style && style.includes('url(')) {
      const next = style.replace(/url\((["']?)(\/[^"')]*)/g, (_m, q: string, u: string) => `url(${q}${fixUrl(u, true)}`);
      if (next !== style) el.setAttribute('style', next);
    }
  };

  const run = (root: ParentNode) => {
    if (root instanceof Element) fixElement(root);
    root.querySelectorAll('[src],[href],[srcset],[style],[poster]').forEach(fixElement);
  };
  run(document);
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'attributes' && m.target instanceof Element) fixElement(m.target);
      m.addedNodes.forEach((n) => n instanceof Element && run(n));
    }
  }).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['src', 'href', 'srcset', 'style', 'poster'],
  });
}
