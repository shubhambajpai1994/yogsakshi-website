# Yog Sakshi — Design Spec: Misc (404, global chrome behaviours, meta)

Source: live `/assets/index-Dx5zXOTl.js`, `/assets/OfferStrip-DZPiXvjR.js`, live DOM / raw HTML, captured 2026-11-26.
Popup banner and OfferStrip **markup** is already in 01-global §6/§7 — this file adds behaviour details and everything else not covered there.

---

## M.1 404 / unknown routes
- **There is no NotFound page.** The public `<Routes>` has no `*` route, so an unknown path (e.g. `/does-not-exist`) renders the normal shell — header, **empty** `<main class="flex-grow"></main>`, footer (main collapses; the page is just header + footer, footer pushed down only by `min-h-screen` flex). Server responds **HTTP 200** with the SPA HTML.
- Head for unknown paths (server-rendered and client `Hr` hook): Home title/description ("Online Group Yoga Classes Live on Zoom | Yog Sakshi" + home description), **no** `<link rel="canonical">`, **no** `og:url`, and `<meta name="robots" content="noindex">`.
- Clone: replicate exactly (no catch-all component). If you want a safety net, add `<Route path="*" element={null} />` — same output.
- Redirects in router: `/yoga/:slug` → `<Navigate to="/classes" replace />` (canonical `/classes`, noindex). Admin: `/admin/pages` → `/admin/pages/home`; `/admin/hero-images` → `/admin/pages/home`; `/admin/instagram` and `/admin/video-gallery` → `/admin/testimonials`.

Route → SEO page map (`Hn()`): `/` and `/index.html` → home (index); `/about`,`/classes`,`/blog`,`/contact-us`,`/faqs`,`/checkout`,`/terms` → their page (index, canonical = `https://yogsakshi.com` + path); `/blog/:id` → blog (index, canonical self); `/pay-agreed-amount` → checkout SEO, **noindex, no canonical**; `/yoga/:slug` → classes, noindex, canonical `/classes`; `/admin*` → title "Admin · Yog Sakshi", empty description, noindex; anything else → home SEO, noindex, no canonical. `?preview=1` forces noindex.

## M.2 Scroll restoration (component `ScrollToTop`, rendered first inside `<BrowserRouter>`)
Exact logic (deps `[pathname, hash, location.key]`):
```ts
function ScrollToTop() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return; }
    let id: string;
    try { id = decodeURIComponent(hash.slice(1)); } catch { window.scrollTo(0, 0); return; }
    const tryScroll = () => {
      const el = document.getElementById(id);
      if (el) { el.scrollIntoView({ block: 'start', behavior: 'auto' }); return true; }
      return false;
    };
    if (tryScroll()) return;
    window.scrollTo(0, 0);
    const mo = new MutationObserver(() => { if (tryScroll()) mo.disconnect(); });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [pathname, hash, key]);
  return null;
}
```
- Instant (not smooth) jumps. Waits for lazy chunks via MutationObserver so `/classes#pricing-plans`, `/contact-us#enquiry`, `/checkout#your-details` land correctly.
- Header offset handled by targets themselves: `#pricing-plans` has `scroll-mt-24`; `#your-details` wrapper has `pt-32`.
- **No scroll-to-top floating button** exists on the live site. Browser `history.scrollRestoration` left at default.

## M.3 Page transitions
- **None.** No AnimatePresence/route animation; route swap is instant. Only per-element CSS entrance classes (`animate-fade-in-up`, `animate-scale-in`) on hero content replay on mount.

## M.4 Loading spinner (Suspense fallback for lazy routes)
Rendered **inside `<main>`** (header/footer stay) while a route chunk loads:
```html
<div class="flex items-center justify-center min-h-[60vh]">
  <div class="w-10 h-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
</div>
```
(Tailwind default `amber-600` = `oklch(66.6% .179 58.318)` in v4 — note it is NOT a brand colour; keep as is.) Same fallback is used for admin routes.
App shell order: `<SiteContentProvider>` → `<SeoHead/>` (title/description hook) → `<div class="flex flex-col min-h-screen">` → `<Header/>` (header + `#studio-menu`) → `<main class="flex-grow"><Suspense fallback={spinner}><Routes>…</Routes></Suspense></main>` → `<Footer/>` → `<PopupBanner/>`. Admin paths (`pathname.startsWith('/admin')`) render a separate tree (no header/footer/popup) wrapped in the admin theme provider.

Other loading copy (component-level): testimonials "Loading testimonials…" (see 02 §8); preview mode overlay `<div role="status" class="fixed inset-0 z-[1000] flex items-center justify-center bg-[#F5F3EE] text-[#3E4939] font-lato text-[16px]">Loading preview…</div>` and, once loaded, a bar `<div role="note" class="fixed bottom-0 inset-x-0 z-[1000] bg-[#3E4939] text-white text-center font-lato text-[13px] font-bold uppercase tracking-[0.12em] py-2 pointer-events-none">Preview, not live</div>` (only when `?preview=1` AND inside an iframe — used by admin page editor; draft arrives via `postMessage({type:'yogsakshi:preview-draft', pages, files, offerText})`, child pings `{type:'yogsakshi:preview-ready'}` every 500 ms up to 20×, same-origin only).

## M.5 Site-content bootstrap & "content hold"
- On boot read `<script id="site-content" type="application/json">`. If present → status ready, hold = `content` (no fetch).
- Else `fetch('/api/site-content', {cache:'no-store'})`; hold = `pending` until it resolves; a **1500 ms timeout** flips hold to `default` (show built-in defaults). Fetch error → defaults.
- While hold is `pending`, CMS-text blocks get `style={{visibility:'hidden'}}` (constant `{visibility:'hidden'}`), images with CMS slots get no `src` until ready. Only when hold === `content` are page overrides applied (also for SEO titles).
- If `site.images.icon` is set in CMS, all `link[rel=icon], link[rel=apple-touch-icon]` hrefs are replaced with it (and `type` attr removed).

## M.6 Favicon / head / meta
Static `index.html` head (order matters, see 01-global "head") + per-route tags **injected by the server** into the HTML right after the `#site-content` script:
```html
<title>{title}</title>                                   <!-- in static head position, server-replaced -->
<meta name="description" content="{description}">
<link rel="canonical" href="https://yogsakshi.com{path}">  <!-- omitted for noindex routes -->
<meta property="og:type" content="website">
<meta property="og:site_name" content="Yog Sakshi Studio">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="https://yogsakshi.com{path}">  <!-- omitted when no canonical -->
<meta property="og:image" content="https://yogsakshi.com/images/share-default.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="noindex">                     <!-- only for noindex routes -->
<link rel="modulepreload" as="script" crossorigin href="/assets/{RouteChunk}.js">  <!-- per route; skip in clone -->
```
- No twitter:title/description, no og:locale, no theme-color, no manifest.
- `<html lang="en">`. Favicons: `/favicon-yogsakshi-light.png` (256, default), `/favicon-yogsakshi-dark.png` (256, `media="(prefers-color-scheme: dark)"`), `/favicon-yogsakshi.svg` (any), `/apple-touch-icon-yogsakshi.png` (180). Add all four to `scripts/asset-manifest.json` + `/images/share-default.jpg`.
- Client-side (`SeoHead`, no react-helmet on live): on route change sets `document.title` (unless a page pushed its own title via a `useDocumentTitle(title)` stack — e.g. blog detail) and upserts `meta[name=description]`. Canonical/og are NOT updated client-side on live (server-only). Clone may use react-helmet-async to update all of them — acceptable improvement, but values must match the table below.
- og:image = CMS `site.images.shareImage.src` (Cloudinary URL transformed) if set, else `https://yogsakshi.com/images/share-default.jpg`.

SEO defaults (CMS-editable via `pages.<page>.text.seo`):
| page | title | description |
|---|---|---|
| home | Online Group Yoga Classes Live on Zoom \| Yog Sakshi | Live online group yoga with Sakshi Dubey, a certified trainer with 14+ years of experience. Small batches, posture corrections, morning and evening slots. |
| about | About Sakshi Dubey, Holistic Wellness Coach \| Yog Sakshi | Meet Sakshi Dubey, founder of Yog Sakshi Studio: 14+ years of yoga, pranayama and meditation, and 10,000+ students guided worldwide. |
| classes | Online Yoga Classes: Timings and Plans \| Yog Sakshi | Live group yoga on Zoom, 20 classes a month. See morning and evening batch timings, what each class includes, and the 1, 3 and 6 month plans. |
| checkout | Book Your Online Yoga Class \| Yog Sakshi | Choose a plan, pick your batch and book your live online group yoga classes with Yog Sakshi Studio. Secure payment by Razorpay. |
| contact | Contact Yog Sakshi Studio \| Online Yoga Classes | Questions about batches, plans or your first class? Message Yog Sakshi Studio on WhatsApp or email, or send us a message here. |
| faq | Online Yoga Class FAQs \| Yog Sakshi | Answers about Yog Sakshi online group yoga classes: batch timings, Zoom, levels, plans, payments and what you need to start. |
| blog | Yoga Blog: Practice, Breath and Wellness \| Yog Sakshi | Articles from Yog Sakshi Studio on yoga practice, pranayama, meditation and everyday wellness. |
| terms | Terms and Conditions \| Yog Sakshi | Booking terms for Yog Sakshi online group yoga classes: no refunds, no plan holds or extensions, no transfers, and booking emails. |
(SEO fields may have an "offer" variant used while an offer is active — `offerOn` flag.)

## M.7 Popup banner — behaviour details (markup in 01-global §6)
- Component mounted after the footer on public routes. Skipped entirely in preview mode.
- `fetch('/api/popup-banner', {cache:'no-store'})` once on mount; errors swallowed.
- Show conditions: `enabled && (desktopImage || mobileImage) && <site-content loaded flag> && (showWith !== 'offer' || offerActive)`. `showWith` values: `"always"` | `"offer"`.
- Frequency: `lastShown = localStorage['yogsakshi.navratri.lastShown']`, `version = localStorage['yogsakshi.navratri.version']`; skip if `version === currentVersion && now - lastShown < 24h` (86 400 000 ms). Otherwise write both keys and `showModal()`. Also memoised in refs so it won't re-open on route changes within the session.
- Link: `linkUrl` starting with `/` → `<button type="button">` that calls `navigate(link)` and closes; otherwise `<a href target="_blank" rel="noopener noreferrer">`. Link must pass validator: empty, or starts with `/` (not `//` or `/\`), or a valid `https:` URL, no whitespace.
- Image `src` from Cloudinary is width-transformed: regex `^(https://res.cloudinary.com/[^/]+/image/upload/)(f_auto,q_auto,w_\d+/)?` → `${1}f_auto,q_auto,w_${N}/rest`; non-Cloudinary URLs untouched.
- Current live data: `enabled:false` → renders nothing.

## M.8 OfferStrip (`/assets/OfferStrip-DZPiXvjR.js`) — behaviour (markup in 01-global §7)
- Props: `{ className = '' }`. Reads `pricing.offer?.strip`; returns `null` unless strip has `desktopImage || mobileImage`.
- `img src` = desktopImage (Cloudinary `w_2048`) or mobileImage (`w_1080`); `<source media="(max-width: 639px)" srcSet={mobile w_1080}>` only when BOTH images exist. `alt={strip.alt}`, `decoding="async"`, class `block w-full h-auto`.
- Link wrapper (same `SmartLink` as popup) only if `linkUrl` passes the validator; class `block w-full p-0 border-0 bg-transparent cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#3E4939]`.
- Wrapper `<div className={className} data-testid="offer-strip">`.
- Image specs (admin guidance): desktop 2048×768 (8:3, shown ≥640px); mobile 1080×600 (9:5, shown <640px, ≈217px tall on a 390px phone).
- Currently no active offer → nothing renders.

## M.9 Header drawer behaviour notes (supplements 01-global §4)
- Close button `aria-label` is **"Close Menu"** (capital M) — 01-global says "Close menu"; live is "Close Menu". Lucide `X` size 24 **strokeWidth 1**.
- Drawer `<nav aria-label="Mobile navigation">`; header `<nav aria-label="Main navigation">`. Drawer has `aria-hidden="true"` + `inert` when closed, `aria-hidden="false"` when open.
- Closes on: X button, any drawer link, header logo click, and when viewport crosses to ≥1024px (`matchMedia('(min-width: 1024px)')` change). **No Escape-key handler, no backdrop, no body scroll lock.**
- Hamburger toggles (`setOpen(!open)`); it is `z-50` inside the `z-50` header, but the drawer is `z-60` and full-width on mobile, so the drawer covers it — the X button is the visible close control.
- The **Blog** nav item (header, mega menu and drawer) is only rendered if `GET /api/blog` returns ≥1 post with a 24-hex `_id` and non-empty `title`, `content`, `image`. Live currently has posts → Blog shown.
- Mega-menu hover: open on mouseenter (clears timer), close 400 ms after mouseleave.
- Classes mega-card chip 2 is computed: `${schedule.batches.length} Daily Batch Slots` ("4 Daily Batch Slots"); Pricing chip 1 fixed "20 Classes a Month"; Pricing chip 3 = bonuses `headerHighlight` ("3 and 6 Month Bonuses").
