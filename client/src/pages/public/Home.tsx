/**
 * Home `/` — docs/_spec/02-home-shared.md §11 (verbatim live DOM / Home chunk).
 * Order: [OfferStrip] → Hero → Practice cards → Founder → Stats → Testimonials → Authentic practice
 * → Class schedule → ContactSection → InstagramSection.
 * OWNER: Public-frontend dev.
 */
import { motion, useScroll, useTransform } from 'framer-motion';
import { Quote, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { CmsCardsValue, CmsFactsValue, CmsFieldsValue, CmsStoryValue } from '@shared/types';
import ContactSection from '@/components/ContactSection';
import InstagramSection from '@/components/InstagramSection';
import OfferStrip, { useHasOfferStrip } from '@/components/OfferStrip';
import RenderMarks from '@/components/RenderMarks';
import { SocialCircles } from '@/components/SocialLinks';
import Testimonials from '@/components/Testimonials';
import { ArrowUpRight, BigLotus, CheckGlyph, Lotus, Rings, ThreePetalLotus } from '@/components/icons';
import { formatDays, useClassSchedule } from '@/hooks/useClassSchedule';
import {
  useContact,
  useContentReady,
  useHoldStyle,
  useImage,
  useSection,
  useSiteContent,
  useSlotImage,
  useText,
} from '@/hooks/useSiteContent';
import { asset, mediaUrl } from '@/lib/asset';

/* ------------------------------------------------------------------------ */
/* Hero                                                                      */
/* ------------------------------------------------------------------------ */

function PeopleIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="6" r="3" stroke="#3E4939" strokeWidth="1.5" />
      <circle cx="6" cy="18" r="2" stroke="#3E4939" strokeWidth="1.5" />
      <circle cx="18" cy="18" r="2" stroke="#3E4939" strokeWidth="1.5" />
      <path d="M12 9V12M12 12L6 16M12 12L18 16" stroke="#3E4939" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function StarIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M12 3L14.5 8.5L21 9.5L16.5 14L17.5 21L12 18L6.5 21L7.5 14L3 9.5L9.5 8.5L12 3Z"
        stroke="#3E4939"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Home hero image: CMS page image > custom heroes.homeHero > built-in default. */
function useHomeHeroImage() {
  const { content } = useSiteContent();
  const ready = useContentReady();
  const hero = content?.heroes?.homeHero;
  const override = useImage('home', 'hero', '');
  const src = override || (hero?.custom && hero.image ? hero.image : '/images/yoga-hero-white.webp');
  return { src: mediaUrl(src), alt: hero?.alt || 'Yoga pose', ready };
}

function Hero({ topPadding }: { topPadding: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const image = useHomeHeroImage();
  const v = useSection<CmsFieldsValue>('home', 'hero') ?? {};
  const hold = useHoldStyle();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const textX = useTransform(scrollYProgress, [0, 1], [0, -200]);
  const imgX = useTransform(scrollYProgress, [0, 1], [0, 200]);

  const heroImg = (h: string) =>
    image.ready ? (
      <img src={image.src} alt={image.alt} className={`w-full ${h} object-contain rounded-sm`} />
    ) : (
      <div aria-hidden="true" data-testid="hero-image-frame" className={`w-full ${h} rounded-sm`} />
    );

  const flower = asset('/images/flower-bg-1.webp');

  return (
    <section ref={ref} className={`relative ${topPadding ? 'pt-20 ' : ''}w-full overflow-x-clip bg-[#F5F3EE]`}>
      {/* lg+ */}
      <div className="hidden lg:block relative min-h-[100vh]">
        <motion.div style={{ x: imgX }} className="pt-45 absolute right-0 top-1/2 -translate-y-1/2 w-[50%] z-10">
          <div className="animate-scale-in delay-200 relative bg-[#D5D0C8] rounded-sm">
            {heroImg('h-[500px]')}
            <div className="absolute -top-6 left-[70%] -translate-x-1/2 bg-[#F5F3EE] rounded-[16px] px-4 py-3 shadow-md flex items-center gap-3 animate-float-slow border border-[#D4CFC4]">
              <div className="w-9 h-9 rounded-full bg-[#3E4939]/10 flex items-center justify-center">
                <PeopleIcon size={18} />
              </div>
              <div style={hold}>
                <p className="font-bold text-[#3E4939] text-base leading-tight font-family-edensor">{v.stat1Value}</p>
                <p className="text-[#7A8B6E] text-xs font-family-lato">{v.stat1Label}</p>
              </div>
            </div>
            <div className="absolute top-[70%] -translate-y-1/2 -left-12 bg-[#F5F3EE] rounded-[16px] px-4 py-3 shadow-md flex items-center gap-3 animate-float-slow border border-[#D4CFC4]">
              <div className="w-9 h-9 rounded-full bg-[#3E4939]/10 flex items-center justify-center">
                <StarIcon size={18} />
              </div>
              <div style={hold}>
                <p className="font-bold text-[#3E4939] text-base leading-tight font-family-edensor">{v.stat2Value}</p>
                <p className="text-[#7A8B6E] text-xs font-family-lato">{v.stat2Label}</p>
              </div>
            </div>
          </div>
        </motion.div>
        <motion.div style={{ x: textX }} className="relative z-20 pt-[10vh]">
          <div className="absolute bottom-[-250px] w-[320px] pointer-events-none select-none">
            <img src={flower} alt="" className="w-full h-auto" />
          </div>
          <h1 className="pt-13 font-family-edensor text-[#3E4939] uppercase leading-[0.92] animate-fade-in-up">
            <span className="ps-35 block text-[10vw] xl:text-[11vw] 2xl:text-[10vw] tracking-wide">yog sakshi</span>
            <span className="ps-75 block text-[10vw] xl:text-[11vw] 2xl:text-[10vw] tracking-wide animate-fade-in-up delay-200">studio</span>
          </h1>
          <p
            className="pl-[22%] font-lato text-[#AEA17E] font-bold text-[16px] uppercase tracking-[0.25em] animate-fade-in-up delay-300"
            style={hold}
          >
            {v.byline}
          </p>
        </motion.div>
      </div>

      {/* md only */}
      <div className="hidden md:block lg:hidden relative min-h-[75vh]">
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[45%] z-10 animate-scale-in delay-200">
          <div className="relative bg-[#D5D0C8] rounded-sm">
            {heroImg('h-[350px]')}
            <div className="absolute -top-5 left-[60%] -translate-x-1/2 bg-[#F5F3EE] rounded-[16px] px-3 py-2 shadow-md flex items-center gap-2 animate-float-slow border border-[#D4CFC4]">
              <div className="w-8 h-8 rounded-full bg-[#3E4939]/10 flex items-center justify-center">
                <PeopleIcon size={16} />
              </div>
              <div style={hold}>
                <p className="font-bold text-[#3E4939] text-sm leading-tight font-family-edensor">{v.stat1Value}</p>
                <p className="text-[#7A8B6E] text-[10px] font-family-lato">{v.stat1Label}</p>
              </div>
            </div>
            <div className="absolute top-[65%] -translate-y-1/2 -left-10 bg-[#F5F3EE] rounded-[16px] px-3 py-2 shadow-md flex items-center gap-2 animate-float-slow border border-[#D4CFC4]">
              <div className="w-8 h-8 rounded-full bg-[#3E4939]/10 flex items-center justify-center">
                <StarIcon size={16} />
              </div>
              <div style={hold}>
                <p className="font-bold text-[#3E4939] text-sm leading-tight font-family-edensor">{v.stat2Value}</p>
                <p className="text-[#7A8B6E] text-[10px] font-family-lato">{v.stat2Label}</p>
              </div>
            </div>
          </div>
        </div>
        <div className="relative z-20 pt-[10vh] pl-[5%]">
          <div className="absolute bottom-[-120px] left-[2%] w-[180px] opacity-15 pointer-events-none select-none">
            <img src={flower} alt="" className="w-full h-auto" />
          </div>
          <h1 className="pt-8 font-family-edensor text-[#3E4939] uppercase leading-[0.92] animate-fade-in-up">
            <span className="ps-8 block text-[11vw] tracking-wide">yog sakshi</span>
            <span className="ps-20 block text-[11vw] tracking-wide animate-fade-in-up delay-200">studio</span>
          </h1>
          <p
            className="mt-4 pl-[15%] font-lato text-[#AEA17E] font-bold text-[13px] uppercase tracking-[0.25em] animate-fade-in-up delay-300"
            style={hold}
          >
            {v.byline}
          </p>
        </div>
      </div>

      {/* mobile */}
      <div className="md:hidden flex flex-col pb-10">
        <div className="pt-6 px-5 relative z-20">
          <div className="absolute bottom-[-80px] left-0 w-[120px] opacity-15 pointer-events-none select-none">
            <img src={flower} alt="" className="w-full h-auto" />
          </div>
          <h1 className="font-family-edensor text-[#3E4939] uppercase leading-[0.92] animate-fade-in-up text-center">
            <span className="block text-[15vw] tracking-wide">yog sakshi</span>
            <span className="block text-[15vw] tracking-wide delay-200">studio</span>
          </h1>
          <p
            className="mt-3 text-center font-lato text-[#AEA17E] font-bold text-[11px] uppercase tracking-[0.25em] animate-fade-in-up delay-300"
            style={hold}
          >
            {v.byline}
          </p>
        </div>
        <div className="mt-6 mx-4 animate-scale-in delay-200">
          <div className="relative bg-[#D5D0C8] rounded-sm">
            {heroImg('h-[300px]')}
            <div className="absolute -top-4 right-4 bg-[#F5F3EE] rounded-[14px] px-3 py-2 shadow-md flex items-center gap-2 animate-float-slow border border-[#D4CFC4]">
              <div className="w-7 h-7 rounded-full bg-[#3E4939]/10 flex items-center justify-center">
                <PeopleIcon size={14} />
              </div>
              <div style={hold}>
                <p className="font-bold text-[#3E4939] text-xs leading-tight font-family-edensor">{v.stat1Value}</p>
                <p className="text-[#7A8B6E] text-[9px] font-family-lato">{v.stat1LabelShort}</p>
              </div>
            </div>
            <div className="absolute -bottom-4 left-4 bg-[#F5F3EE] rounded-[14px] px-3 py-2 shadow-md flex items-center gap-2 animate-float-slow border border-[#D4CFC4]">
              <div className="w-7 h-7 rounded-full bg-[#3E4939]/10 flex items-center justify-center">
                <StarIcon size={14} />
              </div>
              <div style={hold}>
                <p className="font-bold text-[#3E4939] text-xs leading-tight font-family-edensor">{v.stat2Value}</p>
                <p className="text-[#7A8B6E] text-[9px] font-family-lato">{v.stat2LabelShort}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Practice cards ("pillars")                                                */
/* ------------------------------------------------------------------------ */

const CLASS_ICONS = ['/images/hatha.webp', '/images/ashtanga-icon.svg', '/images/prenatal.webp', '/images/sound-healing-icon.svg'];

/** Mask stays `none` until the icon image has loaded (live). */
function useLoaded(src: string | undefined): boolean {
  const [loaded, setLoaded] = useState<string | null>(null);
  useEffect(() => {
    if (!src) return;
    let alive = true;
    const img = new Image();
    img.onload = () => alive && setLoaded(src);
    img.onerror = () => alive && setLoaded(src);
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src]);
  return !!src && loaded === src;
}

function MaskIcon({ src }: { src: string | undefined }) {
  const url = src ? asset(src) : undefined;
  const loaded = useLoaded(url);
  const mask = loaded && url ? `url(${JSON.stringify(url)})` : 'none';
  return (
    <div
      className="w-16 h-16 md:w-20 md:h-20 bg-[#afa99a] transition-all duration-300 ease-in-out group-hover:bg-[#8B7355] group-hover:scale-110"
      style={{
        maskImage: mask,
        WebkitMaskImage: mask,
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      }}
    />
  );
}

function PracticeCards() {
  const icon1 = useSlotImage('home', 'classIcon1', CLASS_ICONS[0]);
  const icon2 = useSlotImage('home', 'classIcon2', CLASS_ICONS[1]);
  const icon3 = useSlotImage('home', 'classIcon3', CLASS_ICONS[2]);
  const icon4 = useSlotImage('home', 'classIcon4', CLASS_ICONS[3]);
  const icons = [icon1, icon2, icon3, icon4];
  const cornerArt1 = useSlotImage('home', 'cornerArt1', '/images/yoga-class-image-1.webp');
  const cornerArt2 = useSlotImage('home', 'cornerArt2', '/images/yoga-class-image-2.webp');
  const pillars = useSection<CmsCardsValue>('home', 'pillars');
  const hold = useHoldStyle();

  return (
    <section className="relative w-full py-12 md:py-24 bg-[#F5F3EE] overflow-hidden">
      <div className="absolute left-[-20px] top-[-10px] w-[140px] md:w-[21%] h-auto pointer-events-none z-10">
        <img src={cornerArt2 ? asset(cornerArt2) : undefined} alt="Yoga class" className="w-full h-auto object-contain opacity-20" />
      </div>
      <div className="absolute right-[-20px] top-[-10px] w-[140px] md:w-[20%] h-auto pointer-events-none z-10">
        <img src={cornerArt1 ? asset(cornerArt1) : undefined} alt="Yoga class" className="w-full h-auto object-contain opacity-20" />
      </div>
      <div className="relative max-w-[95%] md:max-w-[77%] mx-auto">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
          {(pillars?.items ?? []).slice(0, icons.length).map((card, i) => (
            <Link key={i} to="/classes" className="flex flex-col items-center text-center group">
              <div className="mb-4 md:mb-6 flex items-center justify-center w-20 h-20 md:w-24 md:h-24 cursor-pointer">
                <MaskIcon src={icons[i]} />
              </div>
              <h3
                className="font-lato text-[#3E4939] font-bold text-[15px] uppercase tracking-[0.05em] leading-[1.4em] mb-2 md:mb-4 group-hover:text-[#8B7355] transition-colors"
                style={hold}
              >
                {card.title}
              </h3>
              <div className="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em]" style={hold}>
                <p>{card.text}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Founder                                                                   */
/* ------------------------------------------------------------------------ */

function Founder() {
  const contact = useContact();
  const story = useSection<CmsStoryValue>('home', 'instructorStory');
  const v = useSection<CmsFieldsValue>('home', 'instructor') ?? {};
  const hold = useHoldStyle();
  const photo = useSlotImage('home', 'instructor', '/images/sakshi.JPG');
  const b1 = asset('/images/b-1.webp');

  return (
    <section className="w-full py-12 md:py-2 bg-white relative overflow-hidden">
      <div className="absolute top-16 left-[5%] w-24 h-24 rounded-full bg-[#3E4939]/5 animate-pulse"></div>
      <div className="absolute bottom-20 right-[8%] w-16 h-16 rounded-full bg-[#AEA17E]/8"></div>
      <div className="absolute top-1/2 right-[3%] w-12 h-12 rounded-full bg-[#7A8B6E]/5"></div>
      <Lotus className="absolute top-20 right-[4%] w-28 h-28 opacity-[0.06]" circle={{ fill: '#AEA17E', opacity: '0.4' }} />
      <div className="max-w-[95%] md:max-w-[80%] mx-auto relative z-10">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-0 items-center">
          <div className="w-full lg:w-[47%] mb-8 lg:mb-0 relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-[#B8A47E]/20 to-[#7A8B6E]/10 rounded-tl-[96px] md:rounded-tl-[192px] rounded-br-[48px] md:rounded-br-[96px] -translate-x-3 -translate-y-3 group-hover:translate-x-0 group-hover:translate-y-0 transition-all duration-700 z-0"></div>
            <img
              src={photo ? asset(photo) : undefined}
              alt="Sakshi Dubey - Yoga Instructor"
              className="relative z-10 w-full h-auto object-cover rounded-tl-[96px] md:rounded-tl-[192px] rounded-br-[48px] md:rounded-br-[96px] shadow-xl group-hover:shadow-2xl transition-all duration-500"
            />
            <div className="absolute -bottom-4 -right-4 z-20 bg-white p-3 rounded-full shadow-lg border border-[#E8E4DC] group-hover:scale-110 transition-transform duration-300">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3E4939" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6L9 17L4 12" />
              </svg>
            </div>
          </div>
          <div className="relative w-full lg:w-[53%] flex flex-col justify-center px-4 md:px-8 lg:px-16 py-6 md:py-12">
            <div className="pe-30 absolute top-1/2 -translate-y-1/2 right-0 translate-x-1/2 pointer-events-none select-none z-0">
              <img src={b1} alt="" className="w-[150px] md:w-[450px] h-auto object-contain opacity-20" />
            </div>
            <div className="relative z-10">
              {v.badge && (
                <div className="inline-flex items-center gap-2 mb-6" style={hold}>
                  <span className="w-8 h-[2px] bg-gradient-to-r from-transparent to-[#B8A47E]"></span>
                  <span className="text-[#AEA17E] font-lato text-[11px] uppercase tracking-[0.2em] font-semibold">{v.badge}</span>
                </div>
              )}
              <h2
                className="font-family-edensor text-[#3E4939] font-bold text-[36px] md:text-[48px] lg:text-[56px] uppercase tracking-wide mb-3 leading-[1.1]"
                style={hold}
              >
                {v.name}
              </h2>
              <p
                className="font-lato text-[#7A8B6E] text-[14px] md:text-[16px] leading-[1.5em] mb-8 uppercase tracking-[0.15em] font-semibold"
                style={hold}
              >
                {v.title}
              </p>
              <div className="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.75em] mb-10 max-w-[480px] space-y-4 wrap-anywhere" style={hold}>
                {(story?.paragraphs ?? []).map((p, i) => (
                  <p key={i}>
                    <RenderMarks text={p} strongClassName="font-semibold text-[#3E4939]" emClassName="italic" />
                  </p>
                ))}
                {story?.quote && <p className="italic text-[#3E4939] border-l-4 border-[#B8A47E]/30 pl-4">"{story.quote}"</p>}
              </div>
              <div className="flex flex-wrap gap-4 mb-10">
                <SocialCircles socials={contact.socials} variant="light" />
              </div>
              <a
                href="/about"
                className="group inline-flex items-center gap-4 font-lato font-bold text-[#3E4939] text-[12px] uppercase tracking-[0.12em] hover:text-[#B8A47E] transition-colors w-fit"
              >
                <span style={hold}>{v.link}</span>
                <div className="w-10 h-10 rounded-full bg-[#F5F3EE] group-hover:bg-[#3E4939] flex items-center justify-center transition-all duration-300">
                  <ArrowUpRight size={18} className="text-[#3E4939] group-hover:text-white transition-colors duration-300" />
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Stats band                                                                */
/* ------------------------------------------------------------------------ */

const sp = { stroke: 'currentColor', strokeWidth: '1.5', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const STAT_ICONS: ReactNode[] = [
  <>
    <path d="M17 21V19C17 17.9391 16.5786 16.9217 15.8284 16.1716C15.0783 15.4214 14.0609 15 13 15H5C3.93913 15 2.92172 15.4214 2.17157 16.1716C1.42143 16.9217 1 17.9391 1 19V21" {...sp} />
    <path d="M9 11C11.2091 11 13 9.20914 13 7C13 4.79086 11.2091 3 9 3C6.79086 3 5 4.79086 5 7C5 9.20914 6.79086 11 9 11Z" {...sp} />
    <path d="M23 21V19C22.9993 18.1137 22.7044 17.2528 22.1614 16.5523C21.6184 15.8519 20.8581 15.3516 20 15.13" {...sp} />
    <path d="M16 3.13C16.8604 3.35031 17.623 3.85071 18.1676 4.55232C18.7122 5.25392 19.0078 6.11683 19.0078 7.005C19.0078 7.89318 18.7122 8.75608 18.1676 9.45769C17.623 10.1593 16.8604 10.6597 16 10.88" {...sp} />
  </>,
  <>
    <path d="M22 11.08V12C21.9988 14.1564 21.3005 16.2547 20.0093 17.9818C18.7182 19.709 16.9033 20.9725 14.8354 21.5839C12.7674 22.1953 10.5573 22.1219 8.53447 21.3746C6.51168 20.6273 4.78465 19.2461 3.61096 17.4371C2.43727 15.628 1.87979 13.4881 2.02168 11.3363C2.16356 9.18455 2.99721 7.13631 4.39828 5.49706C5.79935 3.85781 7.69279 2.71537 9.79619 2.24013C11.8996 1.7649 14.1003 1.98232 16.07 2.85999" {...sp} />
    <path d="M22 4L12 14.01L9 11.01" {...sp} />
  </>,
  <>
    <path d="M12 15C15.866 15 19 11.866 19 8C19 4.13401 15.866 1 12 1C8.13401 1 5 4.13401 5 8C5 11.866 8.13401 15 12 15Z" {...sp} />
    <path d="M8.21 13.89L7 23L12 20L17 23L15.79 13.88" {...sp} />
  </>,
  <>
    <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" {...sp} />
    <path d="M12 6V12L16 14" {...sp} />
  </>,
];

function Stats() {
  const stats = useSection<CmsFactsValue>('home', 'stats');
  const hold = useHoldStyle();
  return (
    <section className="w-full bg-[#3E4939] py-16 md:py-20 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full opacity-10">
        <div className="absolute top-10 left-[10%] w-24 h-24 rounded-full border border-white/20"></div>
        <div className="absolute bottom-10 right-[15%] w-32 h-32 rounded-full border border-white/20"></div>
        <div className="absolute top-1/2 left-[50%] w-16 h-16 rounded-full border border-white/10"></div>
      </div>
      <Lotus fill="white" className="absolute left-8 top-1/2 -translate-y-1/2 w-20 h-20 opacity-[0.08]" />
      <Lotus fill="white" className="absolute right-8 top-1/2 -translate-y-1/2 w-20 h-20 opacity-[0.08]" />
      <div className="max-w-[90%] md:max-w-[77%] mx-auto relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6 xl:gap-12">
          {(stats?.items ?? []).slice(0, 4).map((s, i) => (
            <div key={i} className="text-center group">
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-white/10 flex items-center justify-center text-[#AEA17E] group-hover:bg-white/20 transition-colors duration-300">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {STAT_ICONS[i]}
                </svg>
              </div>
              <h3 className="font-family-edensor text-[#F5F3EE] text-4xl md:text-5xl xl:text-6xl font-bold mb-2 tracking-wide" style={hold}>
                {s.value}
              </h3>
              <p className="text-[#AEA17E] text-[14px] sm:text-[16px] md:text-[17px] uppercase tracking-[0.15em]" style={hold}>
                {s.label}
              </p>
              <div className="w-12 h-[2px] bg-[#AEA17E]/30 mx-auto mt-4 group-hover:w-20 transition-all duration-300"></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Authentic practice ("gallery" / philosophy)                               */
/* ------------------------------------------------------------------------ */

const AUTHENTIC_STYLE = `
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0); }
          50% { transform: translateY(-15px) rotate(2deg); }
        }
        @keyframes float-slow {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(5px, -10px); }
        }
        .animate-float {
          animation: float 8s ease-in-out infinite;
        }
        .animate-float-delayed {
          animation: float 10s ease-in-out infinite 2s;
        }
        .animate-float-slow {
          animation: float-slow 6s ease-in-out infinite;
        }
      `;

function AuthenticPractice() {
  const v = useSection<CmsFieldsValue>('home', 'gallery') ?? {};
  const hold = useHoldStyle();
  const photo = useSlotImage('home', 'gallery', '/images/img.webp');

  return (
    <section className="w-full bg-[#F6F4EF] py-20 md:py-32 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-[#B8A47E]/10 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#7A8B6E]/10 to-transparent rounded-full blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>
      <div className="absolute top-0 left-0 w-[150px] md:w-[400px] opacity-15 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-1.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute bottom-0 right-0 w-[200px] md:w-[200px] opacity-15 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-2.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute top-12 right-[45%] md:right-[52%] animate-float pointer-events-none opacity-20">
        <svg width="80" height="80" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M50 20C50 20 55 35 50 50C45 35 50 20 50 20Z" fill="#3E4939" />
          <path d="M50 50C50 50 35 45 30 30C45 35 50 50 50 50Z" fill="#3E4939" />
          <path d="M50 50C50 50 65 45 70 30C55 35 50 50 50 50Z" fill="#3E4939" />
          <path d="M50 50C50 50 25 55 15 45C30 50 50 50 50 50Z" fill="#3E4939" />
          <path d="M50 50C50 50 75 55 85 45C70 50 50 50 50 50Z" fill="#3E4939" />
          <circle cx="50" cy="50" r="8" fill="#B8A47E" opacity="0.6" />
        </svg>
      </div>
      <div className="absolute bottom-20 left-10 md:left-20 animate-float-delayed pointer-events-none opacity-20 hidden lg:block">
        <ThreePetalLotus width="120" height="120" />
      </div>
      <div className="max-w-[1440px] mx-auto px-6 md:px-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-center">
          <div className="order-2 lg:order-1 relative">
            {v.badge && (
              <div className="inline-flex items-center gap-3 mb-8" style={hold}>
                <span className="w-10 h-[1px] bg-[#B8A47E]"></span>
                <span className="text-[#B8A47E] font-lato text-[12px] uppercase tracking-[0.3em] font-bold">{v.badge}</span>
              </div>
            )}
            <div className="relative mb-12">
              <div className="absolute -top-6 -left-6 text-[#B8A47E]/20">
                <Quote size={80} strokeWidth={1} />
              </div>
              <blockquote
                className="relative font-family-edensor text-[#3E4939] text-[32px] md:text-[42px] lg:text-[48px] leading-[1.2] pt-4 mb-6 italic"
                style={hold}
              >
                “{v.quote}”
              </blockquote>
              {v.attribution && (
                <div className="flex items-center gap-4" style={hold}>
                  <span className="w-8 h-[2px] bg-[#B8A47E]"></span>
                  <p className="font-lato text-[#3E4939] font-bold text-[14px] uppercase tracking-widest">— {v.attribution}</p>
                </div>
              )}
            </div>
            <div className="bg-white/40 backdrop-blur-md border border-white/60 p-8 md:p-10 rounded-[32px] shadow-sm relative group overflow-hidden">
              <div className="absolute top-0 left-0 w-2 h-full bg-[#B8A47E] transform origin-bottom scale-y-0 group-hover:scale-y-100 transition-transform duration-500"></div>
              <div className="flex items-start gap-4 mb-4">
                <Sparkles size={20} className="text-[#B8A47E] mt-1 shrink-0" />
                <p className="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.8] font-lato" style={hold}>
                  <RenderMarks text={v.paragraph1 ?? ''} strongClassName="text-[#3E4939] font-bold" emClassName="italic" />
                </p>
              </div>
              {v.paragraph2 && (
                <p className="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.8] font-lato pl-9" style={hold}>
                  {v.paragraph2}
                </p>
              )}
            </div>
          </div>
          <div className="order-1 lg:order-2 relative">
            <div className="relative group">
              <div className="absolute -top-4 -right-4 -bottom-4 -left-4 border border-[#B8A47E]/20 rounded-[40px] transform rotate-1 group-hover:rotate-0 transition-transform duration-700"></div>
              <div className="relative z-10 rounded-[32px] overflow-hidden shadow-2xl">
                <div className="absolute inset-0 bg-gradient-to-t from-[#3E4939]/20 to-transparent mix-blend-multiply opacity-60 group-hover:opacity-20 transition-opacity duration-500"></div>
                <img
                  src={photo ? asset(photo) : undefined}
                  alt="Yoga meditation"
                  className="w-full h-auto object-cover transform group-hover:scale-105 transition-transform duration-[2s]"
                />
              </div>
              {(v.chip1 || v.chip2) && (
                <div className="absolute -bottom-6 -left-6 bg-white p-5 rounded-[24px] shadow-xl border border-[#E8E4DC] hidden md:flex items-center gap-4 z-20 animate-float-slow">
                  <div className="w-10 h-10 rounded-full bg-[#3E4939]/10 flex items-center justify-center text-[#3E4939]">
                    <Sparkles size={20} />
                  </div>
                  <div style={hold}>
                    {v.chip1 && <p className="font-bold text-[#3E4939] text-[14px]">{v.chip1}</p>}
                    {v.chip2 && <p className="text-[#7A8B6E] text-[11px] uppercase tracking-wider">{v.chip2}</p>}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <style>{AUTHENTIC_STYLE}</style>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Class schedule                                                            */
/* ------------------------------------------------------------------------ */

const HEAD_CELL = 'font-lato text-[#3E4939] font-bold text-[14px] uppercase tracking-[0.2em] font-bold';
const ROUND_ARROW =
  'rounded-full bg-[#F5F3EE] group-hover:bg-[#3E4939] group-hover:shadow-xl flex items-center justify-center transition-all duration-500 cursor-pointer group-hover:scale-110';
const ARROW_ICON = 'text-[#3E4939] group-hover:text-white transition-colors duration-300';

function ClassSchedule() {
  const { schedule } = useClassSchedule();
  const v = useSection<CmsFieldsValue>('home', 'schedule') ?? {};
  const book = useText('site', 'buttons.book');
  const hold = useHoldStyle();
  const avatar = useSlotImage('home', 'scheduleAvatar', '/images/yog_sakshi.jpg');
  const days = formatDays(schedule.days, true);

  const rows = [
    { suffix: 'AM', title: v.morningTitle ?? '' },
    { suffix: 'PM', title: v.eveningTitle ?? '' },
  ]
    .map((r) => {
      const batches = schedule.batches.filter((b) => b.time.endsWith(r.suffix));
      return { ...r, times: batches, days: batches.map(() => days) };
    })
    .filter((r) => r.times.length > 0);

  return (
    <section className="w-full py-16 md:pb-20 relative overflow-hidden">
      <div className="absolute top-20 right-[5%] w-28 h-28 rounded-full bg-gradient-to-br from-[#3E4939]/8 to-[#7A8B6E]/5 animate-pulse"></div>
      <div className="absolute bottom-24 left-[6%] w-20 h-20 rounded-full bg-gradient-to-tr from-[#B8A47E]/10 to-transparent"></div>
      <div className="absolute top-1/2 left-[2%] w-14 h-14 rounded-full bg-[#7A8B6E]/5"></div>
      <div className="absolute bottom-1/3 right-[3%] w-10 h-10 rounded-full bg-[#B8A47E]/8"></div>
      <div className="absolute top-10 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-1.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute bottom-20 right-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-2.webp')} alt="" className="w-full h-auto" />
      </div>
      <BigLotus className="absolute top-16 right-[3%] w-36 h-36 opacity-[0.08]" />
      <div className="absolute -bottom-10 -left-10 w-[200px] h-[200px] opacity-[0.03] pointer-events-none">
        <Rings className="w-full h-full" />
      </div>
      <div className="max-w-[95%] md:max-w-[80%] mx-auto relative z-10">
        <div className="text-center mb-14 md:mb-20">
          {v.eyebrow && (
            <div className="inline-flex items-center gap-3 mb-6" style={hold}>
              <span className="w-10 h-[1.5px] bg-gradient-to-r from-transparent to-[#B8A47E]"></span>
              <p className="font-lato text-[#B8A47E] text-[11px] md:text-[12px] uppercase tracking-[0.25em] font-semibold">{v.eyebrow}</p>
              <span className="w-10 h-[1.5px] bg-gradient-to-l from-transparent to-[#B8A47E]"></span>
            </div>
          )}
          <h2
            className="font-family-edensor text-[#3E4939] font-bold text-[36px] md:text-[48px] lg:text-[56px] uppercase tracking-wide leading-[1]"
            style={hold}
          >
            {v.heading}
          </h2>
        </div>
        <div className="hidden md:grid grid-cols-12 mb-8 pb-5 border-b-2 border-[#E8E4DC]/60">
          <div className={`col-span-3 ${HEAD_CELL}`}>Class</div>
          <div className={`col-span-4 ${HEAD_CELL}`}>Time</div>
          <div className={`col-span-4 ${HEAD_CELL}`}>Day</div>
          <div className="col-span-1"></div>
        </div>
        <div className="flex flex-col">
          {rows.map((row) => {
            const label = `View ${row.title.toLowerCase()} classes`;
            return (
              <div
                key={row.suffix}
                className="group relative grid grid-cols-2 md:grid-cols-12 py-10 md:py-12 border-b border-[#E8E4DC]/50 items-start hover:bg-[#F5F3EE] transition-all duration-500 px-5 md:px-8 -mx-5 md:-mx-8 rounded-2xl"
              >
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-0 bg-gradient-to-b from-[#B8A47E] to-[#7A8B6E] rounded-full group-hover:h-16 transition-all duration-500 opacity-0 group-hover:opacity-100"></div>
                <div className="col-span-2 md:col-span-3 mb-6 md:mb-0">
                  <h3
                    className="font-family-edensor text-[#3E4939] font-bold text-[22px] md:text-[26px] uppercase tracking-wider mb-5 group-hover:text-[#3E4939] transition-colors leading-[1.1]"
                    style={hold}
                  >
                    {row.title}
                  </h3>
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="absolute -inset-1 bg-gradient-to-br from-[#B8A47E]/30 to-[#7A8B6E]/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                      <img
                        src={avatar ? asset(avatar) : undefined}
                        alt="Yog Sakshi"
                        className="relative w-[52px] h-[52px] rounded-full object-cover border-[3px] border-[#F5F3EE] shadow-lg group-hover:border-[#B8A47E]/50 group-hover:shadow-xl transition-all duration-300"
                      />
                      <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-[#3E4939] rounded-full flex items-center justify-center shadow-md group-hover:bg-[#B8A47E] transition-colors duration-300">
                        <CheckGlyph size={10} stroke="white" strokeWidth="2.5" />
                      </div>
                    </div>
                    <div>
                      <span className="font-lato text-[#B8A47E] text-[11px] block uppercase tracking-[0.15em] font-semibold mb-0.5">Instructor</span>
                      <span className="font-lato text-[#3E4939] text-[15px] font-bold" style={hold}>
                        {v.instructor}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="col-span-1 md:col-span-4 mb-5 md:mb-0">
                  <span className="md:hidden font-lato font-bold uppercase text-[10px] tracking-[0.15em] mb-4 block text-[#B8A47E]">Time</span>
                  <div className="flex flex-col gap-2">
                    {row.times.map((b, i) => (
                      <div key={i} className="flex items-center gap-3 group/time">
                        <div className="w-2 h-2 rounded-full bg-[#B8A47E] group-hover/time:scale-125 transition-transform"></div>
                        <div>
                          <p className="text-[16px] md:text-[17px] text-[#5A6655]">{b.slot} IST</p>
                          <p className="text-[12px] text-[#7A8B6E]">{b.info}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="col-span-1 md:col-span-4 mb-5 md:mb-0">
                  <span className="md:hidden font-lato font-bold uppercase text-[10px] tracking-[0.15em] mb-4 block text-[#7A8B6E]">Day</span>
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col gap-2">
                      {row.days.map((d, i) => (
                        <div key={i} className="flex items-center gap-3 group/day">
                          <div className="w-2 h-2 rounded-full bg-[#7A8B6E] group-hover/day:scale-125 transition-transform"></div>
                          <p className="text-[16px] md:text-[17px] text-[#5A6655]">{d}</p>
                        </div>
                      ))}
                    </div>
                    <Link to="/classes" aria-label={label} className={`md:hidden w-10 h-10 ${ROUND_ARROW} shrink-0 ml-3`}>
                      <ArrowUpRight size={18} className={ARROW_ICON} />
                    </Link>
                  </div>
                </div>
                <div className="hidden md:flex col-span-1 justify-end items-center h-full">
                  <Link to="/classes" aria-label={label} className={`w-12 h-12 ${ROUND_ARROW}`}>
                    <ArrowUpRight size={20} className={ARROW_ICON} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-16 md:mt-20 text-center relative">
          <div className="absolute left-1/2 -translate-x-1/2 -top-10 flex items-center gap-2">
            <span className="w-8 h-[1px] bg-gradient-to-r from-transparent to-[#E8E4DC]"></span>
            <div className="w-2 h-2 rounded-full bg-[#B8A47E]/40"></div>
            <span className="w-8 h-[1px] bg-gradient-to-l from-transparent to-[#E8E4DC]"></span>
          </div>
          <Link
            to="/checkout"
            className="group inline-flex items-center gap-4 bg-[#3E4939] text-white font-lato font-bold text-[12px] md:text-[13px] uppercase tracking-[0.15em] py-5 px-10 rounded-[18px_0_18px_0] hover:bg-[#2c3329] hover:shadow-2xl hover:scale-[1.02] transition-all duration-500"
            style={hold}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="group-hover:rotate-12 transition-transform duration-300">
              <path
                d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path d="M12 6V12L16 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            {book}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="group-hover:translate-x-1 transition-transform duration-300">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Page                                                                      */
/* ------------------------------------------------------------------------ */

export default function Home() {
  const hasStrip = useHasOfferStrip();
  return (
    <>
      <OfferStrip className="pt-20 bg-[#F5F3EE]" />
      <Hero topPadding={!hasStrip} />
      <PracticeCards />
      <Founder />
      <Stats />
      <Testimonials />
      <AuthenticPractice />
      <ClassSchedule />
      <ContactSection />
      <InstagramSection />
    </>
  );
}
