# Yog Sakshi — Design System Index

Developer-facing summary of the live design system at https://yogsakshi.com (captured 2026-11-26 from the live DOM,
`/assets/index-4iizlFa1.css` and the `/assets/*.js` chunks). The per-page specs in `docs/_spec/` hold the exact
markup; this file is the cheat-sheet that ties them together. When this file and a `_spec` file disagree, the
`_spec` file (verbatim DOM) wins.

> **Build tooling (resolved):** the client now runs **Tailwind v4.1.18** exactly like live (CSS-first `@theme` in `client/src/index.css`, no tailwind.config). `font-lato` is not defined (parity). React 19.2.3, React Router 7.12.0, rolldown-vite 7.3.


---

## 1. Colour tokens

The live markup uses arbitrary values everywhere (`bg-[#3E4939]`). Copy the arbitrary classes from the specs as-is;
the named tokens in `client/src/index.css` are an optional convenience.

| Hex | Tailwind name (`@theme inline` in `client/src/index.css`) | Use |
|---|---|---|
| `#3E4939` | `olive` | primary: text, buttons, stats band, drawer, footer bg, Razorpay theme |
| `#536149` | `olive-hover` | standard leaf button hover |
| `#2C3329` / `#2c3329` | — (suggest `olive-dark`) | hover for large CTAs, Instagram CTA, popup button |
| `#4A5744` | — | pricing-card button gradient end |
| `#F5F3EE` | `cream` | page bg, header bg, chips, testimonial cards, round-icon wells |
| `#F6F4EF` | `cream-alt` | Home "Authentic practice" section bg |
| `#FAFAF9` | — (suggest `stone`) | Checkout page bg, About feature cards |
| `#E8E4DC` | `beige` | borders, dividers, card outlines |
| `#E3E1D8` | — | Classes pricing `<dl>` dividers |
| `#D4CFC4` | — | hero floating-badge border |
| `#D5D0C8` | — (`warmgrey` is `#D3CEC6` in config; live value is `#D5D0C8`) | Home hero image block |
| `#5A6655` | `body` | body copy |
| `#7A8B6E` | `sage` | secondary text, sub-labels, day dots |
| `#B8A47E` | `gold` | eyebrows, dots, quote marks, accent lines |
| `#AEA17E` | — (suggest `gold-muted`) | hero byline, founder eyebrow, stats labels |
| `#D4C5A0` | `gold-light` | middle stop of gold gradient |
| `#CBBB8E` | — | mobile-drawer CTA bg |
| `#887449` / `#7A6846` | — | Classes `<dt>` labels / About carousel diamonds |
| `#afa99a` → `#8B7355` | — | Home practice-card mask icons (rest → hover) |
| `#A7ABA5` | — | footer rules |
| `#1D261B` @ 65% | — | popup `::backdrop` |

Admin CMS uses its own CSS variables (`--admin-*`, dark default, light via `:root[data-admin-theme=light]`) — copied
verbatim in `_spec/01-global.md` §1.

## 2. Typography

**Loaded fonts** (`<head>`, keep all three even though Inter / Open Sans are unused):
`Lato 300/400/700`, `Inter 100–900`, `Open Sans 300/400/600/700` from Google Fonts + self-hosted Edensor.

**@font-face (verbatim from live CSS bundle — the only one):**
```css
@font-face{font-family:Edensor;src:url(/Edensor-FREE.otf)format("opentype");font-weight:400;font-style:normal;font-display:swap}
```
Theme vars (live `@theme`): `--font-family-edensor:"Edensor",serif;` `--font-family-lato:"Lato",sans-serif;`
→ utilities `.font-family-edensor` and `.font-family-lato`.

**Font gotchas (from `_spec/01-global.md` §0):**
- `font-lato` appears ~108× in markup but has **no CSS rule** on live → those elements render in the default
  `--font-sans` (`ui-sans-serif, system-ui, sans-serif, …emoji`). For pixel parity do **not** define `font-lato`
  (resolved: the v4 theme does NOT define `font-lato`
  or rename it if exact parity matters). Real Lato only via `font-family-lato`.
- Edensor has only weight 400; `font-bold` on Edensor headings = synthetic bold, which is part of the look.
- Body default font = system-ui stack. `body{overflow-wrap:break-word;overflow-x:hidden}`.

**Text patterns** (exact classes; sizes are mobile → md → lg):

| Pattern | Classes |
|---|---|
| Section H2 (display) | `font-family-edensor text-[#3E4939] font-bold text-[36px] md:text-[48px] lg:text-[56px] uppercase tracking-wide leading-[1]` |
| Contact H2 (mixed-case) | `font-family-edensor text-[#3E4939] text-[40px] md:text-[56px] leading-[1.1] mb-6` + gold `<span class="text-[#B8A47E]">` second line |
| Home hero H1 | `font-family-edensor text-[#3E4939] uppercase leading-[0.92]` with spans `text-[15vw]` (mobile) / `text-[11vw]` (md) / `text-[10vw] xl:text-[11vw] 2xl:text-[10vw]` (lg) |
| Card title (Edensor) | `font-family-edensor text-[#3E4939] text-[20px]` (mega card) / `text-[24px]` (About cards) / `text-[22px] md:text-[26px] uppercase tracking-wider` (schedule rows) |
| Eyebrow A (gradient line left) | line `w-8 h-[2px] bg-gradient-to-r from-transparent to-[#B8A47E]` + `text-[#AEA17E] font-lato text-[11px] uppercase tracking-[0.2em] font-semibold` |
| Eyebrow B (lines both sides, centred) | lines `w-10 h-[1.5px] bg-gradient-to-r|l from-transparent to-[#B8A47E]` + `font-lato text-[#B8A47E] text-[11px] md:text-[12px] uppercase tracking-[0.25em] font-semibold` |
| Eyebrow C (solid 1px line) | line `w-8 h-[1px] bg-[#B8A47E]` + `text-[#B8A47E] font-lato text-[12px] uppercase tracking-[0.2em] font-bold` (Authentic: `w-10`, `tracking-[0.3em]`) |
| Sub-label under H2 | `font-lato text-[#7A8B6E] text-[14px] md:text-[16px] leading-[1.5em] uppercase tracking-[0.15em] font-semibold` |
| Body copy | `text-[16px] md:text-[17px] text-[#5A6655] leading-[1.75em]` (variants `leading-[1.8]`, `leading-[1.667em]`, `leading-relaxed`) |
| Nav link | `font-lato text-[13px] font-bold text-[#3E4939] tracking-[0.05em] uppercase leading-[1.385em]` + hover underline span |
| Small caps label | `text-[11px] uppercase tracking-wider font-bold text-[#B8A47E]` |
| Footer heading | `font-lato text-white font-bold text-[15px] tracking-[0.05em] uppercase leading-[1.4]` |

Copy is mixed-case in markup and uppercased by CSS (`uppercase`) — keep the source text as on live.

## 3. Buttons

| Variant | Classes | Hover |
|---|---|---|
| **Primary leaf** (header + most "Book your class") | `inline-flex items-center justify-center min-h-11 px-4 py-3 bg-[#3E4939] text-white font-lato text-[13px] font-bold tracking-[0.05em] uppercase whitespace-nowrap rounded-[15px_0_15px_0] hover:bg-[#536149] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]` | bg → `#536149` |
| **Large leaf + icons** (Home schedule) | `group inline-flex items-center gap-4 bg-[#3E4939] text-white font-lato font-bold text-[12px] md:text-[13px] uppercase tracking-[0.15em] py-5 px-10 rounded-[18px_0_18px_0] hover:bg-[#2c3329] hover:shadow-2xl hover:scale-[1.02] transition-all duration-500` | clock icon `group-hover:rotate-12`, arrow `group-hover:translate-x-1` |
| **Instagram leaf** | `inline-flex items-center gap-3 bg-[#3E4939] text-white font-bold text-[12px] md:text-[13px] uppercase tracking-[0.12em] py-4 px-8 rounded-[15px_0_15px_0] hover:bg-[#2c3329] hover:shadow-lg transition-all duration-300` | darker + shadow |
| **About leaf (gold hover)** | `… py-4 px-8 rounded-[20px_0_20px_0] hover:bg-[#B8A47E] shadow-lg hover:shadow-xl` | bg → gold |
| **Drawer CTA** | `… bg-[#CBBB8E] text-[#3E4939] text-[14px] … rounded-[15px_0_15px_0]` | none |
| **Block CTA** (ContactSection card) | `w-full block text-center bg-[#3E4939] text-white font-bold text-[13px] uppercase tracking-[0.1em] py-4 rounded-xl hover:bg-[#2c3329] transition-all duration-300` | darker |
| **Pill CTA** (popup) | `rounded-full bg-[#3E4939] … text-[13px] sm:text-[17px] uppercase tracking-widest hover:bg-[#2C3329]` | darker |
| **Outline / pager** (testimonials) | `px-4 md:px-6 py-2 border rounded-md font-lato font-bold text-[12px] md:text-[13px] uppercase tracking-[0.1em] bg-white hover:bg-gray-100 disabled:opacity-20 transition` | grey bg |
| **Outline pill link** (`@yog_sakshi`) | `inline-flex items-center gap-2 bg-white px-5 py-3 rounded-full border border-[#E8E4DC] hover:border-[#3E4939] hover:shadow-md transition-all duration-300 group` | border olive, arrow `translate-x-1` |
| **Text link + round arrow** ("Read full story") | `group inline-flex items-center gap-4 font-lato font-bold text-[#3E4939] text-[12px] uppercase tracking-[0.12em] hover:text-[#B8A47E] transition-colors` + well `w-10 h-10 rounded-full bg-[#F5F3EE] group-hover:bg-[#3E4939]` | text → gold, well → olive, icon → white |
| **Text link (mega card)** | `font-lato text-[11px] font-bold text-[#B8A47E] uppercase tracking-widest hover:text-[#3E4939]` "Explore →" | gold → olive |
| **Underline link** | `font-lato text-[15px] text-[#3E4939] underline underline-offset-4` | — |
| **Social circle** | `w-11 h-11 rounded-full bg-[#F5F3EE] text-[#3E4939] hover:bg-[#3E4939] hover:text-white` (dark bg: `bg-white/20 hover:bg-white/30` drawer, `bg-white/15 hover:bg-white/25` footer) | invert |

Leaf corners = `rounded-[15px_0_15px_0]` (`rounded-leaf` in the v3 config). All tap targets are ≥ `min-h-11` / `w-11 h-11`.

## 4. Cards, radii, shadows

- **Radii in use:** `rounded-sm` (hero image block), `rounded-md` (pager), `rounded-xl` (block CTA, pricing buttons),
  `rounded-2xl` (mega card, testimonials, contact tiles, schedule rows), `rounded-3xl` (Classes `<dl>`),
  `rounded-[16px]`/`[20px]` (IG tiles, hero badges), `rounded-[24px]` (floating badge, About cards, popup),
  `rounded-[28px]` (pricing cards), `rounded-[32px]` (image frames, contact CTA card, glass card), `rounded-[40px]`
  (rotated outline frame), leaf corners on buttons, leaf image corners
  `rounded-tl-[96px] md:rounded-tl-[192px] rounded-br-[48px] md:rounded-br-[96px]` (Founder/About photos).
- **Shadows:** Tailwind `shadow-sm/md/lg/xl/2xl` plus arbitrary
  `shadow-[0_15px_40px_rgba(62,73,57,0.12)]` (mega card), `shadow-[0_8px_30px_rgba(0,0,0,0.04)]` (contact card),
  `shadow-[0_8px_32px_rgba(62,73,57,0.08)]` → hover `shadow-[0_24px_60px_rgba(62,73,57,0.2)]` (pricing cards),
  `shadow-[0_20px_50px_rgba(62,73,57,0.08|0.18|0.3)]` (classes/checkout), `shadow-[0_4px_12px_rgba(62,73,57,0.25)]`,
  `shadow-[0_24px_80px_rgba(0,0,0,0.3)]` (popup), `shadow-[0_2px_8px_rgba(0,0,0,0.2)]` (popup close).
- **Card recipes:** testimonial `bg-[#F5F3EE] rounded-2xl shadow-md hover:shadow-lg`; contact tile
  `bg-white rounded-2xl border border-[#E8E4DC] hover:border-[#B8A47E] hover:shadow-md`; glass card
  `bg-white/40 backdrop-blur-md border border-white/60 rounded-[32px] shadow-sm`; hover-lift cards
  `hover:-translate-y-1|2 transition-all duration-300|500`.
- **Image frame recipe** (Authentic / ContactSection): outer rotated outline
  `absolute -inset-4 border border-[#B8A47E]/20 rounded-[40px] rotate-1 group-hover:rotate-0 duration-700`, inner
  `rounded-[32px] overflow-hidden shadow-2xl`, olive gradient overlay `from-[#3E4939]/20 mix-blend-multiply
  opacity-60 group-hover:opacity-20`, image `group-hover:scale-105 duration-[2s]`, plus a floating white badge
  `absolute -bottom-6 -left-6 rounded-[24px] shadow-xl animate-float-slow`.

## 5. Layout & section rhythm

- **Containers:** content widths are percentage-based, not `max-w-7xl`: `max-w-[95%] md:max-w-[77%]` (practice cards,
  testimonials, stats `max-w-[90%]`), `max-w-[95%] md:max-w-[80%]` (founder, schedule),
  `max-w-[95%] md:max-w-[85%] lg:max-w-[80%]` (ContactSection), `max-w-[95%] md:max-w-[92%]` (Instagram),
  `max-w-[1440px] px-6 md:px-12` (Authentic), `max-w-[90%]` (footer). Always `mx-auto`.
- **Vertical padding:** `py-12 md:py-24` (practice), `py-16 md:py-20` (stats, testimonials), `py-14 md:py-20`
  (ContactSection), `py-16 md:py-24` (Instagram), `py-20 md:py-32` (Authentic), `py-16 md:pb-20` (schedule),
  footer `py-12 md:py-24` + `py-8 md:py-16`.
- **Heading spacing:** eyebrow `mb-4|6|8` → H2 `mb-3|6|8` → sub-label `mb-8`; section headers `mb-14 md:mb-20`.
- **Grids:** `grid-cols-2 lg:grid-cols-4` (cards/stats), `grid-cols-1 lg:grid-cols-3 gap-8` (testimonials),
  `grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20|24` (split sections), `grid-cols-2 md:grid-cols-3` (IG tiles).
- Section backgrounds alternate cream `#F5F3EE` / white / `#F6F4EF` / olive band; body bg itself has no class.

## 6. Decorative patterns

- **Flower outlines:** `/images/flower-bg-1.png` (top/left) and `/images/flower-bg-2.png` (bottom/right),
  `absolute … w-[120–150px] md:w-[250–400px] opacity-15|20 pointer-events-none z-0`, `<img class="w-full h-auto" alt="">`.
- **Botanical sketches:** `/images/b-1.png` (founder, classes), `/images/b-2.png` + `/images/b-3.png`
  (testimonials corners, `opacity-20 z-99`), `/images/yoga-class-image-1|2.png` (practice-card corners, `opacity-20`).
- **Soft circles:** `absolute rounded-full bg-[#3E4939]/5`, `bg-[#AEA17E]/8|10`, `bg-[#7A8B6E]/5`, sizes `w-10…w-28`,
  some `animate-pulse`; outlined rings `border border-white/20` on the olive band.
- **Blurred glows:** `w-[500–600px] h-[…] rounded-full blur-3xl bg-gradient-to-bl from-[#B8A47E]/10 to-transparent`
  (and `to-tr from-[#7A8B6E]/10`).
- **Inline SVG motifs:** lotus (5-petal, 3-petal, big lotus), concentric rings, contact blob, Instagram glyph,
  check glyph — paths in `_spec/01-global.md` §2.4. Used at `opacity-[0.03–0.08]`.
- **Gradients:** gold bar `bg-gradient-to-r from-[#B8A47E] via-[#D4C5A0] to-[#B8A47E]` (mega-card top `h-[3px]`);
  accent bar `bg-gradient-to-b from-[#B8A47E] to-[#7A8B6E]`; IG badge `bg-gradient-to-br from-[#3E4939] to-[#7A8B6E]`;
  image plates `from-[#B8A47E]/20 to-[#7A8B6E]/10`; image overlay `bg-gradient-to-t from-[#3E4939]/20 to-transparent`.
- **Textured backgrounds (inline style):** header `url('/images/header-background-4e5982.png')` `100% 100%`;
  footer `url('/images/footer-background.png')` `cover` over `rgb(62,73,57)`; drawer `<img>`
  `/images/imgi_33_Side-area-bacg-img-2.jpg` under `bg-[#3E4939]/90 mix-blend-multiply`.
- **Icon masks:** Home practice icons are CSS `mask-image:url(icon)` tinted `#afa99a` (see `_spec/02` §11.2).

## 7. Motion

The live site is **mostly CSS animation**; framer-motion is used in only two places. There are **no `whileInView`
reveals and no count-up** (stats are static text).

- **CSS keyframes / utilities** (verbatim in `_spec/01-global.md` §1):
  - `animate-fade-in-up` — `fade-in-up 1.5s cubic-bezier(.16,1,.3,1) both`, from `opacity:0; translateY(40px)`.
  - `animate-scale-in` — `scale-in 1.5s cubic-bezier(.16,1,.3,1) both`, from `opacity:0; scale(.85)`.
  - `animate-float-slow` — global: 4s `translateY(-10px)`; **overridden to 6s `translate(5px,-10px)`** by the inline
    `<style>` in ContactSection / Home Authentic section. `animate-float-delayed` 4s `-8px` (Authentic overrides to
    `float 10s … 2s`). `animate-float` = 8s `translateY(-15px) rotate(2deg)` (Authentic only).
  - `fade-in-left/right` keyframes exist (±50px) but no utility is generated.
  - Stagger = `.delay-100 … .delay-1200` (`animation-delay`), typically 200 / 300 ms steps on hero lines.
  - Tailwind built-ins: `animate-pulse` (decor circles, loaders), `animate-spin` (`LoaderCircle`), `animate-ping`.
- **framer-motion #1 — Home hero parallax (lg only):** `useScroll({target, offset:['start start','end start']})`;
  image `x: useTransform(p,[0,1],[0,200])`, title `x: useTransform(p,[0,1],[0,-200])`.
- **framer-motion #2 — Classes hero slideshow:** `AnimatePresence` crossfade, `initial={{opacity:0}}
  animate={{opacity:1}} exit={{opacity:0}} transition={{duration:0.8, ease:'easeInOut'}}` (duration 0 under reduced
  motion); `setInterval` **6000 ms**; pauses on hover, Pause button, `prefers-reduced-motion`, off-screen (IO 0.1),
  `document.hidden`. Details `_spec/04-classes.md` §13.1.
- **Other sliders:** Testimonials = 3 per page, Prev/Next, **no autoplay, no animation**. About photo carousel =
  click-to-select, `transition-all duration-500 ease-in-out`, no autoplay.
- **Hover transitions:** `transition-colors` (≈150 ms default), `duration-300` (most), `duration-500` (cards, rows,
  round arrows), `duration-700` (offset plates, rotated frames), `duration-[2s]` (image zoom `scale-105`).
  Default easing `cubic-bezier(.4,0,.2,1)`; mega card `ease-out`; drawer `duration-500 ease-in-out`.
- **Reduced motion:** honour `motion-reduce:transition-none` where specs show it; slideshow stops; keep CSS keyframe
  animations as on live (live does not disable them).

## 8. Icons

`lucide-react`. Names used on public pages (PascalCase in code):
- Shell (header/drawer/footer/popup): `Instagram`, `Facebook`, `Youtube`, `Linkedin`, `X`, `ArrowRight` (+ `Sun`/`Moon` admin theme toggle).
- Home: `Quote`, `Sparkles`. ContactSection: `Mail`, `Phone`, `MapPin`.
- About: `Sun`, `Heart`, `Sparkles`, `Users`, `Star`, `Check`, `ArrowRight`.
- Classes: `Clock`, `CalendarDays`, `ChartNoAxesColumnIncreasing`, `Video`, `Users`, `Check`, `BadgeCheck`, `ShieldCheck`,
  `Compass`, `Gift`, `Info`, `Sparkles`, `ChevronLeft`, `ChevronRight`, `Pause`, `Play`, `ArrowRight`.
- Blog: `ChevronLeft`, `ChevronRight`. Contact: `Mail`, `MessageCircle`, `Instagram`, `Sparkles`, `CircleCheck`,
  `LoaderCircle`, `ArrowRight`.
- FAQs: `Plus`, `Minus`, `CircleQuestionMark`, `MessageCircle`, `CalendarDays`, `Clock`, `Video`, `Users`, `HeartPulse`,
  `PersonStanding`, `Backpack`, `Sprout`, `Wind`, `Sparkles`, `ArrowRight`.
- Checkout / pay-agreed: `User`, `Mail`, `Phone`, `MapPin`, `Instagram`, `Calendar`, `Clock`, `Weight`, `Activity`,
  `Heart`, `MessageSquare`, `IndianRupee`, `PackageOpen`, `Sparkles`, `CircleCheckBig`, `ArrowRight`.
- Terms: `Sparkles`.
Typical props: `size={18}` social, `size={20}` badges, `strokeWidth={1.5}` on decorative icons.
Non-lucide inline SVGs (feather-style stats icons, hero badge icons, ↗ arrow, lotus) are in `_spec/01` §2.4 and `_spec/02` §11.

## 9. Layering, header offset, breakpoints

- **z-index scale (live CSS):** `-z-10`, `z-0`, `z-10`, `z-20`, `z-30`, `z-40`, `z-50` (fixed header, hamburger),
  `z-60` (mobile drawer, above header), `z-99` (testimonial corner sketches), `z-[1000]`; popup uses native
  `<dialog>` top layer.
- **Fixed header:** `fixed top-0 inset-x-0 z-50 h-14 md:h-20` → pages offset themselves (`pt-20` home hero etc. —
  per-page values in each spec). Anchor targets (`#pricing-plans`, `#enquiry`, `#your-details`) need
  `scroll-margin-top: 5rem` (already in `client/src/index.css`).
- **Breakpoints (Tailwind defaults):** `sm` 640px (40rem), `md` 768px (48rem), `lg` 1024px (64rem), `xl` 1280px
  (80rem), `2xl` 1536px (96rem). Also `@media (hover:hover)` for hover variants (v4 behaviour) and
  `prefers-reduced-motion`. Nav switches to hamburger below `lg`; header CTA hidden below `md`.

## 10. Assets

`scripts/asset-manifest.json` lists all 51 same-origin static files used by the public site (fonts, favicons incl.
`/favicon.ico`, OG image, every `/images/...` path from the DOM, CSS, inline styles and JS string literals, incl. the
Instagram fallback reels and the 5 Classes hero slides). `npm run fetch-assets` downloads them into `client/public/`.
Blog post images come from Cloudinary and the live Instagram feed from `behold.pictures` — both are external and not
in the manifest. `/images/blog/imgi_2_blog-list-img1.jpg` is a legacy placeholder that `clientMedia` swaps for
`/images/client/sakshi-meditation.webp`; `/images/client/sakshi-tree.webp` is defined in `clientMedia` but not
currently rendered.

---

## 11. Spec files

| File | Contents |
|---|---|
| [`_spec/01-global.md`](./_spec/01-global.md) | Critical gotchas, theme CSS/keyframes, `<head>`, colour/shadow tokens, reusable atoms (buttons, eyebrows, leaf corners, SVG motifs), header + mega menu, mobile drawer, footer, popup banner, OfferStrip |
| [`_spec/02-home-shared.md`](./_spec/02-home-shared.md) | Shared Testimonials, ContactSection, InstagramSection; full Home page (hero ×3 layouts + parallax, practice cards, founder, stats, authentic practice, class schedule) |
| [`_spec/03-about.md`](./_spec/03-about.md) | About page: title hero, Meet Sakshi story, feature cards, 3-up photo carousel, benefits list, philosophy block |
| [`_spec/04-classes.md`](./_spec/04-classes.md) | Classes page: hero + slideshow card, how classes work, weekly schedule table, pricing plans `#pricing-plans` (offers/bonuses) |
| [`_spec/05-blog.md`](./_spec/05-blog.md) | Blog list (cards, date badge, share links, pagination) and blog detail `/blog/:id` |
| [`_spec/06-contact.md`](./_spec/06-contact.md) | Contact Us: banner, enquiry form `#enquiry` (validation, states), contact cards, CTA |
| [`_spec/07-faqs.md`](./_spec/07-faqs.md) | FAQs page: banner, accordion from `/api/faqs`, icons per topic, CTA |
| [`_spec/08-checkout.md`](./_spec/08-checkout.md) | Checkout: hero, booking form `#your-details`, coupon UI, Razorpay flow, success / retry states |
| [`_spec/09-pay-agreed.md`](./_spec/09-pay-agreed.md) | Pay agreed amount: differences from checkout (amount field, min ₹1,999, no coupon) |
| [`_spec/10-terms.md`](./_spec/10-terms.md) | Terms & Conditions page layout and exact copy |
| [`_spec/11-misc.md`](./_spec/11-misc.md) | 404 / fallback route, loading & error states, SEO/meta per route, scroll restoration, misc behaviours |
| [`_spec/12-mobile.md`](./_spec/12-mobile.md) | Mobile/tablet layouts per page (375 / 768), drawer behaviour, horizontal-scroll tables |
