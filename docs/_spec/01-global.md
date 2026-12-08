# Yog Sakshi — Design Specification (pixel-close clone of https://yogsakshi.com)

Source: live DOM + live CSS (`/assets/index-4iizlFa1.css`) + live JS chunks, captured 2026-11-26.
All class strings below are copied verbatim from the live DOM. Snippets are written as HTML; convert `class` → `className`.
Copy text exactly (see research.md). Markup shown once per repeated item (marked "×N") — repeat for each data item.

---

## 0. CRITICAL GOTCHAS (read first)

1. **Live site uses Tailwind CSS v4.1.18** (CSS-first config, `@theme`, `@import "tailwindcss"`). Use Tailwind v4 (`tailwindcss` + `@tailwindcss/vite`). Several classes in the markup only work in v4: `z-60`, `z-99`, `pt-45`, `ps-35`, `ps-75`, `pt-13`, `top-30`, `pe-30`, `bg-linear-*` is NOT used but `bg-gradient-to-*` is (still valid in v4), `wrap-anywhere`, `inset-shadow`, opacity modifiers like `bg-[#AEA17E]/8`, `bg-[#3E4939]/5`. If you must use v3, add spacing scale for those numbers — v4 strongly preferred.
2. **`font-lato` has NO CSS rule on the live site** (it is used 108× in markup but is not a defined utility). Elements with only `font-lato` therefore render in the default `--font-sans` stack (`ui-sans-serif, system-ui, sans-serif, ...`). To be pixel-identical, **do NOT define `font-lato`** (keep it in markup as a harmless class). The real Lato utility is `font-family-lato` (used only in the hero badges + a few places).
3. **Body text default font = system-ui** (`ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji","Segoe UI Emoji","Segoe UI Symbol","Noto Color Emoji"`). Inter & Open Sans are loaded in `<head>` but never used. Keep the three Google Fonts `<link>`s anyway (identical head).
4. `font-family-edensor` = `"Edensor", serif` from `/Edensor-FREE.otf` (only weight 400 exists; `font-bold` on Edensor headings produces synthetic bold — keep it, it is part of the look).
5. Stats band on Home is **static text** (no count-up animation in live code).
6. Framer-motion is used in only 2 places: (a) Home hero scroll parallax (useScroll/useTransform), (b) Classes hero image crossfade (AnimatePresence). Everything else animates with CSS keyframe classes (`animate-fade-in-up`, `animate-scale-in`, `animate-float-slow`, `animate-pulse`, `delay-*`) and Tailwind hover transitions. There are NO whileInView reveal animations.
7. `index.html` contains an inline `<script id="site-content" type="application/json">…</script>` with the full `/api/site-content` payload (server injects it so pricing/hero images render without a fetch). Replicate: the Express server should inject `JSON.stringify(siteContent)` into that tag when serving index.html (dev: Vite plugin `transformIndexHtml`, or just fall back to fetching `/api/site-content` on boot).
8. Testimonials show **3 per page with Prev/Next pager** (no autoplay, no slide animation). With the current 23 items the pager reads `1 / 8`. Author and city are rendered title-cased by JS (`d()` = each word capitalised) and then `uppercase` by CSS for the author; city stays title-case. Text replaces `/\bsakshi\b/gi` → `Sakshi`. Testimonial images are NOT rendered.
9. Mobile drawer (`#studio-menu`) has no backdrop overlay and does not lock body scroll.
10. Header logo on mobile is `w-28 h-12`. Header is `fixed`; pages add their own top padding (`pt-20` on the home hero; others listed per page).

---

## 1. Theme / CSS (put in `client/src/index.css`)

```css
@import "tailwindcss";

@theme {
  --font-family-edensor: "Edensor", serif;
  --font-family-lato: "Lato", sans-serif;
  --animate-float-slow: float-slow 4s ease-in-out infinite;
  --animate-float-delayed: float-delayed 4s ease-in-out infinite;
  --animate-fade-in-up: fade-in-up 1.5s cubic-bezier(.16,1,.3,1) both;
  --animate-scale-in: scale-in 1.5s cubic-bezier(.16,1,.3,1) both;
}
/* Tailwind v4 generates .font-family-edensor / .font-family-lato from the theme vars above:
   .font-family-edensor{font-family:var(--font-family-edensor)}
   .font-family-lato{font-family:var(--font-family-lato)}
   .animate-fade-in-up{animation:var(--animate-fade-in-up)} etc.
   If your v4 build does not emit them, add these 6 rules manually inside @layer utilities. */

/* ---- verbatim unlayered rules from live CSS ---- */
body{overflow-wrap:break-word;overflow-x:hidden}
@font-face{font-family:Edensor;src:url(/Edensor-FREE.otf)format("opentype");font-weight:400;font-style:normal;font-display:swap}
@keyframes float-slow{0%,to{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes float-delayed{0%,to{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes fade-in-up{0%{opacity:0;transform:translateY(40px)}to{opacity:1;transform:translateY(0)}}
@keyframes fade-in-left{0%{opacity:0;transform:translate(-50px)}to{opacity:1;transform:translate(0)}}
@keyframes fade-in-right{0%{opacity:0;transform:translate(50px)}to{opacity:1;transform:translate(0)}}
@keyframes scale-in{0%{opacity:0;transform:scale(.85)}to{opacity:1;transform:scale(1)}}
.delay-100{animation-delay:.1s}
.delay-200{animation-delay:.2s}
.delay-300{animation-delay:.3s}
.delay-400{animation-delay:.4s}
.delay-500{animation-delay:.5s}
.delay-600{animation-delay:.6s}
.delay-700{animation-delay:.7s}
.delay-800{animation-delay:.8s}
.delay-1000{animation-delay:1s}
.delay-1200{animation-delay:1.2s}

/* Admin theme variables (admin CMS uses these; dark default) */
:root,:root[data-admin-theme=dark]{--admin-bg:#14161a;--admin-surface:#1a1d23;--admin-raised:#22262e;--admin-hover:#1f2937;--admin-fg:#fff;--admin-text:#e5e7eb;--admin-body:#d1d5db;--admin-muted:#9ca3af;--admin-subtle:#6b7280;--admin-faint:#4b5563;--admin-line:#374151;--admin-line-strong:#4b5563;--admin-control:#374151;--admin-accent:#34d399;--admin-accent-soft:#6ee7b7;--admin-accent-softer:#a7f3d0;--admin-brand-from:#34d399;--admin-brand-to:#5eead4;--admin-danger:#fca5a5;--admin-danger-strong:#fecaca;--admin-warning:#fde68a;--admin-warning-strong:#fef3c7;--admin-info:#7dd3fc}
:root[data-admin-theme=dark]{color-scheme:dark}
:root[data-admin-theme=light]{color-scheme:light;--admin-bg:#f3f4f6;--admin-surface:#fff;--admin-raised:#f3f5f7;--admin-hover:#e5e7eb;--admin-fg:#111827;--admin-text:#1f2937;--admin-body:#374151;--admin-muted:#4b5563;--admin-subtle:#6b7280;--admin-faint:#9ca3af;--admin-line:#d1d5db;--admin-line-strong:#9ca3af;--admin-control:#d1d5db;--admin-accent:#047857;--admin-accent-soft:#065f46;--admin-accent-softer:#064e3b;--admin-brand-from:#047857;--admin-brand-to:#0f766e;--admin-danger:#b91c1c;--admin-danger-strong:#991b1b;--admin-warning:#92400e;--admin-warning-strong:#78350f;--admin-info:#0369a1}
```

**Per-component inline `<style>` (rendered inside the Home "Authentic practice" section; overrides the global float-slow to 6s with an x-drift):**
```css
@keyframes float { 0%, 100% { transform: translateY(0) rotate(0); } 50% { transform: translateY(-15px) rotate(2deg); } }
@keyframes float-slow { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(5px, -10px); } }
.animate-float { animation: float 8s ease-in-out infinite; }
.animate-float-delayed { animation: float 10s ease-in-out infinite 2s; }
.animate-float-slow { animation: float-slow 6s ease-in-out infinite; }
```
ContactSection also renders its own `<style>` with the `float-slow` (translate 5px,-10px) keyframes + `.animate-float-slow { animation: float-slow 6s ease-in-out infinite; }`. Because these are unlayered and come later, **on every page that renders ContactSection or the Home authentic section, `.animate-float-slow` = 6s x/y drift**. Simplest faithful approach: put those two `<style>` blocks inside the components exactly as live.

### `<head>` (index.html)
```html
<meta charset="UTF-8">
<link rel="icon" type="image/png" sizes="256x256" href="/favicon-yogsakshi-light.png">
<link rel="icon" type="image/png" sizes="256x256" href="/favicon-yogsakshi-dark.png" media="(prefers-color-scheme: dark)">
<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon-yogsakshi.svg">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon-yogsakshi.png">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@100;200;300;400;500;600;700;800;900&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@300;400;600;700&display=swap" rel="stylesheet">
<script id="site-content" type="application/json"><!-- server-injected /api/site-content JSON --></script>
```
`<html>`/`<body>`/`#root` have no classes. App shell: `<div class="flex flex-col min-h-screen">` → `<header>`, `<div id="studio-menu">`, `<main class="flex-grow">`, `<footer class="w-full">`.

### Colour tokens actually used
| token | use |
|---|---|
| `#F5F3EE` | page cream bg, header bg, chips/circles |
| `#F6F4EF` | Home authentic-practice section bg |
| `#FAFAF9` | Checkout page bg |
| `#E8E4DC` | borders / dividers |
| `#D4CFC4` | hero badge border |
| `#D5D0C8` | hero image block bg (warm grey) |
| `#3E4939` | primary olive (text, buttons, stats band, drawer, footer) |
| `#536149` | primary button hover (header/standard CTA) |
| `#2c3329` / `#2C3329` | darker hover for big CTAs |
| `#5A6655` | body copy |
| `#7A8B6E` | sage secondary text |
| `#B8A47E` | gold accent (eyebrows, dots, quote marks) |
| `#AEA17E` | muted gold (hero byline, founder eyebrow, stats labels) |
| `#D4C5A0` | light gold (gradient mid) |
| `#CBBB8E` | drawer CTA bg |
| `#afa99a` → hover `#8B7355` | practice-card mask icons |
| `#A7ABA5` | footer rules |
| `#1D261B`/65 | popup backdrop |

### Shadows used (arbitrary)
`shadow-[0_15px_40px_rgba(62,73,57,0.12)]` (mega card), `shadow-[0_8px_30px_rgba(0,0,0,0.04)]` (contact CTA card), `shadow-[0_24px_80px_rgba(0,0,0,0.3)]` (popup), `shadow-[0_2px_8px_rgba(0,0,0,0.2)]` (popup close), `shadow-[0_4px_12px_rgba(62,73,57,0.25)]`, `shadow-[0_8px_32px_rgba(62,73,57,0.08)]`, `shadow-[0_20px_50px_rgba(62,73,57,0.3|0.08|0.18)]` (classes/checkout cards — see those pages).

---

## 2. Reusable atoms

### 2.1 Buttons
**Primary "leaf" button (header CTA & most "Book your class" CTAs):**
```
inline-flex items-center justify-center min-h-11 px-4 py-3 bg-[#3E4939] text-white font-lato text-[13px] font-bold tracking-[0.05em] uppercase whitespace-nowrap rounded-[15px_0_15px_0] hover:bg-[#536149] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]
```
(header adds `hidden md:inline-flex` instead of `inline-flex`). Text: "Book your class" (CSS uppercases).

**Large leaf CTA with icons (Home schedule):**
```
group inline-flex items-center gap-4 bg-[#3E4939] text-white font-lato font-bold text-[12px] md:text-[13px] uppercase tracking-[0.15em] py-5 px-10 rounded-[18px_0_18px_0] hover:bg-[#2c3329] hover:shadow-2xl hover:scale-[1.02] transition-all duration-500
```
children: clock svg (20px, `group-hover:rotate-12 transition-transform duration-300`) + "Book your class" + arrow-right svg 16px (`group-hover:translate-x-1 transition-transform duration-300`, path `M5 12h14M12 5l7 7-7 7`, stroke-width 2).

**Instagram leaf CTA:** `inline-flex items-center gap-3 bg-[#3E4939] text-white font-bold text-[12px] md:text-[13px] uppercase tracking-[0.12em] py-4 px-8 rounded-[15px_0_15px_0] hover:bg-[#2c3329] hover:shadow-lg transition-all duration-300`

**Round arrow link** (“↗” in circle): `w-12 h-12 rounded-full bg-[#F5F3EE] group-hover:bg-[#3E4939] group-hover:shadow-xl flex items-center justify-center transition-all duration-500 cursor-pointer group-hover:scale-110` with svg `<path d="M7 17L17 7M17 7H7M17 7V17" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` class `text-[#3E4939] group-hover:text-white transition-colors duration-300`.

**Social circle (light bg):** `w-11 h-11 rounded-full bg-[#F5F3EE] flex items-center justify-center text-[#3E4939] hover:bg-[#3E4939] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]` — lucide `Instagram`, `Facebook`, `Youtube`, `Linkedin` size 18. Order: Instagram, Facebook, YouTube, LinkedIn. `target="_blank" rel="noopener noreferrer"`.
**Social circle (dark bg):** drawer `bg-white/20 … hover:bg-white/30 … focus-visible:outline-white text-white`; footer `bg-white/15 … hover:bg-white/25`.

### 2.2 Eyebrow + heading patterns
- **Eyebrow A (line left, gold, semibold 11px)** — Founder: `<div class="inline-flex items-center gap-2 mb-6"><span class="w-8 h-[2px] bg-gradient-to-r from-transparent to-[#B8A47E]"></span><span class="text-[#AEA17E] font-lato text-[11px] uppercase tracking-[0.2em] font-semibold">Meet the Founder</span></div>`
- **Eyebrow B (centered, lines both sides)** — Schedule: `<div class="inline-flex items-center gap-3 mb-6"><span class="w-10 h-[1.5px] bg-gradient-to-r from-transparent to-[#B8A47E]"></span><p class="font-lato text-[#B8A47E] text-[11px] md:text-[12px] uppercase tracking-[0.25em] font-semibold">Plan Your Practice</p><span class="w-10 h-[1.5px] bg-gradient-to-l from-transparent to-[#B8A47E]"></span></div>`
- **Eyebrow C (1px line, bold 12px, 0.2–0.3em)** — Contact: `<div class="inline-flex items-center gap-2 mb-4"><span class="w-8 h-[1px] bg-[#B8A47E]"></span><span class="text-[#B8A47E] font-lato text-[12px] uppercase tracking-[0.2em] font-bold">Get In Touch</span></div>`; Authentic: `inline-flex items-center gap-3 mb-8` + `w-10 h-[1px] bg-[#B8A47E]` + `text-[#B8A47E] font-lato text-[12px] uppercase tracking-[0.3em] font-bold`.
- **Section H2 (Edensor display):** `font-family-edensor text-[#3E4939] font-bold text-[36px] md:text-[48px] lg:text-[56px] uppercase tracking-wide leading-[1]` (variants: `mb-3 leading-[1.1]` founder; `text-center mb-8` testimonials).
- **Sub-label under H2:** `font-lato text-[#7A8B6E] text-[14px] md:text-[16px] leading-[1.5em] mb-8 uppercase tracking-[0.15em] font-semibold`.
- **Body copy:** `text-[16px] md:text-[17px] text-[#5A6655] leading-[1.75em]` (or `leading-[1.8]`, `leading-relaxed`).

### 2.3 Leaf-shaped image corners
Founder / About images: `rounded-tl-[96px] md:rounded-tl-[192px] rounded-br-[48px] md:rounded-br-[96px]` with an offset gradient plate behind: `absolute inset-0 bg-gradient-to-br from-[#B8A47E]/20 to-[#7A8B6E]/10 <same radii> -translate-x-3 -translate-y-3 group-hover:translate-x-0 group-hover:translate-y-0 transition-all duration-700 z-0`.

### 2.4 Decorative lotus SVG (reused many places)
```html
<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M50 20C50 20 55 35 50 50C45 35 50 20 50 20Z" fill="#3E4939"/>
<path d="M50 50C50 50 35 45 30 30C45 35 50 50 50 50Z" fill="#3E4939"/>
<path d="M50 50C50 50 65 45 70 30C55 35 50 50 50 50Z" fill="#3E4939"/>
<path d="M50 50C50 50 25 55 15 45C30 50 50 50 50 50Z" fill="#3E4939"/>
<path d="M50 50C50 50 75 55 85 45C70 50 50 50 50 50Z" fill="#3E4939"/>
<circle cx="50" cy="50" r="8" fill="#AEA17E" opacity="0.4"/>  <!-- circle omitted in some instances; fill colour varies: #3E4939 / white -->
</svg>
```
Variant "big lotus" (schedule): paths `M50 15C50 15 56 32 50 50C44 32 50 15 50 15Z`, `M50 50C50 50 32 44 26 26C44 32 50 50 50 50Z`, `M50 50C50 50 68 44 74 26C56 32 50 50 50 50Z`, `M50 50C50 50 20 58 8 46C26 52 50 50 50 50Z`, `M50 50C50 50 80 58 92 46C74 52 50 50 50 50Z`, + `<circle cx="50" cy="50" r="10" fill="#B8A47E" opacity="0.5"/>` + `<circle cx="50" cy="50" r="16" stroke="#3E4939" stroke-width="0.5" opacity="0.3"/>`.
Variant "3-petal" (authentic, sage): `M50 15C50 15 58 35 50 55C42 35 50 15 50 15Z`, `M50 55C50 55 30 48 22 28C38 38 50 55 50 55Z`, `M50 55C50 55 70 48 78 28C62 38 50 55 50 55Z` fill `#7A8B6E` + circle cx50 cy55 r10 `#B8A47E` op .4.
Concentric rings: `<svg viewBox="0 0 200 200" class="w-full h-full">` 4 circles cx/cy 100, r 90/70/50/30, stroke `#3E4939` 0.5, fill none.
Blob (contact): `<svg viewBox="0 0 200 200"><path fill="#3E4939" d="M44.5,-76.3C57.9,-68.5,69.1,-56.6,77.3,-42.8C85.5,-29,90.7,-13.3,89.5,1.7C88.3,16.7,80.7,30.9,71.2,43.5C61.7,56.1,50.3,67.1,36.9,74.2C23.5,81.3,8.1,84.5,-6.7,83.1C-21.5,81.7,-35.7,75.7,-48.2,67.1C-60.7,58.5,-71.5,47.3,-78.3,33.9C-85.1,20.5,-88,5,-85.9,-9.3C-83.8,-23.6,-76.7,-36.7,-66.5,-47.5C-56.3,-58.3,-43,-66.8,-29.2,-74.3C-15.4,-81.8,-1.1,-88.3,12.8,-87.5C26.7,-86.7,31.1,-84.1,44.5,-76.3Z" transform="translate(100 100)"/></svg>`
Instagram glyph (non-lucide, stroke icon): `<svg viewBox="0 0 24 24" fill="none" stroke="white|currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`.
Check glyph: `<path d="M20 6L9 17L4 12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`.

---

## 3. Header (all public pages)

```html
<header class="fixed top-0 left-0 right-0 z-50 h-14 md:h-20 bg-[#F5F3EE]"
  style="background-image:url('/images/header-background-4e5982.png');background-size:100% 100%;background-repeat:no-repeat;background-position:center center">
 <div class="max-w-full mx-0 px-4 md:px-10 h-full flex items-center justify-between">
  <div class="flex items-center"><a href="/"><img alt="Yog Sakshi Studio" class="w-28 h-12 md:w-[160px] md:h-[55px] object-contain" src="/images/header_logo2.png"></a></div>
  <nav class="hidden lg:flex items-center gap-4 xl:gap-6 whitespace-nowrap">
    <!-- Home: bare link, no mega card -->
    <a class="relative flex items-center py-6 font-lato text-[13px] font-bold text-[#3E4939] tracking-[0.05em] uppercase leading-[1.385em] group" href="/">Home<span class="absolute bottom-0 right-0 w-0 h-[1px] bg-[#3E4939] transition-all duration-300 group-hover:w-full group-hover:left-0 group-hover:right-auto"></span></a>
    <!-- ×6 items with mega card: About Us(/about), Classes(/classes), Pricing(/classes#pricing-plans), Blog(/blog), Contact Us(/contact-us), FAQs(/faqs) -->
    <div class="relative">
      <a class="(same nav link classes)" href="/about">About Us<span class="(same underline)"></span></a>
      <div inert class="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-[300px] whitespace-normal transition-all duration-300 ease-out opacity-0 translate-y-2 pointer-events-none">
        <div class="flex justify-center"><div class="w-3 h-3 bg-white rotate-45 border-l border-t border-[#E8E4DC] -mb-1.5 z-10 relative"></div></div>
        <div class="bg-white rounded-2xl shadow-[0_15px_40px_rgba(62,73,57,0.12)] border border-[#E8E4DC] overflow-hidden">
          <div class="h-[3px] bg-gradient-to-r from-[#B8A47E] via-[#D4C5A0] to-[#B8A47E]"></div>
          <div class="p-5">
            <h4 class="font-family-edensor text-[#3E4939] text-[20px] mb-2">About Us</h4>
            <p class="font-lato text-[#5A6655] text-[13px] leading-[1.6] mb-4">{description}</p>
            <div class="space-y-2"> <!-- ×3 chips -->
              <div class="flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full bg-[#B8A47E] shrink-0"></span><span class="font-lato text-[12px] text-[#3E4939] font-semibold uppercase tracking-wider">Certified Yoga Trainer</span></div>
            </div>
            <a class="mt-4 inline-flex items-center gap-1.5 font-lato text-[11px] font-bold text-[#B8A47E] uppercase tracking-widest hover:text-[#3E4939] transition-colors" href="/about">Explore →</a>
          </div></div></div></div>
  </nav>
  <div class="flex items-center gap-4">
    <a class="hidden md:inline-flex items-center justify-center min-h-11 px-4 py-3 bg-[#3E4939] text-white font-lato text-[13px] font-bold tracking-[0.05em] uppercase whitespace-nowrap rounded-[15px_0_15px_0] hover:bg-[#536149] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]" href="/checkout">Book your class</a>
    <button aria-label="Menu" aria-expanded="false" aria-controls="studio-menu" class="flex lg:hidden flex-col justify-center gap-[5px] w-11 h-11 relative z-50 cursor-pointer">
      <span class="block h-[1px] bg-[#3E4939] transition-all duration-300 "></span>
      <span class="block h-[1px] bg-[#3E4939] transition-all duration-300 "></span>
    </button>
  </div></div></header>
```
- Mega-card open state (mouseenter on the `div.relative` wrapper; close on mouseleave; also focus-within): wrapper classes switch `opacity-0 translate-y-2 pointer-events-none` → `opacity-100 translate-y-0 pointer-events-auto` and `inert` removed. Text of nav items: "Home", "About Us", "Classes", "Pricing", "Blog", "Contact Us", "FAQs" (mixed case in markup, uppercased by CSS). Mega-card copy & chips: see research.md (chip text is mixed-case in markup e.g. "Certified Yoga Trainer", "14+ Years Experience", "Holistic Wellness Coach", "Live on Zoom", "4 Daily Batch Slots", "Personalized Corrections", "20 Classes a Month", "Live on Zoom", "3 and 6 Month Bonuses", "Yoga Tips & Techniques", "Wellness Insights", "Mindful Living Guides", "WhatsApp Support", "Quick Response Time", "DM on Instagram", "Class Schedules", "Pricing & Plans", "Booking Process").
- Hamburger open state: span1 gets ` rotate-45 translate-y-[6px]`, span2 gets ` -rotate-45 -translate-y-0` (note leading space in class template); `aria-expanded="true"`.
- Underline hover: span grows from right (w-0 right-0) to full width anchored left.

## 4. Mobile drawer `#studio-menu` (shown < lg)

```html
<div id="studio-menu" inert class="fixed lg:hidden top-0 right-0 w-full md:w-[450px] h-full overflow-y-auto bg-[#3E4939] z-60 transition-transform duration-500 ease-in-out transform translate-x-full">  <!-- open: translate-x-0, no inert -->
 <div class="absolute inset-0 z-0"><img alt="Menu Background" class="w-full h-full object-cover" src="/images/imgi_33_Side-area-bacg-img-2.jpg"><div class="absolute inset-0 bg-[#3E4939]/90 mix-blend-multiply"></div></div>
 <div class="relative z-10 min-h-full flex flex-col items-center justify-center text-center px-8 py-20 md:px-12 text-white">
  <button aria-label="Close menu" class="absolute top-8 right-8 w-11 h-11 flex items-center justify-center text-white hover:text-gray-300 transition-colors"><!-- lucide X size 24 --></button>
  <div class="mb-8 md:mb-12"><img alt="Yog Sakshi Studio" class="w-40 h-30 object-contain opacity-80" src="/images/sidebar_logo.png"></div>
  <nav class="flex flex-col gap-6 mb-12 lg:hidden">
    <a class="font-lato text-[16px] font-bold uppercase tracking-[0.08em] text-white" href="/">Home</a>  <!-- + About Us, Classes, Pricing(/classes#pricing-plans), Blog, Contact Us, FAQs -->
    <a class="inline-flex items-center justify-center min-h-11 px-5 py-3 bg-[#CBBB8E] text-[#3E4939] font-lato text-[14px] font-bold uppercase tracking-[0.08em] rounded-[15px_0_15px_0]" href="/checkout">Book your class</a>
  </nav>
  <h2 class="font-family-edensor text-4xl md:text-5xl leading-tight mb-8 md:mb-12">YOGA,<br>PRANAYAMA &amp;<br>MEDITATION</h2>
  <div class="font-lato text-sm md:text-base space-y-2 mb-12 text-gray-200">
    <p><a href="https://www.instagram.com/yog_sakshi/">@yog_sakshi</a></p><p>+91 78937 51525</p><p>yogsakshi26@gmail.com</p></div>
  <div class="flex gap-4"> <!-- 4 social circles, dark variant bg-white/20 hover:bg-white/30 focus-visible:outline-white --> </div>
 </div></div>
```
Clicking any link closes the drawer. No backdrop.

## 5. Footer (all public pages)

Two stacked blocks, both with inline style `background-image:url('/images/footer-background.png');background-size:cover;background-repeat:no-repeat;background-position:center center;background-color:rgb(62,73,57)`.
```html
<footer class="w-full">
 <div class="relative py-12 md:py-24 px-0" style="(bg above)">
  <div class="border-t border-[#A7ABA5] pt-12 md:pt-24"><div class="max-w-[90%] mx-auto">
   <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-16 lg:gap-32">
    <div class="col-span-1 sm:col-span-2 lg:col-span-1">
      <h3 class="font-lato text-white font-bold text-[17px] md:text-[19px] tracking-[0.05em] uppercase leading-[1.368] mb-6 md:mb-12">Questions?</h3>
      <a href="/contact-us#enquiry" class="relative flex items-center justify-between gap-4 w-full max-w-[600px] min-h-[41px] border-b border-[#A7ABA5] font-lato text-white text-[14px] md:text-[15px] leading-[1.4] px-1 py-2 hover:border-white transition-colors"><span class="opacity-80">Send us a message</span><img alt="" class="shrink-0 w-[40px] h-[15px] md:w-[52px] md:h-[19px]" src="/images/newsletter-arrow.svg"></a></div>
    <div><h3 class="font-lato text-white font-bold text-[15px] tracking-[0.05em] uppercase leading-[1.4] mb-4">Studio</h3>
      <ul class="space-y-3 md:space-y-4"><li><a href="/classes" class="font-lato text-white text-[14px] md:text-[15px] leading-[1.667] hover:opacity-80 transition-opacity">Online Group Yoga</a></li>
      <!-- Class Timings (IST) → /classes ; Pricing Plans → /classes ; About Sakshi → /about --></ul></div>
    <div><h3 (same)>Connect</h3><ul class="space-y-3 md:space-y-4"> Instagram / Facebook / YouTube / LinkedIn (external, target=_blank) </ul></div>
    <div><h3 (same)>Contact</h3><ul class="space-y-4 md:space-y-8"><li><a href="tel:+917893751525" …>+91 78937 51525</a></li><li><a href="mailto:yogsakshi26@gmail.com" …>yogsakshi26@gmail.com</a></li></ul></div>
   </div></div></div></div>
 <div class="relative py-8 md:py-16 px-0" style="(bg above)"><div class="max-w-[90%] mx-auto">
   <div class="flex flex-col md:flex-row items-center md:justify-between gap-6 md:gap-0">
    <div class="w-full md:w-[30%]"><img alt="Yog Sakshi Studio" class="w-full h-auto object-contain" src="/images/sidebar_logo.png"></div>
    <div class="flex flex-col items-center md:items-end gap-4 md:gap-6">
      <div class="flex gap-4"><!-- 4 social circles: bg-white/15 hover:bg-white/25 text-white focus-visible:outline-white --></div>
      <div class="w-[100px] md:w-[123px] h-[1px] bg-[#A7ABA5]"></div>
      <div class="font-lato text-white text-[13px] md:text-[15px] leading-[1.667] text-center md:text-right"><span>© 2026 </span><a href="/" class="hover:opacity-80 transition-opacity">Yog Sakshi</a><span>, All Rights Reserved</span></div>
 </div></div></div></div></footer>
```
(Year = `new Date().getFullYear()`.)

## 6. Popup banner (global, from `/api/popup-banner`)
Native `<dialog>` opened with `showModal()`, rendered by the app shell on public routes only. Shows when `enabled && (desktopImage||mobileImage)` and (if `showWith==="offer"`) an active pricing offer exists. Frequency cap: once per 24h per banner version, localStorage keys `yogsakshi.navratri.lastShown` (timestamp) and `yogsakshi.navratri.version` (`${updatedAt ?? 'image:'+img}|offer:${hasOffer}`). While open: `document.body.style.overflow='hidden'`; restores focus on close; Esc and backdrop click close; Tab focus trap between first/last `button, a[href]`.
```html
<dialog aria-labelledby="site-popup-title" class="m-auto w-[calc(100%_-_32px)] max-w-[640px] max-h-[calc(100dvh_-_32px)] overflow-y-auto p-0 border-0 rounded-[24px] bg-[#F5F3EE] text-[#3E4939] shadow-[0_24px_80px_rgba(0,0,0,0.3)] backdrop:bg-[#1D261B]/65">
  <h2 id="site-popup-title" class="sr-only">{altText || "Special offer"}</h2>
  <div class="relative">
    <button type="button" aria-label="Close offer" class="absolute right-3 top-3 z-10 w-11 h-11 flex items-center justify-center rounded-full bg-[#F5F3EE] text-[#3E4939] shadow-[0_2px_8px_rgba(0,0,0,0.2)] hover:bg-[#E8E4DC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E4939]"><!-- lucide X size 24 strokeWidth 1.5 --></button>
    <!-- if linkUrl: wrap picture in link (internal path → <button type=button> that navigates; external → <a target=_blank>) with class "block w-full p-0 border-0 bg-transparent cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#3E4939]" -->
    <picture><source media="(max-width: 639px)" srcset="{mobileImage}"><img src="{desktopImage||mobileImage}" alt="{altText}" decoding="async" class="block w-full h-auto object-contain max-h-[calc(100dvh_-_128px)]"></picture>
    <!-- img uses max-h-[calc(100dvh_-_32px)] when there is no button -->
  </div>
  <!-- if linkUrl && buttonText: -->
  <div class="px-6 pb-5 pt-4 sm:px-12 sm:pb-7">
    <(link) class="w-full min-h-11 py-3 sm:py-4 flex items-center justify-center gap-4 rounded-full bg-[#3E4939] text-white font-lato text-[13px] sm:text-[17px] font-bold uppercase tracking-widest hover:bg-[#2C3329] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]">{buttonText} <!-- lucide ArrowRight size 22 strokeWidth 1.5 --></(link)>
  </div>
</dialog>
```
Currently `enabled:false` → nothing renders.

## 7. OfferStrip (image strip, shown only when an offer is active and its strip has an image)
**Public shape:** `/api/site-content` → `pricing.offer` is present ONLY while an offer is active: `pricing.offer = { label, headline, plans:[{planId, extraMonths, oldPricePaise|null}] (3 items, 1/3/6 order), agreedExtraMonths, strip: {desktopImage, mobileImage, alt, linkUrl} | null }` (NOTE: research.md called it `offers`; the live key is `pricing.offer`). Admin-side stored shape (`/api/pricing-offers`) is `{ bestValueLabel, plans:[{planId, amountPaise, highlight}], bonuses, offer:{ active, name, label, headline, plans, agreedExtraMonths, strip:{desktopImage, desktopImagePublicId, mobileImage, mobileImagePublicId, alt, linkUrl} } }`; server validation: offer can only be switched on when it gives free months or shows an old price; strip needs alt text if it has an image; strip link must start with `/` or `https://`.
```html
<div data-testid="offer-strip" class="{className prop}">
  [link wrapper same as popup if linkUrl is "/path" or https URL: class "block w-full p-0 border-0 bg-transparent cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#3E4939]"]
  <picture><source media="(max-width: 639px)" srcset="{mobileImage (only when both exist)}"><img src="{desktopImage||mobileImage}" alt="{alt}" decoding="async" class="block w-full h-auto"></picture>
</div>
```
Placements: Home → very top of `<main>` with className `pt-20 bg-[#F5F3EE]` (and the hero then drops its own `pt-20`); Classes → inside hero text column, className `mb-6 md:mb-8`; Checkout → inside `<div class="pt-20">` before the hero, className `relative z-10`. Renders `null` when no offer/image (current state).
