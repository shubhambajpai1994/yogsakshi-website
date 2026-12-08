
---

## 14. BLOG `/blog` and BLOG DETAIL `/blog/:id`

Source: live DOM + live chunks `Blog-*.js`, `BlogDetail-*.js`, `shareLinks-*.js`, `clientMedia-*.js` (captured 2026-11-26).
**No giant Edensor hero, no ContactSection, no InstagramSection, no Testimonials** on either page — main contains only the wrapper below, then the global footer (§5). No framer-motion, no scroll animations.

### Shared helpers (create `client/src/lib/shareLinks.ts` + `client/src/lib/clientMedia.ts`)
```ts
// shareLinks(path, title) — SITE_URL = "https://yogsakshi.com" (no trailing slash)
const u = encodeURIComponent(`${SITE_URL}${path}`), d = encodeURIComponent(title);
return [
 {label:"FB", name:"Share on Facebook", href:`https://www.facebook.com/sharer/sharer.php?u=${u}`},
 {label:"LI", name:"Share on LinkedIn", href:`https://www.linkedin.com/sharing/share-offsite/?url=${u}`},
 {label:"PI", name:"Share on Pinterest", href:`https://pinterest.com/pin/create/button/?url=${u}&description=${d}`},
];
// clientMedia
export const clientMedia = {
 upperBackStretch:{src:"/images/client/sakshi-upper-back-stretch.webp",alt:"Sakshi practising an upper-body back stretch outdoors",width:800,height:1200},
 contactBanner:{src:"/images/client/sakshi-contact-riverside.webp",alt:"Sakshi meditating beside a river with palms resting on her knees",width:1600,height:1067},
 faqBanner:{src:"/images/client/faq-garden-meditation.png",alt:"Woman meditating in a sunlit tropical garden",width:1672,height:941},
 meditation:{src:"/images/client/sakshi-meditation.webp",alt:"Sakshi seated in meditation among green palms",width:1440,height:960},
 wheel:{src:"/images/client/sakshi-wheel.webp",alt:"Sakshi practising wheel pose on a mat outdoors",width:1440,height:960},
 sideBalance:{src:"/images/client/sakshi-side-balance.webp",alt:"Sakshi practising a side balance on a mat among green palms",width:1440,height:960},
 tree:{src:"/images/client/sakshi-tree.webp",alt:"Sakshi balancing in tree pose beside a river",width:800,height:1200},
};
// blogImage(src): empty/whitespace OR (path before ?/#) === "/images/blog/imgi_2_blog-list-img1.jpg" → clientMedia.meditation.src, else src
// alt rule (list + detail): blogImage(img) === meditation.src ? meditation.alt : post.title
```

### 14.1 Blog list `/blog`
Data: `GET /api/blog` (array, newest first from server). Page text: CMS `blog.intro` → `{emptyState:"No blog posts yet. Check back soon!", readMore:"READ MORE", quoteAttribution:"Sakshi Dubey · Yog Sakshi"}` (admin can hide → `style={hiddenStyle}` on those nodes). Quote text = `home.instructorStory.quote` (CMS override or default) — "Yoga, to me, is not about perfection. It's about creating a life that feels aligned, resilient, and deeply your own." (rendered UPPERCASE by CSS).
**Pagination: 3 posts per page** (`POSTS_PER_PAGE = 3`); pager only when `totalPages > 1`; clicking a page → `setPage(n)` + `window.scrollTo({top:0,behavior:"smooth"})`.
Date badge: month = `new Date(createdAt).toLocaleDateString("en-US",{month:"short"}).toUpperCase()` ("MAY"), day = `getDate()` ("8").
Excerpt = `post.excerpt || post.content?.substring(0,300) + "..."`.

```html
<div class="w-full bg-white pt-20 md:pt-28 pb-16 md:pb-24">
 <div class="max-w-[1000px] mx-auto px-4 md:px-8">
  <h1 class="sr-only">Yog Sakshi Blog</h1>

  <!-- loading -->
  <div class="flex items-center justify-center py-20"><div class="w-8 h-8 border-2 border-[#3E4939] border-t-transparent rounded-full animate-spin"></div></div>
  <!-- empty (not loading, 0 posts) -->
  <div class="text-center py-20 text-[#666666]"><p class="text-lg">No blog posts yet. Check back soon!</p></div>

  <!-- ×N posts (current page slice) -->
  <article class="mb-20 md:mb-28">
   <div class="relative w-full h-[300px] md:h-[500px] lg:h-[600px] mb-8 md:mb-12">
    <img alt="Inner Peace Through Yoga" loading="lazy" class="w-full h-full object-cover" src="{blogImage(post.image)}">
    <div class="absolute top-0 left-0 bg-white px-4 py-3 text-center">
     <span class="block text-[10px] font-bold text-[#666666] uppercase tracking-widest">MAY</span>
     <span class="block text-xl font-bold text-[#3E4939]">8</span>
    </div>
   </div>
   <div class="text-[#666666] text-xs mb-4">By <span class="text-[#3E4939]">Sakshi Dubey</span> / Meditation</div>  <!-- " / {category}" only if category -->
   <h2 class="font-edensor text-[#3E4939] text-3xl md:text-4xl lg:text-5xl mb-6 leading-tight uppercase">Inner Peace Through Yoga</h2>
   <p class="text-[#666666] text-sm leading-relaxed mb-8">{excerpt}</p>
   <div class="flex items-center justify-between border-t border-[#E5E5E5] pt-6">
    <a class="flex items-center text-[#3E4939] text-xs font-bold tracking-widest uppercase group" href="/blog/{_id}">READ MORE<span class="ml-2 transition-transform duration-300 group-hover:translate-x-1">
      <svg width="20" height="10" viewBox="0 0 20 10" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M19.4712 5.4712C19.7316 5.21085 19.7316 4.78874 19.4712 4.52839L15.2286 0.285751C14.9682 0.0254014 14.5461 0.0254014 14.2858 0.285751C14.0254 0.546101 14.0254 0.968211 14.2858 1.22856L18.057 5L14.2858 8.77144C14.0254 9.03179 14.0254 9.4539 14.2858 9.71425C14.5461 9.9746 14.9682 9.9746 15.2286 9.71425L19.4712 5.4712ZM0 5.66667H19V4.33333H0V5.66667Z" fill="#3E4939"/></svg></span></a>
    <div class="flex gap-2">
     <!-- ×3 shareLinks(`/blog/${_id}`, title) -->
     <a href="{href}" target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook" class="w-8 h-8 rounded-full bg-[#F4F4F0] flex items-center justify-center text-[#3E4939] text-[10px] font-bold hover:bg-[#E5E5E5] transition-colors">FB</a>
    </div>
   </div>
  </article>

  <!-- pager (only if totalPages > 1) -->
  <div class="flex items-center justify-center gap-2 mb-20 md:mb-28">
   <button disabled={page===1} class="w-10 h-10 rounded-full border border-[#E5E5E5] flex items-center justify-center text-[#3E4939] hover:bg-[#3E4939] hover:text-white hover:border-[#3E4939] transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[#3E4939] disabled:hover:border-[#E5E5E5]"><!-- lucide ChevronLeft size 18 strokeWidth 1.5 --></button>
   <!-- ×totalPages; active: -->
   <button class="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold tracking-wider transition-all duration-300 bg-[#3E4939] text-white border border-[#3E4939] shadow-[0_4px_12px_rgba(62,73,57,0.25)]">1</button>
   <!-- inactive: -->
   <button class="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold tracking-wider transition-all duration-300 border border-[#E5E5E5] text-[#3E4939] hover:bg-[#3E4939] hover:text-white hover:border-[#3E4939]">2</button>
   <button disabled={page===totalPages} class="(same as prev)"><!-- lucide ChevronRight size 18 strokeWidth 1.5 --></button>
  </div>

  <!-- bottom quote band (rendered whenever quote text exists, even while loading) -->
  <div class="relative w-full h-[300px] md:h-[400px] overflow-hidden flex items-center justify-center text-center px-4">
   <img alt="" width="1440" height="960" loading="lazy" class="absolute inset-0 w-full h-full object-cover opacity-20" src="/images/client/sakshi-meditation.webp">
   <div class="relative z-10 max-w-[700px]">
    <div class="text-[#3E4939] text-4xl mb-6">"</div>   <!-- a straight double-quote character -->
    <h3 class="font-bold text-[#3E4939] text-lg md:text-xl uppercase tracking-wider leading-relaxed mb-6">Yoga, to me, is not about perfection. It's about creating a life that feels aligned, resilient, and deeply your own.</h3>
    <p class="text-[#666666] text-sm italic">Sakshi Dubey · Yog Sakshi</p>   <!-- only if quoteAttribution -->
   </div>
  </div>
 </div>
</div>
```
Hover effects: READ MORE arrow nudges `translate-x-1`; share chips bg `#F4F4F0 → #E5E5E5`. No image hover.
Responsive: only the image height (300/500/600) and title size (3xl/4xl/5xl) change; quote band 300→400px.

### 14.2 Blog detail `/blog/:id`
Data: `GET /api/blog/:id`. `document.title` = `"{title} | Yog Sakshi"` once loaded (keeps previous/default title while loading; meta hook `usePageTitle(post ? … : null)`).
Date = `toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})` → "May 8, 2026".
Body = `content.split("\n").filter(l => l.trim() !== "")` → one `<p>` per non-empty line (seed content uses `\r\n\r\n`; the stray `\r` is harmless whitespace).

```html
<!-- loading -->
<div class="w-full bg-[#F5F3EE] pt-28 md:pt-36 pb-16 flex items-center justify-center min-h-[60vh]"><div class="w-8 h-8 border-2 border-[#3E4939] border-t-transparent rounded-full animate-spin"></div></div>
<!-- not found / fetch error -->
<div class="w-full bg-[#F5F3EE] pt-28 md:pt-36 pb-16 flex items-center justify-center min-h-[60vh]"><div class="text-center">
 <h2 class="text-2xl font-bold text-[#3E4939] mb-4">Post Not Found</h2>
 <a href="/blog" class="text-[#AEA17E] hover:text-[#3E4939] transition-colors underline">← Back to Blog</a></div></div>

<!-- loaded -->
<div class="w-full bg-[#F5F3EE] pt-28 md:pt-36 pb-16 md:pb-24">
 <div class="max-w-[900px] mx-auto px-5 md:px-8">
  <nav class="mb-8 flex items-center gap-2 text-sm font-lato">
   <a class="text-[#AEA17E] hover:text-[#3E4939] transition-colors" href="/">Home</a><span class="text-[#AEA17E]">/</span>
   <a class="text-[#AEA17E] hover:text-[#3E4939] transition-colors" href="/blog">Blog</a><span class="text-[#AEA17E]">/</span>
   <span class="text-[#3E4939] font-medium truncate max-w-[200px] sm:max-w-[300px]">Inner Peace Through Yoga</span>
  </nav>
  <div class="mb-12 md:mb-16 text-center">
   <div class="text-[#666666] text-sm md:text-base font-medium tracking-widest uppercase mb-4"><span class="text-[#3E4939]">Sakshi Dubey</span> • May 8, 2026 • Meditation</div>  <!-- " • {category}" only if category -->
   <h1 class="font-family-edensor text-[#3E4939] font-bold text-[32px] md:text-[48px] lg:text-[56px] uppercase tracking-wide leading-[1.1] mb-8">Inner Peace Through Yoga</h1>
   <div class="flex items-center justify-center gap-3">
    <span class="w-16 h-[1.5px] bg-gradient-to-r from-transparent to-[#B8A47E]"></span><span class="w-2 h-2 rounded-full bg-[#B8A47E]"></span><span class="w-16 h-[1.5px] bg-gradient-to-l from-transparent to-[#B8A47E]"></span>
   </div>
  </div>
  <div class="mb-12 md:mb-16 rounded-2xl overflow-hidden shadow-lg"><img alt="Inner Peace Through Yoga" class="w-full h-[400px] md:h-[600px] object-cover" src="{blogImage(post.image)}"></div>  <!-- no loading=lazy -->
  <div class="prose prose-lg max-w-none text-[#5A6655] font-lato leading-relaxed">
   <p class="mb-6 text-[16px] md:text-[17px]">{line}</p>  <!-- ×N -->
  </div>
  <div class="mt-16 pt-8 border-t border-[#E8E4DC] flex flex-col sm:flex-row items-center justify-between gap-6">
   <a class="inline-flex items-center gap-2 border-2 border-[#3E4939] text-[#3E4939] font-lato font-bold text-[13px] uppercase tracking-[0.1em] py-3 px-6 rounded-[15px_0_15px_0] hover:bg-[#3E4939] hover:text-white transition-all duration-300" href="/blog">← Back to Blogs</a>
   <div class="flex gap-3">
    <span class="text-sm font-bold text-[#3E4939] tracking-widest uppercase flex items-center mr-2">Share:</span>
    <!-- ×3 shareLinks -->
    <a href="{href}" target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook" class="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#3E4939] font-bold shadow-sm hover:shadow-md hover:-translate-y-1 transition-all">FB</a>
   </div>
  </div>
 </div>
</div>
```
Hover: breadcrumb links gold→olive; Back button fills olive/white; share circles lift 4px + bigger shadow.
Responsive: footer row stacks (`flex-col`) below `sm`; image 400→600px at md; H1 32/48/56.

### Gotchas
- **`font-edensor` (list H2) is NOT a defined utility** on the live site → list titles render in the system sans stack (48px bold-ish uppercase sans at lg), NOT Edensor. Keep the class but don't define it. Detail H1 uses the real `font-family-edensor`.
- **`prose` / `prose-lg` have no CSS** (no typography plugin) — harmless classes; do not install @tailwindcss/typography (it would change spacing).
- `font-lato` undefined (see §0.2) → body text in system sans.
- Both "Back to Blogs" (loaded) and "Back to Blog" (not-found) copy differ — keep both.
- Blog list wrapper is `bg-white`; detail wrapper is `bg-[#F5F3EE]` (cream).
