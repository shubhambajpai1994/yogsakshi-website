/**
 * Shared "Let's Start Your Yoga Journey" contact section (Home + About) —
 * docs/_spec/02-home-shared.md §9 / live chunk. Includes the live component-local <style>
 * that overrides .animate-float-slow to a 6 s x/y drift.
 * OWNER: Public-frontend dev.
 */
import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router';
import type { CmsFieldsValue } from '@shared/types';
import { Blob } from '@/components/icons';
import { useContact, useHoldStyle, useSection, useSlotImage, useText } from '@/hooks/useSiteContent';
import { asset } from '@/lib/asset';

const TILE =
  'group flex items-center gap-4 p-4 bg-white rounded-2xl border border-[#E8E4DC] hover:border-[#B8A47E] transition-all duration-300 hover:shadow-md';

const FLOAT_STYLE = `
            @keyframes float-slow {
              0%, 100% { transform: translate(0, 0); }
              50% { transform: translate(5px, -10px); }
            }
            .animate-float-slow {
              animation: float-slow 6s ease-in-out infinite;
            }
          `;

export default function ContactSection() {
  const contact = useContact();
  const v = useSection<CmsFieldsValue>('site', 'contactSection') ?? {};
  const book = useText('site', 'buttons.book');
  const hold = useHoldStyle();
  const photo = useSlotImage('site', 'contactSection', '/images/contatPage.webp');

  return (
    <section className="relative w-full py-14 md:py-20 overflow-hidden">
      <div className="absolute top-0 left-0 w-[120px] md:w-[250px] opacity-20 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-1.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute bottom-0 right-0 w-[120px] md:w-[250px] opacity-20 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-2.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute top-0 left-0 w-[400px] h-[400px] opacity-[0.03] pointer-events-none">
        <Blob className="w-full h-full" />
      </div>
      <div className="max-w-[95%] md:max-w-[85%] lg:max-w-[80%] mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <div>
            <div className="mb-10">
              {v.eyebrow && (
                <div className="inline-flex items-center gap-2 mb-4" style={hold}>
                  <span className="w-8 h-[1px] bg-[#B8A47E]"></span>
                  <span className="text-[#B8A47E] font-lato text-[12px] uppercase tracking-[0.2em] font-bold">{v.eyebrow}</span>
                </div>
              )}
              <h2 className="font-family-edensor text-[#3E4939] text-[40px] md:text-[56px] leading-[1.1] mb-6" style={hold}>
                {v.line1}
                <br /> <span className="text-[#B8A47E]">{v.line2Accent}</span>
              </h2>
              {v.intro && (
                <p className="text-[16px] md:text-[17px] text-[#5A6655] leading-relaxed max-w-[500px]" style={hold}>
                  {v.intro}
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2 gap-4 mb-10">
              <a href={contact.mailtoHref} className={TILE}>
                <div className="w-10 h-10 rounded-full bg-[#3E4939]/5 flex items-center justify-center group-hover:bg-[#3E4939] transition-colors duration-300">
                  <Mail size={18} className="text-[#3E4939] group-hover:text-white transition-colors" />
                </div>
                <div>
                  <p className="text-[11px] uppercase text-[#B8A47E] font-bold tracking-wider mb-0.5" style={hold}>
                    {v.emailLabel}
                  </p>
                  <p className="text-[#3E4939] font-medium text-[14px]">{contact.email}</p>
                </div>
              </a>
              <a href={contact.telHref} className={TILE}>
                <div className="w-10 h-10 rounded-full bg-[#3E4939]/5 flex items-center justify-center group-hover:bg-[#3E4939] transition-colors duration-300">
                  <Phone size={18} className="text-[#3E4939] group-hover:text-white transition-colors" />
                </div>
                <div>
                  <p className="text-[11px] uppercase text-[#B8A47E] font-bold tracking-wider mb-0.5" style={hold}>
                    {v.callLabel}
                  </p>
                  <p className="text-[#3E4939] font-medium text-[14px]">{contact.phoneDisplay}</p>
                </div>
              </a>
            </div>
            <div className="bg-white rounded-[32px] p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-[#E8E4DC]">
              <div className="space-y-6">
                <Link
                  to="/checkout"
                  className="w-full block text-center cursor-pointer bg-[#3E4939] text-white font-bold text-[13px] uppercase tracking-[0.1em] py-4 rounded-xl hover:bg-[#2c3329] transition-all duration-300 gap-2 group"
                >
                  <span style={hold}>{book}</span>
                </Link>
              </div>
            </div>
          </div>
          <div className="relative h-full min-h-[500px] hidden lg:block">
            <div className="relative group h-full">
              <div className="absolute -top-4 -right-4 -bottom-4 -left-4 border border-[#B8A47E]/20 rounded-[40px] transform rotate-1 group-hover:rotate-0 transition-transform duration-700"></div>
              <div className="relative z-10 rounded-[32px] overflow-hidden shadow-2xl h-full">
                <div className="absolute inset-0 bg-gradient-to-t from-[#3E4939]/20 to-transparent mix-blend-multiply opacity-60 group-hover:opacity-20 transition-opacity duration-500 z-10"></div>
                <img
                  src={photo ? asset(photo) : undefined}
                  alt="Contact Us"
                  className="absolute inset-0 w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-[2s]"
                />
              </div>
              <div className="absolute -bottom-6 -left-6 bg-white p-5 rounded-[24px] shadow-xl border border-[#E8E4DC] flex items-center gap-4 z-20 animate-float-slow">
                <div className="w-10 h-10 rounded-full bg-[#3E4939]/10 flex items-center justify-center text-[#3E4939]">
                  <MapPin size={20} />
                </div>
                <div style={hold}>
                  <p className="font-bold text-[#3E4939] text-[14px]">{v.badgeTitle}</p>
                  <p className="text-[#7A8B6E] text-[11px] uppercase tracking-wider">{v.badgeText}</p>
                </div>
              </div>
            </div>
          </div>
          <style>{FLOAT_STYLE}</style>
        </div>
      </div>
    </section>
  );
}
