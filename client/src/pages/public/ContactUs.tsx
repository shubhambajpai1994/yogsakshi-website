/**
 * Contact `/contact-us` — docs/_spec/06-contact.md §15 (verbatim live DOM / ContactUs chunk).
 * Order: title hero + banner → enquiry form #enquiry → "Not sure where to start?" cards → InstagramSection.
 * OWNER: Public-frontend dev.
 */
import { Sparkles } from 'lucide-react';
import type { CmsFieldsValue } from '@shared/types';
import { clientMedia } from '@/components/blog/clientMedia';
import ContactCards from '@/components/contact/ContactCards';
import EnquiryForm from '@/components/contact/EnquiryForm';
import InstagramSection from '@/components/InstagramSection';
import { useHoldStyle, useSection, useSlotImage } from '@/hooks/useSiteContent';
import { asset, mediaUrl } from '@/lib/asset';

function TitleHero() {
  const v = useSection<CmsFieldsValue>('contact', 'intro') ?? {};
  const hold = useHoldStyle();
  const banner = useSlotImage('contact', 'banner', clientMedia.contactBanner.src);

  return (
    <section className="relative pt-24 md:pt-32 pb-16 text-center overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-[#B8A47E]/10 to-transparent rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#7A8B6E]/10 to-transparent rounded-full blur-3xl"></div>
      </div>
      <div className="absolute top-20 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-1.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute bottom-10 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-2.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 relative z-10">
        <div className="relative inline-block mb-10">
          <h1
            className="font-family-edensor pt-15 text-[#3E4939] text-[56px] sm:text-[72px] md:text-[120px] lg:text-[160px] leading-[0.8] uppercase tracking-wide wrap-anywhere relative z-10"
            style={hold}
          >
            {v.headline}
          </h1>
          <div className="absolute -top-4 -right-8 text-[#B8A47E] animate-pulse pt-10">
            <Sparkles size={32} strokeWidth={1} />
          </div>
        </div>
        <div className="relative w-full h-[400px] md:h-[600px] lg:h-[700px] rounded-[32px] overflow-hidden shadow-2xl group">
          <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-700 z-10"></div>
          <img
            src={banner ? mediaUrl(banner) : undefined}
            alt={clientMedia.contactBanner.alt}
            width={clientMedia.contactBanner.width}
            height={clientMedia.contactBanner.height}
            className="w-full h-full object-cover scale-105 group-hover:scale-100 transition-transform duration-[1.5s]"
          />
          {v.bannerCaption && (
            <div className="absolute bottom-10 left-0 right-0 text-center z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-700 transform translate-y-4 group-hover:translate-y-0">
              <p className="text-white font-lato text-[14px] uppercase tracking-[0.2em] font-bold shadow-sm" style={hold}>
                {v.bannerCaption}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default function ContactUs() {
  return (
    <div className="w-full bg-white">
      <TitleHero />
      <EnquiryForm />
      <ContactCards />
      <InstagramSection />
    </div>
  );
}
