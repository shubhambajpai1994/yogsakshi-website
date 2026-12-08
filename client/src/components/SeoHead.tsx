/**
 * Client-side SEO, same as the live site (no react-helmet): on navigation it sets
 * document.title and upserts meta[name=description]. Canonical / og / robots tags are
 * injected by the server into index.html (shared/seo.ts → renderSeoHeadTags).
 * Pages that need their own title (e.g. blog detail) call useDocumentTitle(title).
 * OWNER: Team Lead (public dev may wire CMS `seo` overrides via useText).
 */
import { useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';
import { resolveRouteSeo, SEO_DEFAULTS } from '@shared/seo';
import { useText } from '@/hooks/useSiteContent';
import type { ContentPageKey } from '@shared/types';

// ---- page-pushed title stack (live: useDocumentTitle) ----
let titleStack: string[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const topTitle = () => titleStack[titleStack.length - 1] ?? null;

export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    if (!title) return;
    titleStack = [...titleStack, title];
    emit();
    return () => {
      const i = titleStack.lastIndexOf(title);
      if (i !== -1) titleStack = [...titleStack.slice(0, i), ...titleStack.slice(i + 1)];
      emit();
    };
  }, [title]);
}

function upsertDescription(content: string) {
  let el = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!el) {
    el = document.createElement('meta');
    el.name = 'description';
    document.head.appendChild(el);
  }
  el.content = content;
}

const CMS_PAGE: Partial<Record<string, ContentPageKey>> = {
  home: 'home',
  about: 'about',
  classes: 'classes',
  checkout: 'checkout',
  contact: 'contact',
  faq: 'faq',
  blog: 'blog',
  terms: 'terms',
};

export default function SeoHead() {
  const { pathname, search } = useLocation();
  const { page } = resolveRouteSeo(pathname, search);
  const defaults = SEO_DEFAULTS[page];
  const cmsPage = CMS_PAGE[page] ?? 'home';
  const cmsTitle = useText(cmsPage, 'seo.title', defaults.title);
  const cmsDescription = useText(cmsPage, 'seo.description', defaults.description);
  const pushed = useSyncExternalStore(subscribe, topTitle, topTitle);

  const title = page === 'admin' ? defaults.title : cmsTitle || defaults.title;
  const description = page === 'admin' ? defaults.description : cmsDescription || defaults.description;

  useEffect(() => {
    document.title = pushed ?? title;
    upsertDescription(description);
  }, [pushed, title, description]);

  return null;
}
