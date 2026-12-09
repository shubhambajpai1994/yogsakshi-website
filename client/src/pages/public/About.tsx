/**
 * About `/about` — docs/_spec/03-about.md §12 (verbatim live DOM / About chunk).
 * Order: ambient glow → Title hero → Story → Feature cards → Photo carousel → Benefits → Philosophy
 * → ContactSection. No framer-motion on this page.
 * OWNER: Public-frontend dev.
 */
import { ArrowRight, Check, Heart, Sparkles, Star, Sun, Users } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import type { CmsCardsValue, CmsFieldsValue, CmsListValue, CmsStoryValue, GalleryItem } from '@shared/types';
import ContactSection from '@/components/ContactSection';
import RenderMarks from '@/components/RenderMarks';
import { useContentReady, useHoldStyle, useSection, useSiteContent, useSlotImage, useText } from '@/hooks/useSiteContent';
import { asset, mediaUrl } from '@/lib/asset';

const FLOWER_1 = '/images/flower-bg-1.webp';
const FLOWER_2 = '/images/flower-bg-2.webp';
const BODY = 'text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em]';

function Flower({ className, src, lazy }: { className: string; src: string; lazy?: boolean }) {
  return (
    <div className={className}>
      <img src={asset(src)} alt="" className="w-full h-auto" loading={lazy ? 'lazy' : undefined} />
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Title hero                                                                */
/* ------------------------------------------------------------------------ */

function TitleHero({ headline, hold }: { headline: string; hold: CSSProperties | undefined }) {
  return (
    <section className="relative pt-24 md:pt-32 text-center z-10 overflow-hidden">
      <Flower className="absolute top-20 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none" src={FLOWER_1} />
      <Flower className="absolute bottom-10 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none" src={FLOWER_2} />
      <div className="max-w-[1440px] mx-auto px-4 md:px-8">
        <div className="relative inline-block mb-10 md:mb-16">
          <h1
            className="font-family-edensor pt-15 text-[#3E4939] text-[72px] md:text-[120px] lg:text-[160px] leading-[0.8] uppercase tracking-wide wrap-anywhere relative z-10"
            style={hold}
          >
            {headline}
          </h1>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-r from-transparent via-[#B8A47E]/10 to-transparent blur-3xl -z-10"></div>
          <div className="absolute -top-4 -right-8 text-[#B8A47E] animate-pulse pt-10">
            <Sparkles size={32} strokeWidth={1} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Story ("Meet Sakshi")                                                     */
/* ------------------------------------------------------------------------ */

function Story({ intro, hold }: { intro: CmsFieldsValue; hold: CSSProperties | undefined }) {
  const story = useSection<CmsStoryValue>('about', 'story') ?? { paragraphs: [] };
  const portrait = useSlotImage('about', 'portrait', '/images/sakshi.JPG');

  return (
    <section className="relative py-20 md:pb-32 bg-[#FAFAF9] overflow-hidden z-10">
      <Flower className="absolute top-0 right-0 w-[200px] md:w-[400px] opacity-15 pointer-events-none" src={FLOWER_2} />
      <Flower className="absolute bottom-0 left-0 w-[150px] md:w-[300px] opacity-15 pointer-events-none" src={FLOWER_1} />
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#E8E4DC] to-transparent"></div>
      <div className="max-w-[1000px] mx-auto px-6">
        <div className="flex justify-center mb-10">
          <div className="relative">
            <div className="absolute inset-0 bg-[#B8A47E]/20 blur-xl rounded-full"></div>
            <svg width="40" height="30" viewBox="0 0 40 30" fill="none" className="relative z-10">
              <path d="M20 5C20 5 25 15 35 15C35 15 25 15 20 25C15 15 5 15 5 15C15 15 20 5 20 5Z" stroke="#B8A47E" strokeWidth="1.5" />
              <circle cx="20" cy="28" r="2" fill="#B8A47E" />
            </svg>
          </div>
        </div>
        <div className="grid md:grid-cols-12 gap-12 items-start">
          <div className="md:col-span-5 sticky top-24">
            <div className="relative">
              <h2 className="font-family-edensor text-[#3E4939] text-[42px] md:text-[56px] leading-[1.1] mb-6" style={hold}>
                {intro.subheading} <br />
                <span className="text-[#B8A47E] text-[32px] md:text-[42px] font-normal italic">{intro.subheadingAccent}</span>
              </h2>
              <div className="w-16 h-[2px] bg-[#3E4939]"></div>
            </div>
            <div className="mt-8 rounded-[24px] overflow-hidden shadow-lg border-4 border-white max-w-[350px]">
              <img src={portrait ? mediaUrl(portrait) : undefined} alt="Sakshi" className="w-full h-[415px] object-cover" />
            </div>
          </div>
          <div className="md:col-span-7 space-y-6 min-w-0 wrap-anywhere">
            {story.paragraphs.map((p, i) => (
              <p key={i} className={BODY} style={hold}>
                {i === 0 && story.greeting && (
                  <>
                    <span className="font-bold text-[#B8A47E] text-[20px]">{story.greeting}</span>{' '}
                  </>
                )}
                <RenderMarks text={p} strongClassName="text-[#3E4939] font-semibold" emClassName="italic text-[#3E4939]" />
              </p>
            ))}
            {story.quote && (
              <div className="bg-white p-6 rounded-[20px] border border-[#E8E4DC] shadow-sm mt-8" style={hold}>
                <p className="font-family-edensor text-[#3E4939] text-[20px] md:text-[24px] leading-[1.4] text-center italic">
                  "{story.quote}"
                </p>
              </div>
            )}
            {intro.tagline && (
              <div className="flex items-center gap-3 pt-4">
                <span className="w-12 h-[1px] bg-[#B8A47E]"></span>
                <p className="text-[#3E4939] font-bold text-[14px] uppercase tracking-[0.1em]" style={hold}>
                  {intro.tagline}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Feature cards                                                             */
/* ------------------------------------------------------------------------ */

const FEATURE_ICONS = [
  { icon: Sun, color: '#B8A47E' },
  { icon: Sparkles, color: '#7A8B6E' },
  { icon: Heart, color: '#3E4939' },
  { icon: Users, color: '#B8A47E' },
];

function FeatureCards({ hold }: { hold: CSSProperties | undefined }) {
  const cards = useSection<CmsCardsValue>('about', 'features')?.items ?? [];
  const features = FEATURE_ICONS.map((f, i) => ({ ...f, title: cards[i]?.title ?? '', description: cards[i]?.text ?? '' }));

  return (
    <section className="pt-12 md:pt-15 bg-white relative z-10 overflow-hidden">
      <Flower className="absolute top-10 left-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none" src={FLOWER_1} />
      <Flower className="absolute bottom-10 right-0 w-[200px] md:w-[400px] opacity-20 pointer-events-none" src={FLOWER_2} />
      <div className="max-w-[1240px] mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className="group relative bg-[#FAFAF9] rounded-[24px] p-8 hover:bg-[#3E4939] transition-all duration-500 hover:-translate-y-2 border border-[#E8E4DC] hover:border-[#3E4939]"
              >
                <div className="mb-6 w-14 h-14 rounded-full bg-white flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-500">
                  <Icon size={28} color={f.color} strokeWidth={1.5} className="group-hover:text-[#3E4939]" />
                </div>
                <h3
                  className="font-family-edensor text-[#3E4939] text-[24px] mb-3 group-hover:text-white transition-colors duration-300"
                  style={hold}
                >
                  {f.title}
                </h3>
                <p
                  className="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em] group-hover:text-white/80 transition-colors duration-300"
                  style={hold}
                >
                  {f.description}
                </p>
                <div className="absolute bottom-8 right-8 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-2 group-hover:translate-x-0">
                  <ArrowRight className="text-[#B8A47E]" size={20} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Photo carousel (3-up, click to select, no autoplay)                       */
/* ------------------------------------------------------------------------ */

const CAROUSEL_DEFAULTS: GalleryItem[] = [
  { src: '/images/client/sakshi-meditation.webp', alt: 'Sakshi seated in meditation among green palms' },
  { src: '/images/client/sakshi-wheel.webp', alt: 'Sakshi practising wheel pose on a mat outdoors' },
  { src: '/images/client/sakshi-side-balance.webp', alt: 'Sakshi practising a side balance on a mat among green palms' },
];

type Pos = 'center' | 'left' | 'right' | 'hidden';
function position(i: number, active: number, n: number): Pos {
  if (i === active) return 'center';
  if (i === (active + 1) % n) return 'right';
  if (i === (active - 1 + n) % n) return 'left';
  return 'hidden';
}

function useCarouselItems(): GalleryItem[] {
  const { content } = useSiteContent();
  const items = content?.pages?.about?.galleries?.carousel?.filter((g) => g && g.src && g.type !== 'video');
  return items && items.length > 0 ? items : CAROUSEL_DEFAULTS;
}

function PhotoCarousel() {
  const items = useCarouselItems();
  const ready = useContentReady();
  const [selected, setSelected] = useState<number | null>(null);
  const active = Math.min(selected ?? (items.length >= 3 ? 1 : 0), items.length - 1);

  return (
    <section className="bg-[#F5F3EE] overflow-hidden relative pb-10" aria-label="Sakshi's yoga practice photos" aria-roledescription="carousel">
      <Flower className="absolute top-10 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none" src={FLOWER_1} lazy />
      <Flower className="absolute bottom-10 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none" src={FLOWER_2} lazy />
      <div className="relative w-full max-w-[1440px] mx-auto">
        <div className="relative flex items-center justify-center h-[320px] md:h-[560px]">
          {items.map((item, i) => {
            const pos = position(i, active, items.length);
            const hidden = pos === 'hidden';
            return (
              <button
                key={i}
                type="button"
                onClick={() => setSelected(i)}
                aria-label={`Select photo ${i + 1}: ${item.alt ?? ''}`}
                aria-pressed={i === active}
                aria-hidden={hidden || undefined}
                tabIndex={hidden ? -1 : undefined}
                inert={hidden || undefined}
                className={`absolute aspect-[3/2] cursor-pointer overflow-hidden rounded-[16px] transition-all duration-500 ease-in-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]
                  ${pos === 'center' ? 'z-20 left-1/2 -translate-x-1/2 w-[82%] md:w-[48%] shadow-xl' : ''}
                  ${pos === 'left' ? 'z-10 left-[2%] md:left-[8%] w-[70%] md:w-[40%] scale-90' : ''}
                  ${pos === 'right' ? 'z-10 right-[2%] md:right-[8%] w-[70%] md:w-[40%] scale-90' : ''}
                  ${hidden ? 'z-0 left-1/2 -translate-x-1/2 w-[70%] md:w-[40%] scale-75 opacity-0 pointer-events-none' : ''}`}
              >
                <img
                  src={ready ? mediaUrl(item.src) : undefined}
                  alt={item.alt ?? ''}
                  width={1440}
                  height={960}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
        <div className="flex justify-center items-center gap-2">
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSelected(i)}
              aria-label={`Go to photo ${i + 1}`}
              aria-pressed={active === i}
              className="w-11 h-11 flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E4939]"
            >
              <span
                className={`w-3 h-3 rotate-45 border border-[#7A6846] transition-colors duration-300 motion-reduce:transition-none ${active === i ? 'bg-[#7A6846]' : 'bg-transparent hover:bg-[#7A6846]/30'}`}
              ></span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Benefits ("Why Practice With Us")                                         */
/* ------------------------------------------------------------------------ */

function Benefits({ hold }: { hold: CSSProperties | undefined }) {
  const v = useSection<CmsFieldsValue>('about', 'benefitsText') ?? {};
  const list = useSection<CmsListValue>('about', 'benefitsList')?.items ?? [];
  const back = useSlotImage('about', 'benefitsBack', '/images/client/sakshi-upper-back-stretch.webp');
  const front = useSlotImage('about', 'benefitsFront', '/images/p-11.webp');

  return (
    <section className="py-20 md:py-32 bg-white overflow-hidden relative">
      <Flower className="absolute top-0 right-0 w-[200px] md:w-[400px] opacity-15 pointer-events-none" src={FLOWER_2} />
      <Flower className="absolute bottom-0 left-0 w-[150px] md:w-[350px] opacity-15 pointer-events-none" src={FLOWER_1} />
      <div className="max-w-[1240px] mx-auto px-4 md:px-8 relative z-10">
        <div className="flex flex-col lg:flex-row items-center gap-16 lg:gap-24">
          <div className="relative w-full lg:w-1/2 min-h-[500px] md:min-h-[600px] flex items-center">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] border border-[#B8A47E]/20 rounded-full"></div>
            <div className="absolute top-0 right-0 md:right-10 w-[55%] z-0 rounded-[20px] overflow-hidden shadow-lg">
              <img
                src={back ? mediaUrl(back) : undefined}
                alt="Sakshi practising an upper-body back stretch outdoors"
                width={800}
                height={1200}
                loading="lazy"
                className="w-full h-auto object-cover"
              />
            </div>
            <div className="relative z-10 w-[60%] mt-24 md:mt-32 ml-0 md:ml-10">
              <div className="bg-white p-2 rounded-[24px] shadow-xl">
                <img
                  src={front ? mediaUrl(front) : undefined}
                  alt="Sakshi practising tree pose"
                  width={408}
                  height={612}
                  loading="lazy"
                  className="w-full h-auto object-cover rounded-[20px] bg-[#D8D6D7]"
                />
              </div>
            </div>
          </div>
          <div className="w-full lg:w-1/2 pl-0 lg:pl-10">
            {v.eyebrow && (
              <div className="inline-flex items-center gap-2 mb-6">
                <Star className="text-[#B8A47E] w-4 h-4 fill-current" />
                <span className="text-[#B8A47E] font-lato text-[12px] uppercase tracking-[0.2em] font-bold" style={hold}>
                  {v.eyebrow}
                </span>
              </div>
            )}
            <h2
              className="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] lg:text-[56px] leading-[1.1] mb-8 uppercase max-w-[600px]"
              style={hold}
            >
              {v.line1} <span className="text-[#B8A47E]">{v.line2Accent}</span>
              {v.line3 && ` ${v.line3}`}
            </h2>
            {v.intro && (
              <p className="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em] mb-10 max-w-[500px]" style={hold}>
                {v.intro}
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4" style={hold}>
              {list.map((item, i) => (
                <div key={i} className="flex items-center gap-3 group">
                  <div className="w-6 h-6 rounded-full bg-[#FAFAF9] flex items-center justify-center group-hover:bg-[#B8A47E] transition-colors duration-300">
                    <Check size={14} className="text-[#B8A47E] group-hover:text-white transition-colors duration-300" />
                  </div>
                  <span className="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em] group-hover:opacity-100 transition-opacity">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Philosophy                                                                */
/* ------------------------------------------------------------------------ */

const SPIN_STYLE = `
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 20s linear infinite;
        }
      `;

function Philosophy({ hold }: { hold: CSSProperties | undefined }) {
  const v = useSection<CmsFieldsValue>('about', 'philosophy') ?? {};
  const book = useText('site', 'buttons.book');
  const photo = useSlotImage('about', 'intro', '/images/about/sakshi_pranayama.webp');

  return (
    <section className="py-20 md:py-32 bg-[#F6F4EF] overflow-hidden relative">
      <Flower className="absolute top-10 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none" src={FLOWER_1} />
      <Flower className="absolute bottom-10 right-0 w-[200px] md:w-[400px] opacity-20 pointer-events-none" src={FLOWER_2} />
      <div className="max-w-[1240px] mx-auto px-4 md:px-8">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-24">
          <div className="w-full lg:w-1/2">
            {v.eyebrow && (
              <div className="inline-flex items-center gap-2 mb-4">
                <span className="w-8 h-[1px] bg-[#B8A47E]"></span>
                <span className="text-[#B8A47E] font-lato text-[12px] uppercase tracking-[0.2em] font-bold" style={hold}>
                  {v.eyebrow}
                </span>
              </div>
            )}
            <h2
              className="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] lg:text-[56px] leading-[1.1] mb-8 uppercase max-w-[600px]"
              style={hold}
            >
              {v.line1}
              <span className="text-[#B8A47E]"> {v.line2Accent}</span>
              {v.line3 && ` ${v.line3}`}
              {v.line4Accent && <span className="text-[#B8A47E]"> {v.line4Accent}</span>}
            </h2>
            <p className={`text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em] ${v.paragraph2 ? 'mb-6' : 'mb-10'}`} style={hold}>
              {v.paragraph1}
            </p>
            {v.paragraph2 && (
              <p className="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em] mb-10" style={hold}>
                {v.paragraph2}
              </p>
            )}
            <a
              href="/checkout"
              style={hold}
              className="inline-flex items-center gap-3 bg-[#3E4939] text-white font-lato font-bold text-[13px] uppercase tracking-[0.1em] py-4 px-8 rounded-[20px_0_20px_0] hover:bg-[#B8A47E] hover:text-white transition-all duration-300 shadow-lg hover:shadow-xl"
            >
              {book}
            </a>
          </div>
          <div className="w-full lg:w-1/2 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[300px] md:max-w-[450px] lg:max-w-[500px] aspect-square">
              <div className="absolute inset-0 border-2 border-[#B8A47E]/30 rounded-full animate-spin-slow"></div>
              <div className="absolute inset-4 rounded-full overflow-hidden shadow-2xl">
                <img
                  src={photo ? mediaUrl(photo) : undefined}
                  alt="Sakshi Pranayama Meditation"
                  className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-700"
                />
              </div>
              <div className="absolute bottom-8 -left-4 bg-white px-6 py-4 rounded-[16px] shadow-lg border border-[#E8E4DC] hidden md:block">
                <p className="font-family-edensor text-[#3E4939] text-[24px]" style={hold}>
                  {v.statValue}
                </p>
                <p className="font-lato text-[#7A8B6E] text-[12px] uppercase tracking-wider" style={hold}>
                  {v.statLabel}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <style>{SPIN_STYLE}</style>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Page                                                                      */
/* ------------------------------------------------------------------------ */

export default function About() {
  const hold = useHoldStyle();
  const intro = useSection<CmsFieldsValue>('about', 'intro') ?? {};

  return (
    <div className="w-full bg-white">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-[#B8A47E]/5 to-transparent rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#7A8B6E]/5 to-transparent rounded-full blur-3xl"></div>
      </div>
      <TitleHero headline={intro.headline ?? ''} hold={hold} />
      <Story intro={intro} hold={hold} />
      <FeatureCards hold={hold} />
      <PhotoCarousel />
      <Benefits hold={hold} />
      <Philosophy hold={hold} />
      <ContactSection />
    </div>
  );
}
