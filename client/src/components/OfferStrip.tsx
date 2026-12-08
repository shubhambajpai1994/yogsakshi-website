/**
 * Offer image strip (docs/_spec/01-global.md §7, 11-misc.md §M.8). Renders only while a pricing
 * offer is live AND its strip has an image; otherwise null (current live state).
 * OWNER: Public-frontend dev.
 */
import SmartLink from '@/components/SmartLink';
import { useOffer } from '@/hooks/useSiteContent';
import { cloudinaryWidth, isValidPromoLink, mediaUrl } from '@/lib/asset';

/** true when the live offer has a strip image (Home uses this to drop the hero's own pt-20). */
export function useHasOfferStrip(): boolean {
  const strip = useOffer()?.strip;
  return !!(strip && (strip.desktopImage || strip.mobileImage));
}

export default function OfferStrip({ className = '' }: { className?: string }) {
  const strip = useOffer()?.strip;
  if (!strip || !(strip.desktopImage || strip.mobileImage)) return null;

  const desktop = strip.desktopImage ? cloudinaryWidth(mediaUrl(strip.desktopImage), 2048) : '';
  const mobile = strip.mobileImage ? cloudinaryWidth(mediaUrl(strip.mobileImage), 1080) : '';
  const picture = (
    <picture>
      {desktop && mobile && <source media="(max-width: 639px)" srcSet={mobile} />}
      <img src={desktop || mobile} alt={strip.alt} decoding="async" className="block w-full h-auto" />
    </picture>
  );
  const link = (strip.linkUrl ?? '').trim();

  return (
    <div className={className} data-testid="offer-strip">
      {link !== '' && isValidPromoLink(link) ? (
        <SmartLink
          link={link}
          className="block w-full p-0 border-0 bg-transparent cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#3E4939]"
        >
          {picture}
        </SmartLink>
      ) : (
        picture
      )}
    </div>
  );
}
