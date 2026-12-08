/**
 * Blog detail `/blog/:id` — docs/_spec/05-blog.md §14.2 (verbatim live DOM / BlogDetail chunk).
 * States: loading spinner → post | "Post Not Found" (404 / fetch error).
 * OWNER: Public-frontend dev.
 */
import { Link, useParams } from 'react-router';
import { blogImage, blogImageAlt } from '@/components/blog/clientMedia';
import { shareLinks } from '@/components/blog/shareLinks';
import { useDocumentTitle } from '@/components/SeoHead';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { asset } from '@/lib/asset';

const longDate = (d: string) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

export default function BlogDetail() {
  const { id } = useParams();
  const { data: post, loading, error } = useApi((signal) => api.getBlogPost(id ?? '', { signal }), [id], { enabled: Boolean(id) });
  const found = !error && post && typeof post === 'object' && typeof post.title === 'string' ? post : null;
  useDocumentTitle(found ? `${found.title} | Yog Sakshi` : null);

  if (loading) {
    return (
      <div className="w-full bg-[#F5F3EE] pt-28 md:pt-36 pb-16 flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-[#3E4939] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!found) {
    return (
      <div className="w-full bg-[#F5F3EE] pt-28 md:pt-36 pb-16 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[#3E4939] mb-4">Post Not Found</h2>
          <Link to="/blog" className="text-[#AEA17E] hover:text-[#3E4939] transition-colors underline">
            ← Back to Blog
          </Link>
        </div>
      </div>
    );
  }

  const lines = (found.content ?? '').split('\n').filter((l) => l.trim() !== '');

  return (
    <div className="w-full bg-[#F5F3EE] pt-28 md:pt-36 pb-16 md:pb-24">
      <div className="max-w-[900px] mx-auto px-5 md:px-8">
        <nav className="mb-8 flex items-center gap-2 text-sm font-lato">
          <Link to="/" className="text-[#AEA17E] hover:text-[#3E4939] transition-colors">
            Home
          </Link>
          <span className="text-[#AEA17E]">/</span>
          <Link to="/blog" className="text-[#AEA17E] hover:text-[#3E4939] transition-colors">
            Blog
          </Link>
          <span className="text-[#AEA17E]">/</span>
          <span className="text-[#3E4939] font-medium truncate max-w-[200px] sm:max-w-[300px]">{found.title}</span>
        </nav>
        <div className="mb-12 md:mb-16 text-center">
          <div className="text-[#666666] text-sm md:text-base font-medium tracking-widest uppercase mb-4">
            <span className="text-[#3E4939]">{found.author}</span>
            {' • '}
            {longDate(found.createdAt)}
            {found.category ? ` • ${found.category}` : ''}
          </div>
          <h1 className="font-family-edensor text-[#3E4939] font-bold text-[32px] md:text-[48px] lg:text-[56px] uppercase tracking-wide leading-[1.1] mb-8">
            {found.title}
          </h1>
          <div className="flex items-center justify-center gap-3">
            <span className="w-16 h-[1.5px] bg-gradient-to-r from-transparent to-[#B8A47E]"></span>
            <span className="w-2 h-2 rounded-full bg-[#B8A47E]"></span>
            <span className="w-16 h-[1.5px] bg-gradient-to-l from-transparent to-[#B8A47E]"></span>
          </div>
        </div>
        <div className="mb-12 md:mb-16 rounded-2xl overflow-hidden shadow-lg">
          <img
            src={asset(blogImage(found.image))}
            alt={blogImageAlt(found.image, found.title)}
            className="w-full h-[400px] md:h-[600px] object-cover"
          />
        </div>
        <div className="prose prose-lg max-w-none text-[#5A6655] font-lato leading-relaxed">
          {lines.map((line, i) => (
            <p key={i} className="mb-6 text-[16px] md:text-[17px]">
              {line}
            </p>
          ))}
        </div>
        <div className="mt-16 pt-8 border-t border-[#E8E4DC] flex flex-col sm:flex-row items-center justify-between gap-6">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 border-2 border-[#3E4939] text-[#3E4939] font-lato font-bold text-[13px] uppercase tracking-[0.1em] py-3 px-6 rounded-[15px_0_15px_0] hover:bg-[#3E4939] hover:text-white transition-all duration-300"
          >
            ← Back to Blogs
          </Link>
          <div className="flex gap-3">
            <span className="text-sm font-bold text-[#3E4939] tracking-widest uppercase flex items-center mr-2">Share:</span>
            {shareLinks(`/blog/${found._id}`, found.title).map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.name}
                className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#3E4939] font-bold shadow-sm hover:shadow-md hover:-translate-y-1 transition-all"
              >
                {s.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
