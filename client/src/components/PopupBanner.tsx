/**
 * Global promo popup (native <dialog>, showModal) — docs/_spec/01-global.md §6 + 11-misc.md §M.7.
 * Shown when enabled && has an image && site content loaded && (showWith !== 'offer' || offer live),
 * at most once per 24 h per banner version (localStorage). Currently disabled on live → renders nothing.
 * OWNER: Public-frontend dev.
 */
import { ArrowRight, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useLocation } from 'react-router';
import type { PopupBanner as PopupBannerData } from '@shared/types';
import SmartLink from '@/components/SmartLink';
import { useOffer, useSiteContent } from '@/hooks/useSiteContent';
import { api } from '@/lib/api';
import { cloudinaryWidth, isValidPromoLink, mediaUrl } from '@/lib/asset';

const LAST_SHOWN_KEY = 'yogsakshi.navratri.lastShown';
const VERSION_KEY = 'yogsakshi.navratri.version';
const DAY_MS = 24 * 60 * 60 * 1000;
const CTA =
  'w-full min-h-11 py-3 sm:py-4 flex items-center justify-center gap-4 rounded-full bg-[#3E4939] text-white font-lato text-[13px] sm:text-[17px] font-bold uppercase tracking-widest hover:bg-[#2C3329] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]';

const bannerImage = (b: PopupBannerData) => b.desktopImage || b.mobileImage;
const bannerVersion = (b: PopupBannerData, hasOffer: boolean) => `${b.updatedAt ?? `image:${bannerImage(b)}`}|offer:${hasOffer}`;

function normalise(raw: unknown): PopupBannerData | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<PopupBannerData>;
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const linkUrl = str(r.linkUrl);
  return {
    enabled: r.enabled === true,
    showWith: r.showWith === 'offer' ? 'offer' : 'always',
    desktopImage: str(r.desktopImage),
    mobileImage: str(r.mobileImage),
    altText: str(r.altText),
    linkUrl: isValidPromoLink(linkUrl) ? linkUrl : '',
    buttonText: str(r.buttonText),
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : undefined,
  };
}

function isPreviewMode(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('preview') === '1' && window.parent !== window;
  } catch {
    return false;
  }
}

export default function PopupBanner() {
  const { pathname } = useLocation();
  const offer = useOffer();
  const hasOffer = offer !== null;
  const { loading } = useSiteContent();
  const contentLoaded = !loading;
  const [preview] = useState(isPreviewMode);
  const [banner, setBanner] = useState<PopupBannerData | null>(null);
  const [open, setOpen] = useState(false);
  const lastShownRef = useRef<number | null>(null);
  const versionRef = useRef<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (preview) return;
    let alive = true;
    api
      .getPopupBanner()
      .then((b) => {
        if (alive) setBanner(normalise(b));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [preview]);

  useEffect(() => {
    if (preview || !banner || !banner.enabled || !bannerImage(banner) || !contentLoaded) return;
    if (banner.showWith === 'offer' && !hasOffer) return;
    const version = bannerVersion(banner, hasOffer);
    const now = Date.now();
    let lastShown = lastShownRef.current;
    let storedVersion = versionRef.current;
    try {
      const raw = localStorage.getItem(LAST_SHOWN_KEY);
      const t = raw !== null && raw.trim() !== '' ? Number(raw) : NaN;
      if (Number.isFinite(t) && t > 0 && t <= now && (lastShown === null || t > lastShown)) {
        lastShown = t;
        storedVersion = localStorage.getItem(VERSION_KEY);
      }
    } catch {
      /* storage unavailable */
    }
    if (storedVersion === version && lastShown !== null && lastShown > 0 && lastShown <= now && now - lastShown < DAY_MS) return;
    lastShownRef.current = now;
    versionRef.current = version;
    try {
      localStorage.setItem(LAST_SHOWN_KEY, String(now));
      localStorage.setItem(VERSION_KEY, version);
    } catch {
      /* storage unavailable */
    }
    setOpen(true);
  }, [pathname, banner, hasOffer, contentLoaded, preview]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = prevOverflow;
      if (prevFocus instanceof HTMLElement && prevFocus.isConnected) prevFocus.focus();
    };
  }, [open]);

  if (preview || !open || !banner) return null;

  const close = () => setOpen(false);
  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== 'Tab') return;
    const focusables = e.currentTarget.querySelectorAll<HTMLElement>('button, a[href]');
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  };

  const link = banner.linkUrl;
  const hasButton = link !== '' && banner.buttonText !== '';
  const desktop = banner.desktopImage ? cloudinaryWidth(mediaUrl(banner.desktopImage), 1280) : '';
  const mobile = banner.mobileImage ? cloudinaryWidth(mediaUrl(banner.mobileImage), 1080) : '';
  const picture = (
    <picture>
      {mobile && <source media="(max-width: 639px)" srcSet={mobile} />}
      <img
        src={desktop || mobile}
        alt={banner.altText}
        decoding="async"
        className={`block w-full h-auto object-contain ${hasButton ? 'max-h-[calc(100dvh_-_128px)]' : 'max-h-[calc(100dvh_-_32px)]'}`}
      />
    </picture>
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="site-popup-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={onKeyDown}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="m-auto w-[calc(100%_-_32px)] max-w-[640px] max-h-[calc(100dvh_-_32px)] overflow-y-auto p-0 border-0 rounded-[24px] bg-[#F5F3EE] text-[#3E4939] shadow-[0_24px_80px_rgba(0,0,0,0.3)] backdrop:bg-[#1D261B]/65"
    >
      <h2 id="site-popup-title" className="sr-only">
        {banner.altText || 'Special offer'}
      </h2>
      <div className="relative">
        <button
          type="button"
          aria-label="Close offer"
          onClick={close}
          className="absolute right-3 top-3 z-10 w-11 h-11 flex items-center justify-center rounded-full bg-[#F5F3EE] text-[#3E4939] shadow-[0_2px_8px_rgba(0,0,0,0.2)] hover:bg-[#E8E4DC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E4939]"
        >
          <X size={24} strokeWidth={1.5} aria-hidden="true" />
        </button>
        {link === '' ? (
          picture
        ) : (
          <SmartLink
            link={link}
            onFollow={close}
            label={banner.altText ? undefined : banner.buttonText || 'Open offer'}
            className="block w-full p-0 border-0 bg-transparent cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#3E4939]"
          >
            {picture}
          </SmartLink>
        )}
      </div>
      {hasButton && (
        <div className="px-6 pb-5 pt-4 sm:px-12 sm:pb-7">
          <SmartLink link={link} onFollow={close} className={CTA}>
            {banner.buttonText} <ArrowRight size={22} strokeWidth={1.5} aria-hidden="true" />
          </SmartLink>
        </div>
      )}
    </dialog>
  );
}
