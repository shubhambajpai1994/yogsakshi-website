/**
 * Blog list `/blog` — docs/_spec/05-blog.md §14.1 (verbatim live DOM / Blog chunk).
 * 3 posts per page + numbered pager (only when > 1 page), bottom quote band.
 * OWNER: Public-frontend dev.
 */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import type { BlogPost, CmsFieldsValue, CmsStoryValue } from '@shared/types';
import { blogImage, blogImageAlt, clientMedia } from '@/components/blog/clientMedia';
import { shareLinks } from '@/components/blog/shareLinks';
import { useApi } from '@/hooks/useApi';
import { useHoldStyle, useSection } from '@/hooks/useSiteContent';
import { api } from '@/lib/api';
import { asset } from '@/lib/asset';

const POSTS_PER_PAGE = 3;

const PAGER_ARROW =
  'w-10 h-10 rounded-full border border-[#E5E5E5] flex items-center justify-center text-[#3E4939] hover:bg-[#3E4939] hover:text-white hover:border-[#3E4939] transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[#3E4939] disabled:hover:border-[#E5E5E5]';

const monthOf = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
const dayOf = (d: string) => new Date(d).getDate();

export default function Blog() {
  const { data, loading } = useApi((signal) => api.getBlogPosts({ signal }), []);
  const posts: BlogPost[] = Array.isArray(data) ? data : [];
  const [page, setPage] = useState(1);
  const v = useSection<CmsFieldsValue>('blog', 'intro') ?? {};
  const story = useSection<CmsStoryValue>('home', 'instructorStory');
  const quote = story?.quote;
  const hold = useHoldStyle();

  const totalPages = Math.ceil(posts.length / POSTS_PER_PAGE);
  const start = (page - 1) * POSTS_PER_PAGE;
  const current = posts.slice(start, start + POSTS_PER_PAGE);

  const goTo = (n: number) => {
    setPage(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="w-full bg-white pt-20 md:pt-28 pb-16 md:pb-24">
      <div className="max-w-[1000px] mx-auto px-4 md:px-8">
        <h1 className="sr-only">Yog Sakshi Blog</h1>
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-[#3E4939] border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
        {!loading && posts.length === 0 && (
          <div className="text-center py-20 text-[#666666]">
            <p className="text-lg" style={hold}>
              {v.emptyState}
            </p>
          </div>
        )}
        {current.map((post) => (
          <article key={post._id} className="mb-20 md:mb-28">
            <div className="relative w-full h-[300px] md:h-[500px] lg:h-[600px] mb-8 md:mb-12">
              <img
                src={asset(blogImage(post.image))}
                alt={blogImageAlt(post.image, post.title)}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-0 left-0 bg-white px-4 py-3 text-center">
                <span className="block text-[10px] font-bold text-[#666666] uppercase tracking-widest">{monthOf(post.createdAt)}</span>
                <span className="block text-xl font-bold text-[#3E4939]">{dayOf(post.createdAt)}</span>
              </div>
            </div>
            <div className="text-[#666666] text-xs mb-4">
              By <span className="text-[#3E4939]">{post.author}</span>
              {post.category ? ` / ${post.category}` : ''}
            </div>
            <h2 className="font-edensor text-[#3E4939] text-3xl md:text-4xl lg:text-5xl mb-6 leading-tight uppercase">{post.title}</h2>
            <p className="text-[#666666] text-sm leading-relaxed mb-8">{post.excerpt || post.content?.substring(0, 300) + '...'}</p>
            <div className="flex items-center justify-between border-t border-[#E5E5E5] pt-6">
              <Link
                to={`/blog/${post._id}`}
                className="flex items-center text-[#3E4939] text-xs font-bold tracking-widest uppercase group"
                style={hold}
              >
                {v.readMore}
                <span className="ml-2 transition-transform duration-300 group-hover:translate-x-1">
                  <svg width="20" height="10" viewBox="0 0 20 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M19.4712 5.4712C19.7316 5.21085 19.7316 4.78874 19.4712 4.52839L15.2286 0.285751C14.9682 0.0254014 14.5461 0.0254014 14.2858 0.285751C14.0254 0.546101 14.0254 0.968211 14.2858 1.22856L18.057 5L14.2858 8.77144C14.0254 9.03179 14.0254 9.4539 14.2858 9.71425C14.5461 9.9746 14.9682 9.9746 15.2286 9.71425L19.4712 5.4712ZM0 5.66667H19V4.33333H0V5.66667Z"
                      fill="#3E4939"
                    />
                  </svg>
                </span>
              </Link>
              <div className="flex gap-2">
                {shareLinks(`/blog/${post._id}`, post.title).map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.name}
                    className="w-8 h-8 rounded-full bg-[#F4F4F0] flex items-center justify-center text-[#3E4939] text-[10px] font-bold hover:bg-[#E5E5E5] transition-colors"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          </article>
        ))}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mb-20 md:mb-28">
            <button onClick={() => goTo(page - 1)} disabled={page === 1} className={PAGER_ARROW}>
              <ChevronLeft size={18} strokeWidth={1.5} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => goTo(n)}
                className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold tracking-wider transition-all duration-300
                  ${page === n ? 'bg-[#3E4939] text-white border border-[#3E4939] shadow-[0_4px_12px_rgba(62,73,57,0.25)]' : 'border border-[#E5E5E5] text-[#3E4939] hover:bg-[#3E4939] hover:text-white hover:border-[#3E4939]'}`}
              >
                {n}
              </button>
            ))}
            <button onClick={() => goTo(page + 1)} disabled={page === totalPages} className={PAGER_ARROW}>
              <ChevronRight size={18} strokeWidth={1.5} />
            </button>
          </div>
        )}
        {quote && (
          <div className="relative w-full h-[300px] md:h-[400px] overflow-hidden flex items-center justify-center text-center px-4">
            <img
              src={asset(clientMedia.meditation.src)}
              alt=""
              width={clientMedia.meditation.width}
              height={clientMedia.meditation.height}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-20"
            />
            <div className="relative z-10 max-w-[700px]">
              <div className="text-[#3E4939] text-4xl mb-6">"</div>
              <h3 className="font-bold text-[#3E4939] text-lg md:text-xl uppercase tracking-wider leading-relaxed mb-6" style={hold}>
                {quote}
              </h3>
              {v.quoteAttribution && (
                <p className="text-[#666666] text-sm italic" style={hold}>
                  {v.quoteAttribution}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
