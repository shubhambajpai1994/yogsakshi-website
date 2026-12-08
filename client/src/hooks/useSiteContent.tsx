/**
 * Site content (GET /api/site-content) — loaded once at app start and shared
 * via context. Powers the CMS override system (see shared/cms.ts):
 *
 *   const byline = useText('home', 'hero.byline');            // "<sectionId>.<fieldId>"
 *   const story  = useSection<CmsStoryValue>('home', 'instructorStory');
 *   const img    = useImage('home', 'founder', '/images/sakshi.JPG');
 *   const offer  = useOffer();                                  // live offer or null
 *
 * Text precedence: offer-time override (offer-flagged fields, offer live)
 *   > admin override > schema default (research/cms-schema.json) > fallback.
 * Copy that is NOT in the CMS schema is hard-coded verbatim in components.
 *
 * OWNER: Public-frontend dev.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { resolveCmsField, resolveCmsSection } from '@shared/cms';
import type { ContactInfo, ContentPageKey, PageContent, SectionText, SiteContent, SiteContentOffers, SocialLinks } from '@shared/types';
import { api, errorMessage } from '@/lib/api';

/**
 * "Content hold" (live behaviour, docs/_spec/11-misc.md §M.5):
 *  - 'content' : site content is known (inline #site-content JSON or fetched) → overrides apply
 *  - 'pending' : still fetching → CMS text blocks render with visibility:hidden, CMS image slots get no src
 *  - 'default' : fetch failed / took > 1500 ms → built-in defaults are shown
 */
export type ContentHold = 'pending' | 'content' | 'default';

interface SiteContentState {
  content: SiteContent | null;
  loading: boolean;
  error: string | null;
  hold: ContentHold;
  refresh: () => Promise<void>;
}

const SiteContentContext = createContext<SiteContentState | null>(null);

/** Server-injected `<script id="site-content" type="application/json">` payload (same as live). */
function readInlineContent(): SiteContent | null {
  if (typeof document === 'undefined') return null;
  const el = document.getElementById('site-content');
  const raw = el?.textContent?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as SiteContent) : null;
  } catch {
    return null;
  }
}

const HOLD_TIMEOUT_MS = 1500;

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [inline] = useState(readInlineContent);
  const [content, setContent] = useState<SiteContent | null>(inline);
  const [loading, setLoading] = useState(!inline);
  const [error, setError] = useState<string | null>(null);
  const [hold, setHold] = useState<ContentHold>(inline ? 'content' : 'pending');

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setContent(await api.getSiteContent());
      setError(null);
      setHold('content');
    } catch (e) {
      // Site still renders with hard-coded defaults.
      setError(errorMessage(e));
      setHold((h) => (h === 'pending' ? 'default' : h));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (inline) return;
    const timer = window.setTimeout(() => setHold((h) => (h === 'pending' ? 'default' : h)), HOLD_TIMEOUT_MS);
    void refresh();
    return () => window.clearTimeout(timer);
  }, [inline, refresh]);

  const value = useMemo(() => ({ content, loading, error, hold, refresh }), [content, loading, error, hold, refresh]);
  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent(): SiteContentState {
  const ctx = useContext(SiteContentContext);
  if (!ctx) throw new Error('useSiteContent must be used inside <SiteContentProvider>');
  return ctx;
}

/** Live constant `{visibility:'hidden'}` applied to CMS text blocks while the content hold is pending. */
export const HIDDEN_STYLE: CSSProperties = { visibility: 'hidden' };

/** `style` prop for a CMS text block: hidden while site content is still loading (live parity). */
export function useHoldStyle(): CSSProperties | undefined {
  const { hold } = useSiteContent();
  return hold === 'pending' ? HIDDEN_STYLE : undefined;
}

/** true once CMS image slots may render (live: `ready` flag; no src while pending). */
export function useContentReady(): boolean {
  return useSiteContent().hold !== 'pending';
}

function pageBucket(content: SiteContent | null, page: ContentPageKey): PageContent | undefined {
  if (!content) return undefined;
  return page === 'site' ? content.site : content.pages?.[page];
}

const nonBlank = (v: string | undefined | null): v is string => typeof v === 'string' && v.trim() !== '';

/** Live pricing offer (server omits `offers` when none is live). */
export function useOffer(): SiteContentOffers | null {
  const { content } = useSiteContent();
  return content?.offers?.active ? content.offers : null;
}

/**
 * One field of a CMS 'fields' section. `key` = "<sectionId>.<fieldId>", e.g.
 * useText('classes', 'hero.headline'). `fallback` only applies when the key
 * is not in the CMS schema (dev warning) — prefer schema keys.
 */
export function useText(page: ContentPageKey, key: string, fallback = ''): string {
  const { content } = useSiteContent();
  const dot = key.indexOf('.');
  const sectionId = key.slice(0, dot);
  const fieldId = key.slice(dot + 1);
  const value = resolveCmsField(pageBucket(content, page), page, sectionId, fieldId, Boolean(content?.offers?.active));
  if (value === '' && fallback === '' && import.meta.env.DEV && dot > 0) {
    console.warn(`[useText] no value/default for ${page}:${key} (not in research/cms-schema.json?)`);
  }
  return value || fallback;
}

/** A whole CMS section (cards/story/facts/list/sections, or a fields object). */
export function useSection<T extends SectionText>(page: ContentPageKey, sectionId: string): T | undefined {
  const { content } = useSiteContent();
  return resolveCmsSection<T>(pageBucket(content, page), page, sectionId, Boolean(content?.offers?.active));
}

/** Image override from pages[page].images[key] (or site.images), else the fallback path. */
export function useImage(page: ContentPageKey, key: string, fallback: string): string {
  const { content } = useSiteContent();
  const override = pageBucket(content, page)?.images?.[key];
  return nonBlank(override) ? override : fallback;
}

/**
 * CMS image slot: override from pages[page].images[key] (or site.images) else the default path;
 * `undefined` while the content hold is pending (live: slots get no src until ready).
 */
export function useSlotImage(page: ContentPageKey, key: string, fallback: string): string | undefined {
  const src = useImage(page, key, fallback);
  return useContentReady() ? src : undefined;
}

/* ------------------------------------------------------------------------ */
/* Contact details (site.contact)                                            */
/* ------------------------------------------------------------------------ */

export const DEFAULT_CONTACT: ContactInfo = {
  phone: '+917893751525',
  email: 'yogsakshi26@gmail.com',
  socials: {
    instagram: 'https://www.instagram.com/yog_sakshi/',
    facebook: 'https://www.facebook.com/Yogwithsakshi/',
    youtube: 'https://www.youtube.com/@yogsakshi',
    linkedin: 'https://www.linkedin.com/company/fitnesswavestudio/',
  },
};

export interface ResolvedContact extends ContactInfo {
  socials: SocialLinks;
  /** "+91 78937 51525" */
  phoneDisplay: string;
  /** "tel:+917893751525" */
  telHref: string;
  /** "https://wa.me/917893751525" */
  whatsappHref: string;
  /** "mailto:yogsakshi26@gmail.com" */
  mailtoHref: string;
  /** "@yog_sakshi" (derived from the Instagram URL) */
  instagramHandle: string;
}

/** "+917893751525" → "+91 78937 51525" (Indian mobile), other numbers unchanged. */
export function formatPhoneDisplay(phone: string): string {
  const compact = phone.replace(/[\s-]/g, '');
  const m = compact.match(/^\+91(\d{5})(\d{5})$/);
  return m ? `+91 ${m[1]} ${m[2]}` : phone;
}

function instagramHandleFrom(url: string): string {
  const m = url.match(/instagram\.com\/([^/?#]+)/i);
  return m ? `@${m[1]}` : '@yog_sakshi';
}

export function resolveContact(raw: Partial<ContactInfo> | null | undefined): ResolvedContact {
  const socials = { ...DEFAULT_CONTACT.socials, ...(raw?.socials ?? {}) };
  const phone = raw?.phone?.trim() || DEFAULT_CONTACT.phone;
  const email = raw?.email?.trim() || DEFAULT_CONTACT.email;
  return {
    ...raw,
    phone,
    email,
    socials,
    phoneDisplay: formatPhoneDisplay(phone),
    telHref: `tel:${phone}`,
    whatsappHref: `https://wa.me/${phone.replace(/\D/g, '')}`,
    mailtoHref: `mailto:${email}`,
    instagramHandle: raw?.instagramHandle?.trim() || instagramHandleFrom(socials.instagram),
  };
}

/** Studio contact details + social links (CMS site.contact, else live defaults). */
export function useContact(): ResolvedContact {
  const { content } = useSiteContent();
  const raw = content?.site?.contact;
  return useMemo(() => resolveContact(raw), [raw]);
}
