/**
 * Contact page "Not sure where to start? Ask us" cards — docs/_spec/06-contact.md §15.3.
 * Page-specific (NOT the shared ContactSection). OWNER: Public-frontend dev 3.
 */
import { ArrowRight, Instagram, Mail, MessageCircle } from 'lucide-react';
import { Link } from 'react-router';
import type { CmsFieldsValue } from '@shared/types';
import { useContact, useHoldStyle, useSection } from '@/hooks/useSiteContent';
import { asset } from '@/lib/asset';

export default function ContactCards() {
  const contact = useContact();
  const v = useSection<CmsFieldsValue>('contact', 'cta') ?? {};
  const b = useSection<CmsFieldsValue>('site', 'buttons') ?? {};
  const hold = useHoldStyle();

  return (
    <section aria-labelledby="contact-enquiry" className="py-16 md:py-24 bg-[#F6F4EF] relative overflow-hidden">
      <div className="absolute top-0 -left-24 md:-left-36 w-32 md:w-48 opacity-15 pointer-events-none" aria-hidden="true">
        <img src={asset('/images/flower-bg-1.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute bottom-0 -right-24 md:-right-36 w-32 md:w-48 opacity-15 pointer-events-none" aria-hidden="true">
        <img src={asset('/images/flower-bg-2.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="max-w-7xl mx-auto px-6 relative">
        <div className="text-center mb-10 md:mb-12">
          {v.eyebrow && (
            <p className="text-[#5A6655] font-lato text-[12px] uppercase tracking-[0.2em] font-bold mb-5" style={hold}>
              {v.eyebrow}
            </p>
          )}
          <h2
            id="contact-enquiry"
            className="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] lg:text-[56px] leading-[1.1] mb-6 uppercase"
            style={hold}
          >
            {v.line1} <span className="text-[#887449]">{v.line2Accent}</span>
          </h2>
          <p className="font-lato text-[16px] md:text-[18px] text-[#5A6655] max-w-[880px] mx-auto leading-relaxed" style={hold}>
            {v.intro}
          </p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-7">
          <article aria-labelledby="contact-email" className="min-w-0 bg-white rounded-[24px] p-6 md:p-8 border border-[#E8E4DC] flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-[#F2EEE5] flex items-center justify-center mb-6 text-[#3E4939]">
              <Mail size={28} strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h3 id="contact-email" className="font-family-edensor text-[#3E4939] text-[28px] mb-3" style={hold}>
              {v.emailTitle}
            </h3>
            <p className="font-lato text-[16px] md:text-[17px] text-[#5A6655] leading-relaxed mb-5" style={hold}>
              {v.emailText}
            </p>
            <a
              href={contact.mailtoHref}
              className="font-lato text-[#3E4939] font-bold text-[16px] underline underline-offset-4 break-all py-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]"
            >
              {contact.email}
            </a>
          </article>
          <article aria-labelledby="contact-whatsapp" className="min-w-0 bg-[#3E4939] rounded-[24px] p-6 md:p-8 flex flex-col items-center text-center text-white">
            <div className="w-16 h-16 rounded-full bg-[#CBBB8E] flex items-center justify-center mb-6 text-[#3E4939]">
              <MessageCircle size={28} strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h3 id="contact-whatsapp" className="font-family-edensor text-white text-[28px] mb-3" style={hold}>
              {v.whatsappTitle}
            </h3>
            <p className="font-lato text-[16px] md:text-[17px] text-white leading-relaxed mb-5" style={hold}>
              {v.whatsappText}
            </p>
            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-lato font-bold text-[17px] text-white underline underline-offset-4 py-2 mb-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              {contact.phoneDisplay}
            </a>
            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-3 bg-[#CBBB8E] hover:bg-[#D4C49A] text-[#3E4939] font-lato font-bold text-[13px] uppercase tracking-widest py-3.5 px-6 rounded-[18px_0_18px_0] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              style={hold}
            >
              {b.message} <ArrowRight size={18} aria-hidden="true" />
            </a>
          </article>
          <article aria-labelledby="contact-instagram" className="min-w-0 bg-white rounded-[24px] p-6 md:p-8 border border-[#E8E4DC] flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-[#F2EEE5] flex items-center justify-center mb-6 text-[#3E4939]">
              <Instagram size={28} strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h3 id="contact-instagram" className="font-family-edensor text-[#3E4939] text-[28px] mb-3" style={hold}>
              {v.instagramTitle}
            </h3>
            <p className="font-lato text-[16px] md:text-[17px] text-[#5A6655] leading-relaxed mb-5" style={hold}>
              {v.instagramText}
            </p>
            <a
              href={contact.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="font-lato text-[#3E4939] font-bold text-[17px] underline underline-offset-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]"
            >
              {contact.instagramHandle}
            </a>
          </article>
        </div>
        {v.replyPromise && (
          <p className="font-lato text-center text-[14px] md:text-[16px] text-[#5A6655] leading-relaxed mb-6" style={hold}>
            {v.replyPromise}
          </p>
        )}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
          <Link
            to="/checkout"
            className="inline-flex items-center justify-center gap-3 bg-[#3E4939] hover:bg-[#52624C] text-white font-lato font-bold text-[13px] md:text-[14px] uppercase tracking-widest py-4 px-7 rounded-[18px_0_18px_0] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]"
            style={hold}
          >
            {b.book} <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link
            to="/classes#pricing-plans"
            className="inline-flex items-center min-h-11 font-lato text-[16px] text-[#3E4939] font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]"
            style={hold}
          >
            {b.pricing}
          </Link>
        </div>
      </div>
    </section>
  );
}
