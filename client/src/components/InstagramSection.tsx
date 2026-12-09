/**
 * Shared Instagram section (Home + Contact Us) — docs/_spec/02-home-shared.md §10 / live chunk.
 * Feed from /api/instagram/feed (max 6 valid items); curated reels fallback when the fetch fails
 * or returns nothing.
 * OWNER: Public-frontend dev.
 */
import { useEffect, useState } from 'react';
import type { CmsFieldsValue } from '@shared/types';
import { ArrowUpRight, InstagramGlyph, Lotus } from '@/components/icons';
import { useContact, useHoldStyle, useSection } from '@/hooks/useSiteContent';
import { api } from '@/lib/api';
import { asset, mediaUrl } from '@/lib/asset';

interface FeedItem {
  _id: string;
  url: string;
  image: string;
  alt?: string;
  curated?: boolean;
}

const CURATED: FeedItem[] = [
  { _id: 'C3XpbPASXxw', url: 'https://www.instagram.com/reel/C3XpbPASXxw/', image: '/images/reel1.jpg' },
  { _id: 'C2YiKCQyeup', url: 'https://www.instagram.com/reel/C2YiKCQyeup/', image: '/images/reel22.webp' },
  { _id: 'C3TsUlZS8zD', url: 'https://www.instagram.com/reel/C3TsUlZS8zD/', image: '/images/reel3.jpg' },
  { _id: 'C3Oi2DASbY_', url: 'https://www.instagram.com/reel/C3Oi2DASbY_/', image: '/images/reel4.jpg' },
  { _id: 'C1vgwB3ygDR', url: 'https://www.instagram.com/reel/C1vgwB3ygDR/', image: '/images/reel5.jpg' },
  { _id: 'C0xq7fZSumv', url: 'https://www.instagram.com/reel/C0xq7fZSumv/', image: '/images/reel6.jpg' },
].map((p) => ({ ...p, curated: true }));

function isFeedItem(v: unknown): v is FeedItem {
  if (!v || typeof v !== 'object') return false;
  const t = v as FeedItem;
  return (
    typeof t._id === 'string' &&
    typeof t.url === 'string' &&
    t.url.length > 0 &&
    typeof t.image === 'string' &&
    t.image.length > 0 &&
    (t.alt === undefined || typeof t.alt === 'string')
  );
}

export default function InstagramSection() {
  const { socials, instagramHandle } = useContact();
  const [posts, setPosts] = useState<FeedItem[]>([]);
  const v = useSection<CmsFieldsValue>('site', 'instagram') ?? {};
  const hold = useHoldStyle();

  useEffect(() => {
    let alive = true;
    (async () => {
      let next = CURATED;
      try {
        const data = (await api.getInstagramFeed()) as unknown;
        if (Array.isArray(data)) {
          const valid = data.filter(isFeedItem).slice(0, 6);
          if (valid.length > 0) next = valid;
        }
      } catch {
        /* fallback */
      }
      if (alive) setPosts(next);
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section className="w-full py-16 md:py-24 bg-[#F5F3EE] overflow-hidden relative">
      <div className="absolute top-20 left-[5%] w-20 h-20 rounded-full bg-[#3E4939]/5"></div>
      <div className="absolute bottom-16 right-[8%] w-14 h-14 rounded-full bg-[#AEA17E]/10"></div>
      <div className="absolute bottom-0 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-2.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute top-30 left-0 w-[120px] md:w-[300px] opacity-20 pointer-events-none z-0">
        <img src={asset('/images/flower-bg-1.webp')} alt="" className="w-full h-auto" />
      </div>
      <Lotus className="absolute bottom-10 left-[3%] w-24 h-24 opacity-[0.06]" />
      <div className="max-w-[95%] md:max-w-[92%] mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-1 flex flex-col items-center lg:items-end pr-0 lg:pr-8">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#3E4939] to-[#7A8B6E] flex items-center justify-center mb-6 shadow-lg">
              <InstagramGlyph size={28} />
            </div>
            <h2
              className="font-family-edensor text-[#3E4939] font-bold text-[48px] md:text-[72px] lg:text-[60px] xl:text-[72px] 2xl:text-[90px] leading-[0.95] tracking-wide uppercase text-center lg:text-right"
              style={hold}
            >
              <span className="block">{v.line1}</span>
              <span className="block">{v.line2}</span>
            </h2>
            {v.subheading && (
              <p
                className="font-lato text-[#7A8B6E] text-[14px] md:text-[16px] leading-[1.5em] mb-8 uppercase tracking-[0.15em] font-semibold"
                style={hold}
              >
                {v.subheading}
              </p>
            )}
            <a
              href={socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 bg-white px-5 py-3 rounded-full border border-[#E8E4DC] hover:border-[#3E4939] hover:shadow-md transition-all duration-300 group"
            >
              <span className="font-lato text-[#3E4939] text-[13px] font-semibold">{instagramHandle}</span>
              <ArrowUpRight size={14} className="text-[#3E4939] group-hover:translate-x-1 transition-transform duration-300" />
            </a>
          </div>
          <div className="lg:col-span-3">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-5">
              {posts.map((post, i) => {
                const curatedAlt = `Yoga practice shared by ${instagramHandle}, post ${i + 1}`;
                const alt = post.alt?.trim() || (post.curated ? curatedAlt : '');
                return (
                  <a
                    key={post._id}
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View ${alt || `yoga post ${i + 1} from ${instagramHandle}`} on Instagram`}
                    className="relative w-full aspect-square overflow-hidden group cursor-pointer rounded-[16px] md:rounded-[20px] shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                  >
                    <img
                      src={mediaUrl(post.image)}
                      alt={alt || curatedAlt}
                      loading="lazy"
                      onError={(e) => {
                        // Instagram CDN links expire: fall back to the bundled reel image for this slot.
                        const img = e.currentTarget;
                        const fallback = asset(CURATED[i % CURATED.length].image);
                        if (img.dataset.fallback !== '1') {
                          img.dataset.fallback = '1';
                          img.src = fallback;
                        }
                      }}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#3E4939]/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center mb-2 border border-white/30">
                        <InstagramGlyph size={24} />
                      </div>
                      <span className="text-white text-[12px] font-lato tracking-wider uppercase" style={hold}>
                        {v.viewPost}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-md">
                      <ArrowUpRight size={14} className="text-[#3E4939]" />
                    </div>
                  </a>
                );
              })}
            </div>
            <div className="mt-8 text-center">
              <a
                href={socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 bg-[#3E4939] text-white font-bold text-[12px] md:text-[13px] uppercase tracking-[0.12em] py-4 px-8 rounded-[15px_0_15px_0] hover:bg-[#2c3329] hover:shadow-lg transition-all duration-300"
                style={hold}
              >
                <InstagramGlyph size={18} stroke="currentColor" />
                {v.follow}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
