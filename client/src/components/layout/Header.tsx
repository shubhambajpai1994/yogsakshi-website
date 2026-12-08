/**
 * Fixed header + desktop mega menu + mobile drawer `#studio-menu`
 * (docs/_spec/01-global.md §3–4, docs/_spec/11-misc.md §M.9, live index chunk).
 * OWNER: Public-frontend dev.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { CmsCardsValue, CmsFieldsValue } from '@shared/types';
import { findCmsSection } from '@shared/cms';
import { SocialCircles } from '@/components/SocialLinks';
import { useClassSchedule } from '@/hooks/useClassSchedule';
import { HIDDEN_STYLE, useContact, useHoldStyle, useSection, useSiteContent, useSlotImage } from '@/hooks/useSiteContent';
import { api } from '@/lib/api';
import { asset } from '@/lib/asset';

const MENU = [
  { key: 'about', to: '/about' },
  { key: 'classes', to: '/classes' },
  { key: 'pricing', to: '/classes#pricing-plans' },
  { key: 'blog', to: '/blog' },
  { key: 'contact', to: '/contact-us' },
  { key: 'faqs', to: '/faqs' },
] as const;

const NAV_LINK =
  'relative flex items-center py-6 font-lato text-[13px] font-bold text-[#3E4939] tracking-[0.05em] uppercase leading-[1.385em] group';
const NAV_UNDERLINE =
  'absolute bottom-0 right-0 w-0 h-[1px] bg-[#3E4939] transition-all duration-300 group-hover:w-full group-hover:left-0 group-hover:right-auto';
const DRAWER_LINK = 'font-lato text-[16px] font-bold uppercase tracking-[0.08em] text-white';

const DESKTOP_QUERY = '(min-width: 1024px)';

const menuDefaults = (findCmsSection('site', 'menu')?.default as CmsCardsValue | undefined)?.items ?? [];

/** Blog nav item is shown only when the API has ≥1 complete post (live rule). */
function useHasBlogPosts(): boolean {
  const [has, setHas] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api
      .getBlogPosts({ signal: controller.signal })
      .then((posts) => {
        const ok =
          Array.isArray(posts) &&
          posts.some(
            (p) =>
              typeof p === 'object' &&
              !!p &&
              typeof p._id === 'string' &&
              /^[a-f\d]{24}$/i.test(p._id) &&
              [p.title, p.content, p.image].every((v) => typeof v === 'string' && v.trim().length > 0),
          );
        if (!controller.signal.aborted) setHas(ok);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return has;
}

export default function Header() {
  const { schedule } = useClassSchedule();
  const { content } = useSiteContent();
  const contact = useContact();
  const hold = useHoldStyle();
  const menu = useSection<CmsCardsValue>('site', 'menu');
  const badges = useSection<CmsFieldsValue>('site', 'menuBadges') ?? {};
  const extras = useSection<CmsFieldsValue>('site', 'menuExtras') ?? {};
  const buttons = useSection<CmsFieldsValue>('site', 'buttons') ?? {};
  const hasBlog = useHasBlogPosts();

  const headerLogo = useSlotImage('site', 'headerLogo', '/images/header_logo2.png');
  const headerBackground = useSlotImage('site', 'headerBackground', '/images/header-background-4e5982.png');
  const menuLogo = useSlotImage('site', 'menuLogo', '/images/sidebar_logo.png');
  const menuBackground = useSlotImage('site', 'menuBackground', '/images/imgi_33_Side-area-bacg-img-2.jpg');

  const [open, setOpen] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);
  const closeTimer = useRef<number | undefined>(undefined);

  // "3 and 6 Month Bonuses" — derived from the plans that get the bonuses.
  const bonusPlanIds = content?.pricing?.bonuses?.planIds ?? ['3-month', '6-month'];
  const bonusMonths = bonusPlanIds.map((id) => id.split('-')[0]);
  const headerHighlight = bonusMonths.length ? `${bonusMonths.join(' and ')} Month Bonuses` : '';

  const computed: Record<string, string> = {
    classes2: `${schedule.batches.length} Daily Batch Slots`,
    pricing1: '20 Classes a Month',
    pricing3: headerHighlight,
  };

  const items = MENU.map((m, i) => {
    const card = menu?.items?.[i] ?? menuDefaults[i];
    const highlights = [1, 2, 3]
      .map((n) => `${m.key}${n}`)
      .map((k) => (k in computed ? computed[k] : badges[k]))
      .filter((v): v is string => !!v);
    return { ...m, label: card?.title ?? '', description: card?.text ?? '', highlights };
  }).filter((m) => m.key !== 'blog' || hasBlog);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = (e: MediaQueryListEvent) => {
      setIsDesktop(e.matches);
      if (e.matches) setOpen(false);
    };
    mq.addEventListener('change', onChange);
    return () => {
      mq.removeEventListener('change', onChange);
      window.clearTimeout(closeTimer.current);
    };
  }, []);

  const close = () => setOpen(false);
  const enter = (key: string) => {
    window.clearTimeout(closeTimer.current);
    setActiveKey(key);
  };
  const leave = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setActiveKey(null), 400);
  };

  const drawerHidden = !open || isDesktop;

  return (
    <>
      <header
        className="fixed top-0 left-0 right-0 z-50 h-14 md:h-20 bg-[#F5F3EE]"
        style={{
          backgroundImage: headerBackground ? `url(${JSON.stringify(asset(headerBackground))})` : undefined,
          backgroundSize: '100% 100%',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
        }}
      >
        <div className="max-w-full mx-0 px-4 md:px-10 h-full flex items-center justify-between">
          <div className="flex items-center">
            <Link to="/" onClick={close}>
              <img
                src={headerLogo ? asset(headerLogo) : undefined}
                alt="Yog Sakshi Studio"
                className="w-28 h-12 md:w-[160px] md:h-[55px] object-contain"
              />
            </Link>
          </div>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-4 xl:gap-6 whitespace-nowrap">
            <Link to="/" className={NAV_LINK} style={hold}>
              {extras.home}
              <span className={NAV_UNDERLINE}></span>
            </Link>
            {items.map((item) => {
              const isOpen = activeKey === item.key;
              return (
                <div key={item.key} className="relative" onMouseEnter={() => enter(item.key)} onMouseLeave={leave}>
                  <Link to={item.to} className={NAV_LINK} style={hold}>
                    {item.label}
                    <span className={NAV_UNDERLINE}></span>
                  </Link>
                  <div
                    aria-hidden={!isOpen}
                    inert={!isOpen}
                    className={`absolute top-full left-1/2 -translate-x-1/2 mt-3 w-[300px] whitespace-normal transition-all duration-300 ease-out ${
                      isOpen ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-2 pointer-events-none'
                    }`}
                  >
                    <div className="flex justify-center">
                      <div className="w-3 h-3 bg-white rotate-45 border-l border-t border-[#E8E4DC] -mb-1.5 z-10 relative"></div>
                    </div>
                    <div className="bg-white rounded-2xl shadow-[0_15px_40px_rgba(62,73,57,0.12)] border border-[#E8E4DC] overflow-hidden">
                      <div className="h-[3px] bg-gradient-to-r from-[#B8A47E] via-[#D4C5A0] to-[#B8A47E]"></div>
                      <div className="p-5">
                        <h4 className="font-family-edensor text-[#3E4939] text-[20px] mb-2" style={hold}>
                          {item.label}
                        </h4>
                        <p className="font-lato text-[#5A6655] text-[13px] leading-[1.6] mb-4" style={hold}>
                          {item.description}
                        </p>
                        <div className="space-y-2" style={hold ? HIDDEN_STYLE : undefined}>
                          {item.highlights.map((h, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#B8A47E] shrink-0"></span>
                              <span className="font-lato text-[12px] text-[#3E4939] font-semibold uppercase tracking-wider">{h}</span>
                            </div>
                          ))}
                        </div>
                        <Link
                          to={item.to}
                          className="mt-4 inline-flex items-center gap-1.5 font-lato text-[11px] font-bold text-[#B8A47E] uppercase tracking-widest hover:text-[#3E4939] transition-colors"
                          style={hold}
                        >
                          {extras.explore} →
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>

          <div className="flex items-center gap-4">
            <Link
              to="/checkout"
              className="hidden md:inline-flex items-center justify-center min-h-11 px-4 py-3 bg-[#3E4939] text-white font-lato text-[13px] font-bold tracking-[0.05em] uppercase whitespace-nowrap rounded-[15px_0_15px_0] hover:bg-[#536149] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]"
              style={hold}
            >
              {buttons.book}
            </Link>
            <button
              className="flex lg:hidden flex-col justify-center gap-[5px] w-11 h-11 relative z-50 cursor-pointer"
              aria-label="Menu"
              aria-expanded={open}
              aria-controls="studio-menu"
              onClick={() => setOpen(!open)}
            >
              <span className={`block h-[1px] bg-[#3E4939] transition-all duration-300 ${open ? 'rotate-45 translate-y-[6px]' : ''}`}></span>
              <span className={`block h-[1px] bg-[#3E4939] transition-all duration-300 ${open ? '-rotate-45 -translate-y-0' : ''}`}></span>
            </button>
          </div>
        </div>
      </header>

      <div
        id="studio-menu"
        aria-hidden={drawerHidden}
        inert={drawerHidden}
        className={`fixed lg:hidden top-0 right-0 w-full md:w-[450px] h-full overflow-y-auto bg-[#3E4939] z-60 transition-transform duration-500 ease-in-out transform ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="absolute inset-0 z-0">
          <img src={menuBackground ? asset(menuBackground) : undefined} alt="Menu Background" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-[#3E4939]/90 mix-blend-multiply"></div>
        </div>
        <div className="relative z-10 min-h-full flex flex-col items-center justify-center text-center px-8 py-20 md:px-12 text-white">
          <button
            onClick={close}
            aria-label="Close Menu"
            className="absolute top-8 right-8 w-11 h-11 flex items-center justify-center text-white hover:text-gray-300 transition-colors"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
          <div className="mb-8 md:mb-12">
            <img src={menuLogo ? asset(menuLogo) : undefined} alt="Yog Sakshi Studio" className="w-40 h-30 object-contain opacity-80" />
          </div>
          <nav aria-label="Mobile navigation" className="flex flex-col gap-6 mb-12 lg:hidden">
            <Link to="/" onClick={close} className={DRAWER_LINK} style={hold}>
              {extras.home}
            </Link>
            {items.map((item) => (
              <Link key={item.key} to={item.to} onClick={close} className={DRAWER_LINK} style={hold}>
                {item.label}
              </Link>
            ))}
            <Link
              to="/checkout"
              onClick={close}
              className="inline-flex items-center justify-center min-h-11 px-5 py-3 bg-[#CBBB8E] text-[#3E4939] font-lato text-[14px] font-bold uppercase tracking-[0.08em] rounded-[15px_0_15px_0]"
              style={hold}
            >
              {buttons.book}
            </Link>
          </nav>
          <h2 className="font-family-edensor text-4xl md:text-5xl leading-tight mb-8 md:mb-12" style={hold}>
            {extras.mobileLine1}
            <br />
            {extras.mobileLine2}
            <br />
            {extras.mobileLine3}
          </h2>
          <div className="font-lato text-sm md:text-base space-y-2 mb-12 text-gray-200">
            <p>
              <a href={contact.socials.instagram}>{contact.instagramHandle}</a>
            </p>
            <p>{contact.phoneDisplay}</p>
            <p>{contact.email}</p>
          </div>
          <div className="flex gap-4">
            <SocialCircles socials={contact.socials} variant="drawer" />
          </div>
        </div>
      </div>
      {open && !isDesktop && <div className="fixed lg:hidden inset-0 bg-black/50 z-40 transition-opacity duration-300" onClick={close} />}
    </>
  );
}
