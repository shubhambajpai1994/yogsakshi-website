/**
 * Terms `/terms` — docs/_spec/10-terms.md §14 (verbatim live DOM / Terms chunk).
 * Intro → 4 white section cards → dark closing card. No ContactSection / Instagram on this page.
 * OWNER: Public-frontend dev.
 */
import { Sparkles } from 'lucide-react';
import type { CmsFieldsValue, CmsTermsSectionsValue } from '@shared/types';
import RenderMarks from '@/components/RenderMarks';
import { useContact, useHoldStyle, useSection, useSiteContent } from '@/hooks/useSiteContent';
import { asset } from '@/lib/asset';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "2026-11-26" → "26 November 2026" (day not zero-padded); null when not a valid date. */
function formatUpdatedAt(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${day} ${MONTHS[month - 1]} ${m[1]}`;
}

function useTermsUpdatedAt(): string | null {
  const { content } = useSiteContent();
  const terms = content?.pages?.terms as { termsUpdatedAt?: unknown } | undefined;
  return formatUpdatedAt(terms?.termsUpdatedAt);
}

export default function Terms() {
  const contact = useContact();
  const hold = useHoldStyle();
  const intro = useSection<CmsFieldsValue>('terms', 'intro') ?? {};
  const sections = useSection<CmsTermsSectionsValue>('terms', 'sections')?.items ?? [];
  const closing = useSection<CmsFieldsValue>('terms', 'closing') ?? {};
  const updatedAt = useTermsUpdatedAt();

  return (
    <div className="w-full bg-[#FAFAF9] min-h-screen relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[200px] md:w-[500px] opacity-15 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-2.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute bottom-0 left-0 w-[200px] md:w-[400px] opacity-15 pointer-events-none z-0 rotate-180">
        <img src={asset('/images/flower-bg-1.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="max-w-3xl mx-auto px-4 md:px-8 pt-32 pb-20 relative z-10">
        <div className="text-center mb-16">
          <div className="flex justify-center mb-4">
            <Sparkles className="text-[#B8A47E]" size={28} strokeWidth={1.5} />
          </div>
          <h1
            className="font-family-edensor text-[#3E4939] text-[48px] md:text-[72px] leading-[1] uppercase tracking-wide mb-6"
            style={hold}
          >
            {intro.line1} <span className="text-[#B8A47E] italic">{intro.line2}</span>
          </h1>
          {updatedAt && <p className="font-lato text-[#7A8B6E] text-[14px] -mt-2 mb-6">Last updated {updatedAt}</p>}
          <div className="w-20 h-[2px] bg-[#B8A47E] mx-auto mb-6"></div>
          <p className="font-lato text-[#5A6655] text-[16px] md:text-[17px] leading-relaxed max-w-xl mx-auto" style={hold}>
            <RenderMarks text={intro.paragraph ?? ''} strongClassName="text-[#3E4939]" />
          </p>
          {intro.note && (
            <p className="font-lato text-[#7A8B6E] text-[14px] mt-4 italic" style={hold}>
              {intro.note}
            </p>
          )}
        </div>

        <div className="space-y-10">
          {sections.map((item, i) => {
            const points = item.points ?? [];
            return (
              <div key={i} className="bg-white rounded-[24px] p-8 md:p-10 border border-[#E8E4DC] shadow-sm">
                <h2
                  className="font-family-edensor text-[#3E4939] text-[28px] md:text-[32px] mb-2 flex items-center gap-3"
                  style={hold}
                >
                  {item.icon && (
                    <>
                      <span className="text-2xl">{item.icon}</span>{' '}
                    </>
                  )}
                  {item.heading}
                </h2>
                <p className={`font-lato text-[#5A6655] text-[15px] leading-relaxed${points.length > 0 ? ' mb-5' : ''}`} style={hold}>
                  {item.paragraph}
                </p>
                {points.length > 0 && (
                  <ul className="space-y-3" style={hold}>
                    {points.map((point, j) => (
                      <li key={j} className="flex items-start gap-3">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#B8A47E] mt-2.5 shrink-0"></span>
                        <span className="font-lato text-[#5A6655] text-[15px] leading-relaxed">{point}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}

          <div className="bg-[#3E4939] rounded-[24px] p-8 md:p-10 text-white">
            <h3 className="font-family-edensor text-[24px] md:text-[28px] mb-4 flex items-center gap-3" style={hold}>
              {closing.icon && (
                <>
                  <span className="text-2xl">{closing.icon}</span>{' '}
                </>
              )}
              {closing.heading}
            </h3>
            <p className="font-lato text-white/80 text-[15px] leading-relaxed mb-6" style={hold}>
              {closing.paragraph}
            </p>
            <div className="border-t border-white/20 pt-6">
              <p className="font-lato text-white/70 text-[14px] leading-relaxed">
                For any doubts before joining, feel free to DM{' '}
                <a
                  href={contact.socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#B8A47E] font-semibold hover:underline"
                >
                  {contact.instagramHandle}
                </a>{' '}
                or email{' '}
                <a href={contact.mailtoHref} className="text-[#B8A47E] font-semibold hover:underline">
                  {contact.email}
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
