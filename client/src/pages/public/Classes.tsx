/**
 * Classes `/classes` — docs/_spec/04-classes.md §13 (verbatim live Classes chunk).
 * Order: Hero (title + [OfferStrip] + slideshow card) → How classes work → Weekly schedule table
 * → Pricing `#pricing-plans` → Testimonials.
 * OWNER: Frontend Dev 2.
 */
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Gift,
  Info,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import type { CmsFactsValue, CmsFieldsValue, CmsListValue, HeroImage } from '@shared/types';
import OfferStrip from '@/components/OfferStrip';
import Testimonials from '@/components/Testimonials';
import { useClassSchedule } from '@/hooks/useClassSchedule';
import { formatRupeesFloor, formatINR, usePricingPlans, type PricingPlanView } from '@/hooks/usePricingPlans';
import { HIDDEN_STYLE, useContentReady, useHoldStyle, useSection, useSiteContent } from '@/hooks/useSiteContent';
import { asset, mediaUrl } from '@/lib/asset';

/* ------------------------------------------------------------------------ */
/* Helpers                                                                   */
/* ------------------------------------------------------------------------ */

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Live `Jr(days, short=false)`: consecutive run → "Monday to Friday" / "Mon - Fri", else comma list. */
function formatDayRange(days: string[], short = false): string {
  const n = (d: string) => (short ? d.slice(0, 3) : d);
  if (days.length > 1 && WEEK_DAYS.indexOf(days[days.length - 1]) - WEEK_DAYS.indexOf(days[0]) === days.length - 1) {
    return `${n(days[0])}${short ? ' - ' : ' to '}${n(days[days.length - 1])}`;
  }
  return days.map(n).join(', ');
}

const DEFAULT_SLIDES: HeroImage[] = [
  { image: '/images/classes/hero/slide_1_meditation.webp', alt: 'Sakshi seated in meditation outdoors', custom: false },
  { image: '/images/classes/hero/slide_2_camel.webp', alt: 'Sakshi practising camel pose outdoors', custom: false },
  { image: '/images/classes/hero/slide_3_alignment.webp', alt: 'Sakshi practising a standing side stretch outdoors', custom: false },
  { image: '/images/classes/hero/slide_4_balance.webp', alt: 'Sakshi practising an arm balance outdoors', custom: false },
  { image: '/images/classes/hero/slide_5_flexibility.webp', alt: 'Sakshi practising a supported inversion outdoors', custom: false },
];

function useClassesSlides() {
  const { content } = useSiteContent();
  const ready = useContentReady();
  const raw = content?.heroes?.classesSlides;
  const slides = (raw && raw.length > 0 ? raw : DEFAULT_SLIDES).map((s) => ({ image: mediaUrl(s.image), alt: s.alt }));
  return { slides, ready };
}

function useFields(page: 'classes' | 'site', id: string): CmsFieldsValue {
  return useSection<CmsFieldsValue>(page, id) ?? {};
}

const FLOWER_1 = '/images/flower-bg-1.webp';
const FLOWER_2 = '/images/flower-bg-2.webp';

/* ------------------------------------------------------------------------ */
/* Hero slideshow card                                                       */
/* ------------------------------------------------------------------------ */

const CTRL_BTN =
  'w-11 h-11 rounded-full bg-white/20 hover:bg-white/30 border border-white/30 text-white flex items-center justify-center cursor-pointer';

function HeroCard() {
  const { schedule } = useClassSchedule();
  const batches = schedule.batches;
  const { bonuses } = usePricingPlans();
  const heroFact = bonuses.heroFact;
  const v = useFields('classes', 'hero');
  const b = useFields('site', 'buttons');
  const hold = useHoldStyle();
  const { slides, ready } = useClassesSlides();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const stopped = !ready || paused || hovered || !!reducedMotion || !visible || !pageVisible;
  const current = slides[index % slides.length];

  useEffect(() => {
    const onVis = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    const io =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.1 });
    if (ref.current) io?.observe(ref.current);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      io?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (stopped) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => clearInterval(id);
  }, [stopped, index, slides.length]);

  const facts = [
    ...(v.sessionFact ? [v.sessionFact] : []),
    `${batches.length} ${batches.length === 1 ? 'batch' : 'batches'} a day`,
    '20 classes a month',
    ...(heroFact ? [heroFact] : []),
  ];

  return (
    <div ref={ref} className="relative w-full" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <div className="relative w-full min-h-[680px] lg:min-h-[720px] rounded-[28px] md:rounded-[40px] overflow-hidden shadow-[0_20px_50px_rgba(62,73,57,0.18)] border border-[#E8E4DC] bg-[#3E4939]">
        <AnimatePresence initial={false}>
          {ready && current && (
            <motion.div
              key={`${index}:${current.image}`}
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.8, ease: 'easeInOut' }}
              className="absolute inset-0 w-full h-full"
            >
              <img src={current.image} alt={current.alt} className="w-full h-full object-cover object-[60%_center]" />
            </motion.div>
          )}
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-[#1F261C]/95 via-[#1F261C]/55 to-[#1F261C]/30 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1F261C]/95 via-[#1F261C]/65 to-[#1F261C]/10 pointer-events-none" />
        <div className="relative z-20 p-6 md:p-10 text-left">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            {v.badge1 && (
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/90 text-[#3E4939]">
                <span className="w-2 h-2 rounded-full bg-[#7A8B6E] shrink-0" aria-hidden="true" />
                <span className="font-lato text-[11px] md:text-[12px] font-bold uppercase tracking-wider" style={hold}>
                  {v.badge1}
                </span>
              </div>
            )}
            {v.badge2 && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#3E4939]/85 text-white border border-white/20">
                <Sparkles size={14} className="text-[#D4C49A] shrink-0" aria-hidden="true" />
                <span className="font-lato text-[11px] md:text-[12px] font-medium tracking-wide" style={hold}>
                  {v.badge2}
                </span>
              </div>
            )}
          </div>
          <div className="space-y-4 max-w-[760px] lg:max-w-[58%] py-12 md:py-16">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#CBBB8E] text-[#3E4939] font-lato text-[11px] uppercase tracking-widest font-bold">
              <Compass size={13} className="shrink-0" aria-hidden="true" />
              <span style={hold}>
                {v.daysPrefix} · {formatDayRange(schedule.days, true).toUpperCase().replace(' - ', ' TO ')}
              </span>
            </div>
            <h2
              className="font-family-edensor text-white text-[34px] sm:text-[44px] md:text-[54px] lg:text-[62px] leading-[1.05] tracking-wide"
              style={hold}
            >
              {v.headline}
            </h2>
            <p className="font-lato text-[#E8E4DC] text-[14px] md:text-[17px] leading-[1.6] max-w-[620px]" style={hold}>
              {v.paragraph}
            </p>
            <div className="pt-2 md:pt-4 flex flex-wrap items-center gap-4">
              <Link
                to="/checkout"
                className="inline-flex items-center gap-2 bg-[#CBBB8E] hover:bg-[#D4C49A] text-[#3E4939] font-lato font-bold text-[13px] md:text-[14px] uppercase tracking-widest py-3.5 px-7 rounded-[18px_0_18px_0] transition-colors"
              >
                <span style={hold}>{b.book}</span>
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
              <a
                href="#pricing-plans"
                className="inline-flex items-center min-h-11 text-white font-lato text-[14px] md:text-[16px] font-semibold underline underline-offset-4 decoration-white/60 hover:decoration-white"
                style={hold}
              >
                {b.pricing}
              </a>
            </div>
            {v.line && (
              <p className="inline-flex items-center gap-2 text-white font-lato text-[13px] md:text-[15px]">
                <ShieldCheck size={18} className="text-[#D4C49A] shrink-0" aria-hidden="true" />
                <span style={hold}>{v.line}</span>
              </p>
            )}
          </div>
          <ul className="flex flex-wrap gap-2 text-white font-lato text-[12px] md:text-[14px]" aria-label="Class facts">
            {facts.map((f, i) => (
              <li key={f} className="rounded-full bg-white/15 px-4 py-2" style={i === 0 && v.sessionFact ? hold : undefined}>
                {f}
              </li>
            ))}
          </ul>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-4">
            <div className="flex items-center" aria-label="Background images">
              {slides.map((s, i) => (
                <button
                  key={`${i}:${s.image}`}
                  onClick={() => setIndex(i)}
                  aria-label={`Show image ${i + 1}`}
                  aria-pressed={index === i}
                  className="w-11 h-11 flex items-center justify-center cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span aria-hidden="true" className={`h-2 rounded-full ${index === i ? 'w-6 bg-white' : 'w-2 bg-white/50'}`} />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2.5">
              {!reducedMotion && (
                <button
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? 'Play Slideshow' : 'Pause Slideshow'}
                  className={CTRL_BTN}
                >
                  {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
                </button>
              )}
              <button
                onClick={() => setIndex((i) => (i - 1 + slides.length) % slides.length)}
                aria-label="Previous image"
                className={CTRL_BTN}
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <button onClick={() => setIndex((i) => (i + 1) % slides.length)} aria-label="Next image" className={CTRL_BTN}>
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Weekly schedule                                                           */
/* ------------------------------------------------------------------------ */

function WeeklySchedule() {
  const { schedule, error } = useClassSchedule();
  const { days, batches } = schedule;
  const w = useFields('classes', 'weekly');
  const b = useFields('site', 'buttons');
  const hold = useHoldStyle();

  return (
    <section className="py-16 md:py-24 bg-[#F9F9F9] relative overflow-hidden">
      <div className="absolute top-10 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-0">
        <img src={asset(FLOWER_1)} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute bottom-10 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none z-0">
        <img src={asset(FLOWER_2)} alt="" className="w-full h-auto" />
      </div>
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 relative z-10">
        <h2
          className="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] lg:text-[56px] leading-[1.1] text-center mb-4"
          style={hold}
        >
          {w.line1} <span className="text-[#B8A47E]">{w.line2}</span>
        </h2>
        {w.subline && (
          <p className="text-center text-[#5A6655] text-[16px] md:text-[17px] mb-12" style={hold}>
            {w.subline}
          </p>
        )}
        {error && (
          <p role="alert" className="mb-6 text-center text-[#3E4939]">
            {error}
          </p>
        )}
        <div
          className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-[#3E4939]"
          tabIndex={0}
          role="region"
          aria-label="Weekly class schedule; scroll horizontally to see all days"
        >
          <table className="w-full min-w-[1100px] border border-[#E5E5E5] bg-[#F4F4F0] table-fixed">
            <caption className="sr-only">
              {batches.length} online group yoga batches, {formatDayRange(days)}, Indian Standard Time
            </caption>
            <thead>
              <tr className="border-b border-[#E5E5E5]">
                <th scope="col" className="p-4 border-r border-[#E5E5E5] text-[#666666] text-sm font-medium">
                  Time (IST)
                </th>
                {WEEK_DAYS.map((d) => (
                  <th
                    key={d}
                    scope="col"
                    className="p-4 text-center text-[#666666] text-sm font-medium border-r border-[#E5E5E5] last:border-r-0"
                  >
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {batches.map((batch) => (
                <tr key={batch.time} className="border-b border-[#E5E5E5] last:border-b-0">
                  <th scope="row" className="p-4 text-center text-[#666666] text-sm font-medium border-r border-[#E5E5E5]">
                    {batch.slot}
                  </th>
                  {WEEK_DAYS.map((day) => (
                    <td
                      key={`${day}-${batch.time}`}
                      className="relative group border-r border-[#E5E5E5] last:border-r-0 p-4 text-center align-middle bg-[#F4F4F0]"
                    >
                      {days.includes(day) ? (
                        <div className="flex min-h-[175px] flex-col items-center justify-center gap-2">
                          <h3 className="font-bold text-[#3E4939] uppercase text-sm tracking-wider" style={hold}>
                            {w.cellTitle}
                          </h3>
                          {w.cellNote && (
                            <p className="text-[#7A8B6E] text-xs font-medium" style={hold}>
                              {w.cellNote}
                            </p>
                          )}
                          <p className="text-[#5A6655] text-xs leading-relaxed">{batch.info}</p>
                          <Link
                            to={`/checkout?batch=${encodeURIComponent(batch.time)}`}
                            aria-label={`${b.book} · ${day} ${batch.time} online group yoga`}
                            className="mt-2 inline-flex min-h-11 items-center justify-center rounded-[12px_0_12px_0] bg-[#4A5240] px-4 py-3 text-white hover:bg-[#3E4939] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E4939] transition-colors"
                          >
                            <span className="text-[11px] font-bold uppercase tracking-wider" style={hold}>
                              {b.book}
                            </span>
                          </Link>
                        </div>
                      ) : (
                        <span className="text-[#7A8B6E] text-xs" style={hold}>
                          {w.emptyCell}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {w.swipeHint && (
          <p className="mt-4 text-center text-[#7A8B6E] text-sm" style={hold}>
            {w.swipeHint}
          </p>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Pricing                                                                   */
/* ------------------------------------------------------------------------ */

type CardItem = (PricingPlanView & { isBonusBox?: false }) | { isBonusBox: true; title: string };

const STAR_PATH =
  'M12 2L13.09 7.26L18 5L15.45 9.12L20.71 10.21L15.45 11.29L18 15L13.09 12.74L12 18L10.91 12.74L6 15L8.55 10.88L3.29 9.79L8.55 8.71L6 5L10.91 7.26L12 2Z';

function Pricing() {
  const { schedule } = useClassSchedule();
  const { plans, loading, error, bestValueLabel, bonuses, offer } = usePricingPlans();
  const p = useFields('classes', 'pricing');
  const hold = useHoldStyle();
  const b = useFields('site', 'buttons');

  const cards: CardItem[] = plans.length
    ? [...plans, ...(bonuses.heading ? [{ isBonusBox: true as const, title: p.bonusesTitle }] : [])]
    : [];
  const footnote = plans[0]?.display.footnote;

  const details: Array<{ label: string; value: string; icon: LucideIcon; owner: boolean }> = [
    { label: 'Duration', value: p.durationValue, icon: Clock, owner: true },
    {
      label: 'Schedule',
      value: `${formatDayRange(schedule.days, true).replace(' - ', ' to ')} · 20 classes a month`,
      icon: CalendarDays,
      owner: false,
    },
    { label: 'Level', value: p.levelValue, icon: ChartNoAxesColumnIncreasing, owner: true },
    { label: 'Format', value: p.formatValue, icon: Video, owner: true },
  ];

  return (
    <section
      id="pricing-plans"
      className="w-full scroll-mt-24 py-20 md:py-28 bg-gradient-to-br from-[#F5F3EE] via-[#FAF9F6] to-[#F0EDE6] relative overflow-hidden"
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-[5%] w-40 h-40 rounded-full bg-gradient-to-br from-[#3E4939]/8 to-[#7A8B6E]/5 blur-2xl animate-pulse" />
        <div className="absolute bottom-32 right-[8%] w-32 h-32 rounded-full bg-gradient-to-br from-[#B8A47E]/12 to-[#7A8B6E]/8 blur-xl animate-[pulse_5s_ease-in-out_infinite]" />
        <div className="absolute top-1/2 right-[3%] w-36 h-36 rounded-full bg-gradient-to-tl from-[#3E4939]/6 to-[#B8A47E]/10 blur-2xl animate-[pulse_6s_ease-in-out_infinite_1s]" />
        <div className="absolute top-[30%] left-[20%] w-20 h-20 rounded-full bg-[#B8A47E]/8 blur-lg animate-[pulse_7s_ease-in-out_infinite]" />
      </div>
      <svg
        className="absolute top-16 left-[3%] w-32 h-32 opacity-[0.08] drop-shadow-sm"
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M50 20C50 20 55 35 50 50C45 35 50 20 50 20Z" fill="#3E4939" />
        <path d="M50 50C50 50 35 45 30 30C45 35 50 50 50 50Z" fill="#3E4939" />
        <path d="M50 50C50 50 65 45 70 30C55 35 50 50 50 50Z" fill="#3E4939" />
        <path d="M50 50C50 50 25 55 15 45C30 50 50 50 50 50Z" fill="#3E4939" />
        <path d="M50 50C50 50 75 55 85 45C70 50 50 50 50 50Z" fill="#3E4939" />
        <circle cx="50" cy="50" r="8" fill="#B8A47E" opacity="0.5" />
      </svg>
      <div className="absolute top-0 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-10">
        <img src={asset('/images/b-1.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute bottom-0 right-0 translate-x-1/3 w-[120px] md:w-[200px] opacity-10 z-0 pointer-events-none">
        <img src={asset('/images/b-3.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="max-w-[92%] md:max-w-[85%] lg:max-w-[80%] mx-auto relative z-20">
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-14">
          <div className="w-full lg:w-[38%] min-w-0 flex flex-col">
            <div className="text-left mb-6">
              {p.eyebrow && (
                <div className="inline-flex items-center gap-2 mb-4">
                  <span className="w-8 h-[2px] bg-gradient-to-r from-[#B8A47E] to-[#3E4939]" />
                  <span className="text-[#B8A47E] font-lato text-[11px] uppercase tracking-[0.2em] font-bold" style={hold}>
                    {p.eyebrow}
                  </span>
                </div>
              )}
              <h2
                className="font-lato text-[26px] md:text-[30px] font-bold text-[#3E4939] leading-tight mb-5 text-balance"
                style={hold}
              >
                {p.heading}
              </h2>
              {p.badge && (
                <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#B8A47E]/60 bg-[#ECE7D5] px-4 py-2 text-[#3E4939] font-lato text-[12px] md:text-[13px] font-semibold leading-relaxed">
                  <BadgeCheck size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
                  <span style={hold}>{p.badge}</span>
                </p>
              )}
            </div>
            <dl aria-label="Class details" className="bg-white rounded-3xl px-5 md:px-6 divide-y divide-[#E3E1D8]">
              {details.map(({ label, value, icon: Icon, owner }) => (
                <div key={label} className="flex items-center gap-4 py-5 md:py-6">
                  <span className="flex h-11 w-11 md:h-12 md:w-12 shrink-0 items-center justify-center rounded-full bg-[#ECE7D5] text-[#727A59]">
                    <Icon size={23} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 font-lato">
                    <dt className="text-[#887449] text-[11px] md:text-[12px] uppercase tracking-[0.12em] font-semibold mb-1">{label}</dt>
                    <dd className="text-[#3E4939] text-[16px] md:text-[18px] font-bold leading-snug" style={owner ? hold : undefined}>
                      {value}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
          <div className="w-full lg:w-[62%]">
            {loading && (
              <p role="status" className="text-[#3E4939]">
                Loading pricing plans…
              </p>
            )}
            {error && (
              <p role="alert" className="text-[#3E4939]">
                {error}
              </p>
            )}
            {offer && plans.length > 0 && (offer.label || offer.headline) && (
              <div className="mb-6 flex flex-col items-start gap-3">
                {offer.label && (
                  <span className="inline-flex rounded-full bg-[#3E4939] px-4 py-1.5 font-lato text-[11px] md:text-[12px] font-bold uppercase tracking-[0.15em] text-[#F0EBDD]">
                    {offer.label}
                  </span>
                )}
                {offer.headline && (
                  <p className="font-lato text-[20px] md:text-[24px] font-bold leading-snug text-[#3E4939] text-balance">
                    {offer.headline}
                  </p>
                )}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {cards.map((item, i) => (
                <PlanCard
                  key={i}
                  item={item}
                  bestValueLabel={bestValueLabel}
                  bonuses={bonuses}
                  hold={hold}
                  book={b.book}
                />
              ))}
            </div>
            {footnote && <p className="font-lato text-[12px] leading-relaxed text-[#5A6655] mt-4">{footnote}</p>}
          </div>
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[#EDE9E0]/40 to-transparent pointer-events-none" />
    </section>
  );
}

function PlanCard({
  item,
  bestValueLabel,
  bonuses,
  hold,
  book,
}: {
  item: CardItem;
  bestValueLabel: string;
  bonuses: ReturnType<typeof usePricingPlans>['bonuses'];
  hold: CSSProperties | undefined;
  book: string;
}) {
  const highlight = !item.isBonusBox && item.highlight;
  const d = item.isBonusBox ? null : item.display;
  const hasBonus = !item.isBonusBox && bonuses.planIds.includes(item.planId);

  return (
    <article
      aria-label={item.title}
      className={`group relative rounded-[28px] p-7 md:p-8 flex flex-col items-center text-center
                    transition-all duration-500 ease-out overflow-hidden
                    ${highlight ? 'bg-gradient-to-br from-[#3E4939] via-[#4A5744] to-[#3E4939] text-white shadow-[0_20px_50px_rgba(62,73,57,0.3)]' : 'bg-white/90 backdrop-blur-sm border border-[#E8E4DC]/80 shadow-[0_8px_32px_rgba(62,73,57,0.08)]'}
                    hover:shadow-[0_24px_60px_rgba(62,73,57,0.2)] hover:-translate-y-2 ${highlight ? 'pt-12 md:pt-14' : ''}`}
    >
      <div
        className={`absolute inset-0 rounded-[28px] opacity-0 group-hover:opacity-100 transition-opacity duration-500
                    ${highlight ? 'bg-gradient-to-t from-[#B8A47E]/15 to-transparent' : 'bg-gradient-to-br from-[#B8A47E]/8 via-transparent to-[#3E4939]/5'}`}
      />
      {highlight && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20 rounded-b-2xl bg-[#CBBB8E] text-[#3E4939] text-[10px] md:text-[11px] font-bold uppercase tracking-[0.15em] px-5 py-2">
          {bestValueLabel}
        </div>
      )}
      <div className="relative z-10 w-full flex flex-col flex-1">
        {item.isBonusBox ? (
          <div className="flex flex-col items-center h-full py-3">
            <h3
              className="font-lato text-[#3E4939] font-bold text-[20px] md:text-[22px] uppercase tracking-[0.1em] mb-2"
              style={hold}
            >
              {item.title}
            </h3>
            <p className="font-lato text-[#887449] text-[12px] uppercase tracking-[0.06em] mb-5">{bonuses.heading}</p>
            <ul className="w-full divide-y divide-[#E3E1D8] border-t border-[#E3E1D8] text-left">
              {bonuses.items.map((text, i) => (
                <li key={i} className="flex items-center gap-3 py-4 text-[#3E4939] text-[15px] md:text-[16px] font-lato">
                  <span className="w-9 h-9 rounded-full bg-[#ECE7D5] text-[#727A59] flex items-center justify-center shrink-0">
                    <Check size={18} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="font-medium">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          d && (
            <>
              <h3
                className={`font-lato font-bold text-[17px] md:text-[19px] uppercase tracking-[0.1em] mb-5 mt-4
                          ${highlight ? 'text-white' : 'text-[#3E4939]'}`}
              >
                {item.title}
              </h3>
              <div className="mb-5 relative flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
                {d.oldPricePaise !== null && (
                  <span className={`font-lato text-[18px] md:text-[20px] ${highlight ? 'text-[#F0EBDD]' : 'text-[#5A6655]'}`}>
                    <span className="sr-only">Earlier price </span>
                    <s>{formatINR(d.oldPricePaise)}</s>
                  </span>
                )}
                <span
                  className={`font-family-edensor text-[48px] md:text-[56px] font-bold leading-none
                            ${highlight ? 'text-white' : 'text-[#3E4939]'}`}
                >
                  {item.now}
                </span>
              </div>
              <div className={`font-lato text-[14px] leading-relaxed mb-6 ${highlight ? 'text-[#F0EBDD]' : 'text-[#5A6655]'}`}>
                {d.freeMonthsLine && <p className="font-bold mb-2">{d.freeMonthsLine}</p>}
                {d.perMonthPaise === null ? (
                  item.months === 1 ? (
                    <p>20 live classes</p>
                  ) : null
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span>
                      {d.perMonthLabel === 'per month'
                        ? `${formatRupeesFloor(d.perMonthPaise)}/month`
                        : `${formatRupeesFloor(d.perMonthPaise)} ${d.perMonthLabel}`}
                    </span>
                    {d.savePercent !== null && (
                      <span
                        className={`rounded-full px-3 py-1 font-bold text-[#3E4939] ${highlight ? 'bg-[#CBBB8E]' : 'bg-[#ECE7D5]'}`}
                      >
                        Save {d.savePercent}%
                      </span>
                    )}
                  </div>
                )}
                {hasBonus && (
                  <p className="flex items-center justify-center gap-2 mt-3 mb-2">
                    <Gift size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
                    <span>{bonuses.cardLine}</span>
                  </p>
                )}
              </div>
              <Link
                to={`/checkout?plan=${item.planId}`}
                className={`group/btn relative flex items-center justify-center gap-3 w-full py-4 px-6 rounded-xl mt-auto
                            transition-all duration-400 overflow-hidden
                            ${highlight ? 'bg-[#CBBB8E] hover:bg-[#D8C99F] border border-transparent text-[#3E4939]' : 'bg-gradient-to-r from-[#3E4939]/5 to-[#3E4939]/10 hover:from-[#3E4939] hover:to-[#4A5744] border border-transparent hover:border-[#3E4939]'}`}
              >
                <div className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/15 to-transparent" />
                <span
                  className={`font-lato font-bold text-[12px] uppercase tracking-[0.15em] transition-colors duration-300 relative z-10
                            ${highlight ? 'text-[#3E4939]' : 'text-[#3E4939] group-hover/btn:text-white'}`}
                  style={hold}
                >
                  {book}
                </span>
                <svg
                  width="20"
                  height="10"
                  viewBox="0 0 20 10"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`group-hover/btn:translate-x-1.5 transition-all duration-300 relative z-10
                              ${highlight ? 'text-[#3E4939]' : 'text-[#3E4939] group-hover/btn:text-white'}`}
                >
                  <path
                    d="M19.5 5L15 0.5M19.5 5L15 9.5M19.5 5H0"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
            </>
          )
        )}
      </div>
      {!item.isBonusBox && (
        <div className={`absolute top-5 right-5 w-6 h-6 opacity-15 ${highlight ? 'text-white' : 'text-[#B8A47E]'}`}>
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d={STAR_PATH} />
          </svg>
        </div>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------------ */
/* Page                                                                      */
/* ------------------------------------------------------------------------ */

export default function Classes() {
  const { schedule } = useClassSchedule();
  const { bonuses } = usePricingPlans();
  const whatYouGet = useSection<CmsListValue>('classes', 'whatYouGet');
  const atAGlance = useSection<CmsFactsValue>('classes', 'atAGlance');
  const intro = useFields('classes', 'intro');
  const how = useFields('classes', 'howItWorks');
  const b = useFields('site', 'buttons');
  const hold = useHoldStyle();
  const listHold = whatYouGet ? hold : HIDDEN_STYLE;
  const factsHold = atAGlance ? hold : HIDDEN_STYLE;
  const wyg = whatYouGet ?? { heading: '', intro: '', items: [] };
  const glance = atAGlance ?? { items: [] };
  const batches = schedule.batches;

  return (
    <div className="w-full bg-white">
      <section className="relative pt-24 md:pt-32 pb-16 text-center overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-[#B8A47E]/10 to-transparent rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#7A8B6E]/10 to-transparent rounded-full blur-3xl" />
        </div>
        <div className="absolute top-20 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-0">
          <img src={asset(FLOWER_1)} alt="" className="w-full h-auto" />
        </div>
        <div className="absolute bottom-10 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none z-0">
          <img src={asset(FLOWER_2)} alt="" className="w-full h-auto" />
        </div>
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 relative z-10">
          <div className="relative inline-block mb-10">
            <h1
              className="font-family-edensor pt-15 text-[#3E4939] text-[72px] md:text-[120px] lg:text-[160px] leading-[0.8] uppercase tracking-wide wrap-anywhere relative z-10"
              style={hold}
            >
              {intro.headline}
            </h1>
            <div className="absolute -top-4 -right-8 text-[#B8A47E] animate-pulse pt-10">
              <Sparkles size={32} strokeWidth={1} />
            </div>
          </div>
          <OfferStrip className="mb-6 md:mb-8" />
          <HeroCard />
        </div>
      </section>

      <section aria-labelledby="how-classes-work" className="max-w-7xl mx-auto px-4 md:px-8 py-12 md:py-20">
        <h2
          id="how-classes-work"
          className="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] text-center mb-8 md:mb-10"
          style={hold}
        >
          {how.heading}
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 wrap-anywhere bg-[#F7F6F0] border border-[#E8E4DC] rounded-[24px] p-4 md:p-6">
          <article aria-labelledby="class-benefits" className="min-w-0 bg-white rounded-[24px] p-6 md:p-7 border border-[#E8E4DC]">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-[#EDE7D3] text-[#6B745E] flex items-center justify-center shrink-0">
                <Users size={24} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h3 id="class-benefits" className="text-[28px] font-family-edensor text-[#3E4939] leading-tight" style={listHold}>
                {wyg.heading}
              </h3>
            </div>
            {wyg.intro && (
              <p className="font-lato text-[16px] md:text-[17px] text-[#5A6655] leading-relaxed mb-4" style={listHold}>
                {wyg.intro}
              </p>
            )}
            <ul className="divide-y divide-[#E8E4DC] border-t border-[#E8E4DC] font-lato" style={listHold}>
              {wyg.items.map((text, i) => (
                <li key={i} className="flex items-start gap-3 py-5 text-[16px] md:text-[17px] text-[#3E4939] leading-relaxed">
                  <Check size={19} strokeWidth={1.75} className="text-[#887449] shrink-0 mt-1" aria-hidden="true" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </article>

          <article aria-labelledby="class-times" className="min-w-0 bg-white rounded-[24px] p-6 md:p-7 border border-[#E8E4DC]">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-[#EDE7D3] text-[#6B745E] flex items-center justify-center shrink-0">
                <Clock size={24} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h3 id="class-times" className="text-[28px] font-family-edensor text-[#3E4939] leading-tight" style={hold}>
                {how.timeTitle}
              </h3>
            </div>
            {how.timeNote && (
              <p className="font-lato text-[16px] md:text-[17px] text-[#5A6655] leading-relaxed mb-5" style={hold}>
                {how.timeNote}
              </p>
            )}
            {[
              { label: 'Morning', suffix: 'AM' },
              { label: 'Evening', suffix: 'PM' },
            ].map((g) => (
              <div key={g.label} className="mb-5 last:mb-0">
                <h4 className="font-lato text-[13px] font-semibold tracking-widest uppercase text-[#887449] mb-2">{g.label}</h4>
                <ul aria-label={`${g.label} batches`} className="divide-y divide-[#E8E4DC] border-t border-[#E8E4DC] font-lato">
                  {batches
                    .filter((bt) => bt.time.endsWith(g.suffix))
                    .map((bt) => (
                      <li key={bt.time} className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-3 py-4 text-[16px] leading-relaxed">
                        <span className="text-[#3E4939] font-medium tabular-nums">{bt.slot.replace(' - ', ' – ')}</span>
                        <span className="text-[#5A6655] text-right">
                          {bt.info === 'Sakshi (Holistic Wellness Coach)'
                            ? 'With Sakshi'
                            : bt.info === 'Certified Yoga Instructor'
                              ? 'Certified instructor'
                              : bt.info}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </article>

          <article aria-labelledby="class-facts" className="min-w-0 bg-white rounded-[24px] p-6 md:p-7 border border-[#E8E4DC]">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-[#EDE7D3] text-[#6B745E] flex items-center justify-center shrink-0">
                <Info size={24} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h3 id="class-facts" className="text-[28px] font-family-edensor text-[#3E4939] leading-tight" style={hold}>
                {how.glanceTitle}
              </h3>
            </div>
            <dl className="divide-y divide-[#E8E4DC] font-lato mb-6">
              <div className="pb-4">
                <dt className="text-[13px] font-semibold tracking-widest uppercase text-[#887449] mb-1">Days</dt>
                <dd className="text-[16px] md:text-[17px] text-[#3E4939] leading-relaxed">
                  <span>{formatDayRange(schedule.days)}</span>
                  <span className="block">20 classes a month</span>
                </dd>
              </div>
              {glance.items.map((f, i) => (
                <div key={i} className="py-4 last:pb-0" style={factsHold}>
                  <dt className="text-[13px] font-semibold tracking-widest uppercase text-[#887449] mb-1">{f.label}</dt>
                  <dd className="text-[16px] md:text-[17px] text-[#3E4939] leading-relaxed">{f.value}</dd>
                </div>
              ))}
            </dl>
            {bonuses.heading && (
              <section aria-labelledby="class-plan-inclusions" className="bg-[#3E4939] rounded-[18px] p-5 font-lato">
                <h4 id="class-plan-inclusions" className="text-[#D4C49A] text-[16px] font-semibold leading-relaxed mb-3">
                  {bonuses.heading}
                </h4>
                <ul className="space-y-3 text-white text-[15px] leading-relaxed">
                  {bonuses.items.map((text, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check size={17} strokeWidth={1.75} className="shrink-0 mt-1 text-[#D4C49A]" aria-hidden="true" />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </article>
        </div>
        <div className="text-center mt-8">
          <Link
            to="/checkout"
            className="inline-flex items-center justify-center gap-3 bg-[#3E4939] hover:bg-[#52624C] text-white font-lato font-bold text-[14px] uppercase tracking-widest py-4 px-8 rounded-[18px_0_18px_0] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]"
            style={hold}
          >
            {b.book} <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <WeeklySchedule />
      <Pricing />
      <Testimonials />
    </div>
  );
}
