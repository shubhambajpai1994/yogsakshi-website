/**
 * Site footer (docs/_spec/01-global.md §5, live index chunk). Plain <a> links as on live.
 * OWNER: Public-frontend dev.
 */
import type { CmsFieldsValue } from '@shared/types';
import { SocialCircles, socialList } from '@/components/SocialLinks';
import { useContact, useHoldStyle, useSection, useSlotImage } from '@/hooks/useSiteContent';
import { asset } from '@/lib/asset';

const LINK = 'font-lato text-white text-[14px] md:text-[15px] leading-[1.667] hover:opacity-80 transition-opacity';
const H3 = 'font-lato text-white font-bold text-[15px] tracking-[0.05em] uppercase leading-[1.4] mb-4';

export default function Footer() {
  const contact = useContact();
  const f = useSection<CmsFieldsValue>('site', 'footer') ?? {};
  const hold = useHoldStyle();
  const footerBackground = useSlotImage('site', 'footerBackground', '/images/footer-background.webp');
  const menuLogo = useSlotImage('site', 'menuLogo', '/images/sidebar_logo.png');

  const bg = {
    backgroundImage: footerBackground ? `url(${JSON.stringify(asset(footerBackground))})` : undefined,
    backgroundSize: 'cover',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    backgroundColor: '#3E4939',
  };

  return (
    <footer className="w-full">
      <div className="relative py-12 md:py-24 px-0" style={bg}>
        <div className="border-t border-[#A7ABA5] pt-12 md:pt-24">
          <div className="max-w-[90%] mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-16 lg:gap-32">
              <div className="col-span-1 sm:col-span-2 lg:col-span-1">
                <h3
                  className="font-lato text-white font-bold text-[17px] md:text-[19px] tracking-[0.05em] uppercase leading-[1.368] mb-6 md:mb-12"
                  style={hold}
                >
                  {f.askHeading}
                </h3>
                <a
                  href="/contact-us#enquiry"
                  className="relative flex items-center justify-between gap-4 w-full max-w-[600px] min-h-[41px] border-b border-[#A7ABA5] font-lato text-white text-[14px] md:text-[15px] leading-[1.4] px-1 py-2 hover:border-white transition-colors"
                  style={hold}
                >
                  <span className="opacity-80">{f.askLink}</span>
                  <img src={asset('/images/newsletter-arrow.svg')} alt="" className="shrink-0 w-[40px] h-[15px] md:w-[52px] md:h-[19px]" />
                </a>
              </div>
              <div>
                <h3 className={H3} style={hold}>
                  {f.studioHeading}
                </h3>
                <ul className="space-y-3 md:space-y-4">
                  <li>
                    <a href="/classes" className={LINK} style={hold}>
                      {f.link1}
                    </a>
                  </li>
                  <li>
                    <a href="/classes" className={LINK} style={hold}>
                      {f.link2}
                    </a>
                  </li>
                  <li>
                    <a href="/classes" className={LINK} style={hold}>
                      {f.link3}
                    </a>
                  </li>
                  <li>
                    <a href="/about" className={LINK} style={hold}>
                      {f.link4}
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className={H3} style={hold}>
                  {f.connectHeading}
                </h3>
                <ul className="space-y-3 md:space-y-4">
                  {socialList(contact.socials).map((s) => (
                    <li key={s.name}>
                      <a href={s.href} target="_blank" rel="noopener noreferrer" className={LINK}>
                        {s.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className={H3} style={hold}>
                  {f.contactHeading}
                </h3>
                <ul className="space-y-4 md:space-y-8">
                  <li>
                    <a href={contact.telHref} className={LINK}>
                      {contact.phoneDisplay}
                    </a>
                  </li>
                  <li>
                    <a href={contact.mailtoHref} className={LINK}>
                      {contact.email}
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="relative py-8 md:py-16 px-0" style={bg}>
        <div className="max-w-[90%] mx-auto">
          <div className="flex flex-col md:flex-row items-center md:justify-between gap-6 md:gap-0">
            <div className="w-full md:w-[30%]">
              <img src={menuLogo ? asset(menuLogo) : undefined} alt="Yog Sakshi Studio" className="w-full h-auto object-contain" />
            </div>
            <div className="flex flex-col items-center md:items-end gap-4 md:gap-6">
              <div className="flex gap-4">
                <SocialCircles socials={contact.socials} variant="footer" />
              </div>
              <div className="w-[100px] md:w-[123px] h-[1px] bg-[#A7ABA5]"></div>
              <div className="font-lato text-white text-[13px] md:text-[15px] leading-[1.667] text-center md:text-right" style={hold}>
                <span>© {new Date().getFullYear()} </span>
                <a href="/" className="hover:opacity-80 transition-opacity">
                  Yog Sakshi
                </a>
                <span>, {f.rights}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
