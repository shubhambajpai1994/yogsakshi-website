/**
 * Checkout "Book a class" hero (docs/_spec/08-checkout.md §C.1, live `Checkout` chunk `S`).
 * Text left, /images/book.webp + 6 floating feature badges right.
 * OWNER: Frontend Dev 4 (checkout).
 */
import { PackageOpen } from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';
import type { CmsCardsValue, CmsFieldsValue } from '@shared/types';
import { useContentReady, useHoldStyle, useImage, useSection, useSiteContent } from '@/hooks/useSiteContent';
import { asset, mediaUrl } from '@/lib/asset';

const H2 =
  'font-family-edensor text-[#3E4939] font-bold text-[48px] md:text-[80px] lg:text-[100px] leading-[1.1] uppercase tracking-wide';
const BADGE =
  'bg-white rounded-[16px] px-3 md:px-4 py-3 shadow-lg border border-[#D4CFC4] flex items-center gap-2 md:gap-3 animate-float-slow z-20';
const ICON_CIRCLE =
  'w-8 h-8 md:w-10 md:h-10 rounded-full bg-[#3E4939]/10 flex items-center justify-center flex-shrink-0';

function scrollToDetails(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  document.getElementById('your-details')?.scrollIntoView({ behavior: 'smooth' });
}

/** Checkout hero image: CMS page image > custom heroes.checkoutHero > built-in default. */
function useCheckoutHeroImage() {
  const { content } = useSiteContent();
  const ready = useContentReady();
  const hero = content?.heroes?.checkoutHero;
  const override = useImage('checkout', 'hero', '');
  const src = override || (hero?.custom && hero.image ? hero.image : '/images/book.webp');
  return { src: mediaUrl(src), alt: hero?.alt || 'Yoga class booking', ready };
}

const svg = (children: ReactNode) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    {children}
  </svg>
);

const BADGE_ICONS: ReactNode[] = [
  svg(
    <path
      d="M15 10L19.553 7.724A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z"
      stroke="#3E4939"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  ),
  svg(
    <>
      <path d="M4 6h16M4 12h16M4 18h16" stroke="#3E4939" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="6" r="1.5" fill="#3E4939" />
      <circle cx="14" cy="12" r="1.5" fill="#3E4939" />
      <circle cx="10" cy="18" r="1.5" fill="#3E4939" />
    </>,
  ),
  svg(
    <>
      <path
        d="M17 21V19C17 16.7909 15.2091 15 13 15H5C2.79086 15 1 16.7909 1 19V21"
        stroke="#3E4939"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="7" r="4" stroke="#3E4939" strokeWidth="1.5" />
      <path
        d="M23 21V19C22.9986 17.1771 21.765 15.5857 20 15.13"
        stroke="#3E4939"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 3.13C17.7699 3.58317 19.0078 5.17799 19.0078 7.005C19.0078 8.83201 17.7699 10.4268 16 10.88"
        stroke="#3E4939"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>,
  ),
  svg(
    <>
      <path
        d="M12 15C15.866 15 19 11.866 19 8C19 4.13401 15.866 1 12 1C8.13401 1 5 4.13401 5 8C5 11.866 8.13401 15 12 15Z"
        stroke="#3E4939"
        strokeWidth="1.5"
      />
      <path
        d="M8.21 13.89L7 23L12 20L17 23L15.79 13.88"
        stroke="#3E4939"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>,
  ),
  svg(
    <>
      <path
        d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"
        stroke="#3E4939"
        strokeWidth="1.5"
      />
      <path d="M12 6V12L16 14" stroke="#3E4939" strokeWidth="1.5" strokeLinecap="round" />
    </>,
  ),
  <PackageOpen size={20} strokeWidth={1.5} className="text-[#3E4939]" aria-hidden="true" />,
];

const BADGE_POS: Array<{ pos: string; delay: string }> = [
  { pos: '-top-6 left-0 md:top-0 md:-left-12', delay: '0s' },
  { pos: 'top-2 right-0 md:top-10 md:-right-8', delay: '1.5s' },
  { pos: 'top-[44%] left-0 md:top-1/2 md:-left-16 transform -translate-y-1/2', delay: '0.8s' },
  { pos: 'top-[50%] right-0 md:top-1/2 md:-right-12 transform -translate-y-1/2', delay: '2s' },
  { pos: '-bottom-6 left-2 md:left-auto md:translate-x-0 md:bottom-8 md:-left-8', delay: '1.2s' },
  { pos: '-bottom-6 right-0 md:bottom-12 md:-right-4', delay: '2.5s' },
];

export default function CheckoutHero() {
  const image = useCheckoutHeroImage();
  const hero = useSection<CmsFieldsValue>('checkout', 'hero') ?? {};
  const buttons = useSection<CmsFieldsValue>('site', 'buttons') ?? {};
  const badges = useSection<CmsCardsValue>('checkout', 'heroBadges')?.items ?? [];
  const hold = useHoldStyle();
  const badge = (i: number) => badges[i] ?? { title: '', text: '' };

  return (
    <section className="w-full pb-5 pt-16 md:pt-24 bg-[#F5F3EE] relative overflow-hidden">
      <div className="absolute top-20 right-[60%] w-32 h-32 rounded-full bg-[#3E4939]/5 animate-pulse" />
      <div className="absolute bottom-10 left-10 w-20 h-20 rounded-full bg-[#7A8B6E]/8" />
      <div className="absolute top-1/2 left-[5%] w-12 h-12 rounded-full bg-[#AEA17E]/10" />
      <div className="absolute top-0 right-0 w-[200px] md:w-[400px] opacity-15 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-2.webp')} alt="" className="w-full h-auto" />
      </div>
      <svg
        className="absolute top-12 right-[45%] w-20 h-20 opacity-[0.08]"
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M50 20C50 20 55 35 50 50C45 35 50 20 50 20Z" fill="#3E4939" />
        <path d="M50 50C50 50 35 45 30 30C45 35 50 50 50 50Z" fill="#3E4939" />
        <path d="M50 50C50 50 65 45 70 30C55 35 50 50 50 50Z" fill="#3E4939" />
        <path d="M50 50C50 50 25 55 15 45C30 50 50 50 50 50Z" fill="#3E4939" />
        <path d="M50 50C50 50 75 55 85 45C70 50 50 50 50 50Z" fill="#3E4939" />
        <circle cx="50" cy="50" r="8" fill="#AEA17E" opacity="0.5" />
      </svg>
      <svg
        className="absolute bottom-20 left-[8%] w-24 h-24 opacity-[0.06]"
        viewBox="0 0 50 50"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M25 5C25 5 42 22 35 45C28 28 25 5 25 5Z" fill="#7A8B6E" />
        <path d="M25 5C25 5 8 22 15 45C22 28 25 5 25 5Z" fill="#7A8B6E" />
      </svg>
      <div className="max-w-[95%] md:max-w-[77%] mx-auto relative z-10">
        <div className="relative flex flex-col md:flex-row items-center">
          <div className="w-full min-w-0 md:w-[55%] md:pr-12 mb-8 md:mb-0">
            {hero.eyebrow && (
              <p
                className="font-lato text-[#AEA17E] text-[13px] md:text-[14px] uppercase tracking-[0.2em] mb-4"
                style={hold}
              >
                {hero.eyebrow}
              </p>
            )}
            <div className="mb-8 md:mb-12">
              <h2 className={H2} style={hold}>
                {hero.line1}
              </h2>
              <h2 className={H2} style={hold}>
                {hero.line2}
              </h2>
            </div>
            <p
              className="italic text-[#3E4939] border-l-4 border-[#B8A47E]/30 pl-4 w-full max-w-[450px] text-[#7A8B6E] font-lato leading-relaxed text-justify"
              style={hold}
            >
              {hero.intro}
            </p>
            <div className="space-y-4">
              <a
                href="#your-details"
                onClick={scrollToDetails}
                className="inline-flex items-center gap-3 mt-4 bg-[#3E4939] text-white font-lato font-bold text-[13px] uppercase tracking-[0.1em] py-4 px-8 rounded-[15px_0_15px_0] hover:bg-[#2c3329] hover:shadow-lg transition-all duration-300 cursor-pointer"
                style={hold}
              >
                {buttons.book}
              </a>
            </div>
          </div>
          <div className="w-full md:w-[45%] relative mt-12 md:mt-0 px-2 md:px-0">
            <div className="absolute -top-4 left-0 md:-left-4 w-24 h-24 md:w-32 md:h-32 border-t-2 border-l-2 border-[#AEA17E]/30 rounded-tl-3xl" />
            <div className="absolute -bottom-4 right-0 md:-right-4 w-24 h-24 md:w-32 md:h-32 border-b-2 border-r-2 border-[#AEA17E]/30 rounded-br-3xl" />
            <div className="relative bg-gradient-to-br from-white/40 to-transparent rounded-[30px] p-4">
              {image.ready ? (
                <img
                  src={image.src}
                  alt={image.alt}
                  className="w-full h-auto object-contain max-h-[380px] md:max-h-[500px] drop-shadow-lg mx-auto"
                />
              ) : (
                <div aria-hidden="true" data-testid="checkout-hero-frame" className="w-full h-[380px] md:h-[500px]" />
              )}
            </div>
            {BADGE_POS.map(({ pos, delay }, i) => (
              <div key={i} className={`absolute ${pos} ${BADGE}`} style={{ animationDelay: delay }}>
                <div className={ICON_CIRCLE}>{BADGE_ICONS[i]}</div>
                <div style={hold}>
                  <p className="font-bold text-[#3E4939] text-xs whitespace-nowrap">{badge(i).title}</p>
                  <p className="text-[#7A8B6E] text-[10px] whitespace-nowrap">{badge(i).text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
