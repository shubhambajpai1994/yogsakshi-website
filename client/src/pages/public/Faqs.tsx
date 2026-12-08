/**
 * FAQs `/faqs` — docs/_spec/07-faqs.md §16 (verbatim live DOM / Faqs chunk).
 * Title hero + banner → accordion (first item open, single-open, CSS max-height + opacity 500ms)
 * → "Still have a question?" box. Built-in JSX FAQs until GET /api/faqs returns a non-empty array.
 * OWNER: Public-frontend dev.
 */
import { ArrowRight, MessageCircle, Minus, Plus, Sparkles } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import type { CmsFieldsValue } from '@shared/types';
import { clientMedia } from '@/components/blog/clientMedia';
import { FALLBACK_FAQS, type FaqItem } from '@/components/faqs/fallbackFaqs';
import { faqIcon } from '@/components/faqs/topicIcon';
import { useContact, useHoldStyle, useSection, useSlotImage } from '@/hooks/useSiteContent';
import { api } from '@/lib/api';
import { mediaUrl } from '@/lib/asset';

export default function Faqs() {
  const id = useId();
  const { whatsappHref } = useContact();
  const v = useSection<CmsFieldsValue>('faq', 'intro') ?? {};
  const b = useSection<CmsFieldsValue>('site', 'buttons') ?? {};
  const hold = useHoldStyle();
  const banner = useSlotImage('faq', 'banner', clientMedia.faqBanner.src);
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [faqs, setFaqs] = useState<FaqItem[]>(FALLBACK_FAQS);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const data = await api.getFaqs({ signal: controller.signal });
        if (Array.isArray(data) && data.length > 0) setFaqs(data);
      } catch (e) {
        if (!controller.signal.aborted) console.error('Error fetching FAQs:', e);
      }
    })();
    return () => controller.abort();
  }, []);

  const toggle = (i: number) => setOpenIndex(openIndex === i ? null : i);

  return (
    <div className="w-full bg-white">
      <section className="relative pt-24 md:pt-32 pb-16 text-center overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-[#B8A47E]/10 to-transparent rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#7A8B6E]/10 to-transparent rounded-full blur-3xl"></div>
        </div>
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 relative z-10">
          <div className="relative inline-block mb-10">
            <h1
              className="font-family-edensor pt-15 text-[#3E4939] text-[72px] md:text-[120px] lg:text-[160px] leading-[0.8] uppercase tracking-wide wrap-anywhere relative z-10"
              style={hold}
            >
              {v.headline}
            </h1>
            <div className="absolute -top-4 -right-8 text-[#B8A47E] animate-pulse pt-10">
              <Sparkles size={32} strokeWidth={1} />
            </div>
          </div>
          <div className="relative w-full h-[300px] md:h-[400px] rounded-[32px] overflow-hidden shadow-2xl group">
            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-700 z-10"></div>
            <img
              src={banner ? mediaUrl(banner) : undefined}
              alt={clientMedia.faqBanner.alt}
              width={clientMedia.faqBanner.width}
              height={clientMedia.faqBanner.height}
              className="w-full h-full object-cover object-[75%_25%] scale-105 group-hover:scale-100 transition-transform duration-[1.5s]"
            />
            {v.bannerHeading && (
              <div className="absolute inset-0 flex items-end justify-center px-6 pb-8 md:pb-10 bg-gradient-to-t from-black/40 via-transparent to-transparent z-20">
                <h2 className="text-white font-family-edensor text-[24px] md:text-[48px] leading-[1.2] uppercase tracking-widest drop-shadow-lg" style={hold}>
                  {v.bannerHeading}
                </h2>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 max-w-4xl mx-auto px-6">
        <div className="space-y-6">
          {faqs.map((faq, i) => {
            const Icon = faqIcon(faq.question);
            const open = openIndex === i;
            const qid = `${id}-question-${i}`;
            const aid = `${id}-answer-${i}`;
            return (
              <div
                key={i}
                className={`group border transition-all duration-500 rounded-[24px] overflow-hidden ${open ? 'border-[#C9BFA6] bg-white' : 'border-[#E8E4DC] bg-white hover:border-[#B8A47E]'}`}
              >
                <button
                  type="button"
                  id={qid}
                  aria-expanded={open}
                  aria-controls={aid}
                  onClick={() => toggle(i)}
                  className="w-full flex justify-between items-center gap-3 text-left p-4 md:p-6 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#3E4939]"
                >
                  <div className="flex min-w-0 items-center gap-3 md:gap-5">
                    <div className="w-11 h-11 md:w-14 md:h-14 shrink-0 rounded-full bg-[#EDE7D3] text-[#69735C] flex items-center justify-center" aria-hidden="true">
                      <Icon className="w-6 h-6 md:w-7 md:h-7" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <span className={`font-family-edensor text-[20px] md:text-[24px] transition-colors duration-300 ${open ? 'text-[#3E4939]' : 'text-gray-700'}`}>
                      {faq.question}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className={`w-11 h-11 md:w-12 md:h-12 shrink-0 rounded-full flex items-center justify-center border transition-colors duration-300 ${open ? 'bg-[#3E4939] border-[#3E4939] text-white' : 'bg-white border-[#C9BFA6] text-[#3E4939]'}`}
                  >
                    {open ? <Minus size={22} aria-hidden="true" /> : <Plus size={22} aria-hidden="true" />}
                  </div>
                </button>
                <div
                  id={aid}
                  role="region"
                  aria-labelledby={qid}
                  aria-hidden={!open}
                  inert={!open}
                  className={`transition-all duration-500 ease-in-out overflow-hidden ${open ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'}`}
                >
                  <div className="px-4 md:pl-[100px] md:pr-6 pb-6 pt-0 text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em]">
                    {typeof faq.answer === 'string' ? (
                      <div className="space-y-4">{faq.answer.split('\n').map((line, j) => (line.trim() ? <p key={j}>{line}</p> : null))}</div>
                    ) : (
                      faq.answer
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <section aria-labelledby="faq-support" className="mt-8 bg-[#3E4939] rounded-[24px] p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="min-w-0">
            <h2 id="faq-support" className="font-family-edensor text-white text-[28px] mb-2" style={hold}>
              {v.stillHeading}
            </h2>
            <p className="text-white/90 font-lato text-[16px] leading-relaxed" style={hold}>
              {v.stillText}
            </p>
          </div>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-3 bg-[#CBBB8E] hover:bg-[#D4C49A] text-[#3E4939] font-lato font-bold text-[13px] uppercase tracking-widest px-6 py-4 rounded-[16px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            style={hold}
          >
            <MessageCircle size={20} aria-hidden="true" /> {b.message} <ArrowRight size={18} aria-hidden="true" />
          </a>
        </section>
      </section>
    </div>
  );
}
