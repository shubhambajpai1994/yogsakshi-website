/**
 * Shared Testimonials section (Home + Classes) — docs/_spec/02-home-shared.md §8 / live chunk.
 * 3 per page, Prev/Next pager, no autoplay, no animation. Testimonial images are not rendered.
 * OWNER: Public-frontend dev.
 */
import { useEffect, useState } from 'react';
import type { Testimonial } from '@shared/types';
import { useHoldStyle, useText } from '@/hooks/useSiteContent';
import { api } from '@/lib/api';
import { asset } from '@/lib/asset';

const PAGE_SIZE = 3;
const PAGER_BTN =
  'px-4 md:px-6 py-2 border rounded-md font-lato font-bold text-[12px] md:text-[13px] uppercase tracking-[0.1em] disabled:opacity-20 hover:bg-gray-100 transition bg-white';

/** Live `d()`: each word capitalised, rest lower-cased. */
export const titleCase = (s = '') => s.trim().replace(/\S+/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

type Item = Pick<Testimonial, 'text' | 'author'> & { _id?: string; city?: string };

function validItems(list: unknown): Item[] {
  if (!Array.isArray(list)) return [];
  return list.filter(
    (t): t is Item =>
      typeof t === 'object' &&
      !!t &&
      typeof t.text === 'string' &&
      t.text.trim().length > 0 &&
      typeof t.author === 'string' &&
      t.author.trim().length > 0 &&
      (t.city === undefined || typeof t.city === 'string'),
  );
}

export default function Testimonials() {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const heading = useText('site', 'testimonials.heading');
  const instagramLink = useText('site', 'testimonials.instagramLink');
  const hold = useHoldStyle();

  useEffect(() => {
    let alive = true;
    api
      .getTestimonials()
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('Invalid testimonials response');
        if (alive) setItems(validItems(data));
      })
      .catch(() => {
        if (alive) setError('Testimonials are currently unavailable. Please try again later.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, totalPages - 1);
  const visible = items.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  return (
    <section className="w-full relative py-16 md:py-20 overflow-hidden">
      <div className="absolute top-0 left-0 w-[150px] md:w-[300px] pointer-events-none select-none z-99 opacity-20">
        <img src={asset('/images/b-2.webp')} alt="" className="w-full h-auto object-contain" />
      </div>
      <div className="absolute bottom-[-50px] right-0 w-[120px] md:w-[300px] pointer-events-none select-none z-99 opacity-20">
        <img src={asset('/images/b-3.webp')} alt="" className="w-full h-auto object-contain" />
      </div>
      <div className="max-w-[95%] md:max-w-[77%] mx-auto px-6 relative z-10">
        <h2
          className="font-family-edensor text-[#3E4939] font-bold text-[36px] md:text-[48px] lg:text-[56px] uppercase text-center mb-8"
          style={hold}
        >
          {heading}
        </h2>
        {loading && (
          <p role="status" className="text-center text-[#3E4939]">
            Loading testimonials…
          </p>
        )}
        {error && (
          <p role="alert" className="text-center text-[#3E4939]">
            {error}
          </p>
        )}
        {!loading && !error && items.length === 0 && <p className="text-center text-[#3E4939]">New student feedback will appear here.</p>}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {visible.map((t, i) => (
            <figure
              key={t._id ?? `${current}-${i}`}
              className="min-w-0 bg-[#F5F3EE] rounded-2xl shadow-md px-6 sm:px-8 lg:px-6 xl:px-8 py-10 hover:shadow-lg transition-shadow duration-300 flex flex-col"
            >
              <span aria-hidden="true" className="font-family-edensor text-[#B8A47E] text-[64px] leading-[0.6] mb-4">
                “
              </span>
              <blockquote className="flex-1 whitespace-pre-line text-[17px] md:text-[18px] text-[#3E4939] leading-relaxed mb-8">
                {t.text.replace(/\bsakshi\b/gi, 'Sakshi')}
              </blockquote>
              <figcaption className="border-t border-[#E8E4DC] pt-5">
                <p className="font-lato font-bold text-[13px] uppercase tracking-[0.12em] text-[#3E4939]">{titleCase(t.author)}</p>
                {t.city?.trim() && <p className="font-lato text-[13px] text-[#7A8B6E] mt-1">{titleCase(t.city)}</p>}
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="flex flex-col items-center gap-4 mt-12">
          <div className="flex items-center justify-center gap-4 md:gap-8">
            <button onClick={() => setPage(Math.max(current - 1, 0))} disabled={current === 0} className={PAGER_BTN}>
              ← Previous
            </button>
            <span className="font-lato font-bold text-[12px] md:text-[13px] uppercase tracking-[0.1em] text-[#5A6655]">
              {current + 1} / {totalPages}
            </span>
            <button onClick={() => setPage(Math.min(current + 1, totalPages - 1))} disabled={current === totalPages - 1} className={PAGER_BTN}>
              Next →
            </button>
          </div>
          <a
            href="https://www.instagram.com/stories/highlights/18088147622626547/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-lato text-[15px] text-[#3E4939] underline underline-offset-4 text-center focus-visible:outline-2 focus-visible:outline-offset-4"
            style={hold}
          >
            {instagramLink}
          </a>
        </div>
      </div>
    </section>
  );
}
