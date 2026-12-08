# Yog Sakshi — Design Spec: Mobile (375 × 812) behaviour & verification

Source: live site in a 375×812 emulated viewport (Android UA, touch), captured 2026-11-26.
All markup/classes are already in 01–04 specs (they include the responsive prefixes). This file documents **what actually renders at 375px** — use it as the acceptance reference when testing the clone at mobile width. Geometry = `[x,y w×h]` in CSS px, y is page-absolute; font sizes are computed.

Global facts at 375px:
- `document.documentElement.scrollWidth === 375` on every page checked (no horizontal page overflow — decorative images overflow but sections have `overflow-hidden` / `overflow-x-clip`, and `body{overflow-x:hidden}`). The clone must also have zero horizontal page scroll.
- Header `h-14` (56px), fixed, bg image stretched. Logo `[16,4 112×48]`. "Book your class" header button hidden (`hidden md:inline-flex`). Hamburger `[315,6 44×44]` — two 1px olive lines, `gap-[5px]`, width = button width (44px).
- Body text default system-ui; Edensor for display.

---

## MB.1 Header + hamburger drawer
Markup: 01-global §3/§4 (+ corrections in 11-misc §M.9: close label "Close Menu", X strokeWidth 1).

Open sequence: click hamburger → `aria-expanded="true"`, spans morph to an X (`rotate-45 translate-y-[6px]` / `-rotate-45 -translate-y-0`, 300ms) — but the drawer immediately covers it. Drawer `#studio-menu` class swaps `translate-x-full` → `translate-x-0`; `inert` removed, `aria-hidden="false"`. Transition: `transition-transform duration-500 ease-in-out` (computed `0.5s cubic-bezier(0.4,0,0.2,1)`), slides in from the right edge. z-index 60 (header 50). Width 100% on mobile (`md:w-[450px]`).

Rendered composition at 375 (drawer scrolls internally, `overflow-y-auto`, scrollHeight 1076 > 812):
| element | geometry | notes |
|---|---|---|
| bg image `/images/imgi_33_Side-area-bacg-img-2.jpg` | `[0,0 375×812]` `object-cover` | overlaid by `bg-[#3E4939]/90 mix-blend-multiply` → very dark olive/near-black with faint light ginkgo-leaf line art visible lower right |
| close button (X, 24px icon) | `[299,32 44×44]` | `absolute top-8 right-8`, white |
| sidebar logo `/images/sidebar_logo.png` | `[108,80 160×120]` | `w-40 h-30 opacity-80` (white "yog SAKSHI STUDIO" logo) |
| nav links ×7 | x 91, w 192, h 24, y 232/280/328/376/424/472/520 | 16px bold uppercase, tracking .08em, white, centered; 24px gaps (`gap-6`) |
| "Book your class" | `[91,568 192×45]` | bg `#CBBB8E`, text `#3E4939` 14px bold, leaf corners `rounded-[15px_0_15px_0]`, stretched to nav width (flex-col) |
| h2 "YOGA, / PRANAYAMA & / MEDITATION" | `[77,661 222×135]` 36px Edensor | 3 lines via `<br>` |
| contact lines | y 828/856/884, 14px, `text-gray-200` | "@yog_sakshi" (link), "+91 78937 51525", "yogsakshi26@gmail.com" (plain text, not links) |
| 4 social circles | y 952, 44×44 at x 76/136/196/256 | `bg-white/20`, 18px lucide icons |
Body does **not** get scroll-locked (body overflow stays `hidden auto` from `overflow-x:hidden`); no backdrop. Close via X, any link, logo, or resizing ≥1024px. No Esc.

## MB.2 Home hero (mobile layout block `md:hidden flex flex-col pb-10`)
Section `[0,0 375×600]`, `pt-20`.
- h1 centered, `text-[15vw]` = **56.25px**, two lines "YOG SAKSHI" `[20,104 335×52]` / "STUDIO" `[20,156 335×52]`, leading .92.
- byline "BY SAKSHI DUBEY" `[20,220]` 11px gold `#AEA17E`, tracking .25em.
- flower-bg-1 `[0,187 120×129]` opacity .15 behind title left.
- image block `mx-4` → `[16,260 343×300]` warm grey `#D5D0C8`, `/images/yoga-hero-white.png` `object-contain` (camel pose).
- Badge 1 "100k+ / Followers" top-right: `absolute -top-4 right-4` → text at `[295,246]`; value 12px Edensor, label 9px.
- Badge 2 "14+ / Years Experience" bottom-left: `absolute -bottom-4 left-4` → text at `[85,531]`.
- Both badges float (`animate-float-slow`). No parallax on mobile.

## MB.3 Practice cards
Section `[0,600 375×537]` `py-12`. Grid **2×2** (`grid-cols-2 gap-4`) inside `max-w-[95%]` (356px): cards 170px wide at x 9 / 196; row 1 y 648, row 2 y 863.
- Icon mask box 64×64 (`w-16 h-16`) in 80×80 wrapper; h3 15px bold uppercase (2-line wrap for "PRANAYAMA & BREATH", "MOBILITY & FLEXIBILITY", "GUIDED RELAXATION"); description 16px (`leading-[1.667em]`), 2–3 lines.
- Decorative `/images/yoga-class-image-2.png` `[-20,590 140w]` top-left and `yoga-class-image-1.png` `[255,590 140w]` top-right at opacity .2 (clipped by section).

## MB.4 Founder
Section `[0,1137 375×1103]` `py-12`. Stacked: image first (`/images/sakshi.JPG` `[9,1185 356×238]`, leaf corners tl 96px / br 48px, offset gradient plate, check badge bottom-right), then text column `px-4`: eyebrow 11px `[65,1520]`, h2 "SAKSHI DUBEY" 36px, sub 14px, 3 paragraphs 16px (quote paragraph with gold left border), 4 social circles 44px at y 2045, "Read Full Story" link 12px with 40px round arrow at y 2129. `/images/b-1.png` 150px at bottom-right, opacity .2.

## MB.5 Stats band
Section `[0,2241 375×520]` bg `#3E4939`, `py-16`. Grid **2×2** (`grid-cols-2 gap-8`) in `max-w-[90%]`: columns at x 19 / 204, width 153. Value h3 **36px** Edensor `#F5F3EE` (`text-4xl`), label **14px** `#AEA17E` uppercase tracking .15em — "SATISFIED CLIENTS", "CERTIFIED INSTRUCTORS", "YEARS OF EXPERIENCE" wrap to 2 lines; "ACTIVE MEMBERS" 1 line. Row 1 values y 2377, row 2 y 2589. Static numbers.

## MB.6 Testimonials (Home + Classes)
Section height **2339px** at 375 (`py-16`). h2 "TESTIMONIALS" 36px centered. **Single column, all 3 cards of the current page stacked** (no carousel/swipe on mobile): cards x 33 w 308 (`px-6` inside `max-w-[95%]`), quote mark 64px, text 17px, author 13px bold uppercase, city 13px sage. Pager row at bottom: "← PREVIOUS" `[50 123×36]`, "1 / 8" 12px, "NEXT →" `[236 89×36]`; "See more feedback on Instagram" below. b-2.png top-left 150px, b-3.png bottom-right 120px (opacity .2). Prev/Next does not scroll the page.

## MB.7 Authentic practice
Section `[0,5100 375×1114]` bg `#F6F4EF`, `py-20`. Image `/images/img.png` first `[24,5180 327×224]`, then eyebrow "AUTHENTIC PRACTICE" 12px, quote (Edensor) + "— BHAGAVAD GITA" 14px, two body paragraphs 16px (narrower, indented by decorative layout ~x 57–93). Flowers 150px top-left / 200px bottom-right.

## MB.8 Home class schedule
Section `[0,6214 375×1118]` `py-16`.
- Header row (`hidden md:grid`) is hidden. Eyebrow "PLAN YOUR PRACTICE" 11px, h2 "CLASS SCHEDULE" 36px.
- Each block (Morning / Evening) is a 2-col grid: row 1 spans both cols = h3 22px (`[9,6459 356]`) + 52px avatar `/images/yog_sakshi.jpg` + "INSTRUCTOR" 11px gold / "Yog Sakshi" 15px bold.
- Row 2: left col (x 9, w 178) mobile label "TIME" 10px gold, then each slot "6:00 - 7:00 AM IST" 16px + info 12px sage (gold dots); right col (x 188) label "DAY" 10px sage, "Mon - Fri" 16px repeated per batch, and a **40px round ↗ link** (`md:hidden`) at far right `[326 40×40]` → `/classes`.
- No horizontal scroll. CTA "Book your class" (large leaf, clock + arrow icons) `[41,7207 293×60]` 12px.

## MB.9 ContactSection / Instagram / Footer (Home)
- ContactSection `[0,7331 375×680]`: eyebrow 12px, h2 40px "Let's Start Your" + gold-ish "Yoga Journey" line, para 16px, two full-width contact cards (356×74: Email Us / Call Us, 11px label + 14px value), CTA "Book your class" `[42 290×52]` 13px. Image/blob block hidden or below per 02 spec.
- Instagram `[0,8011 375×1076]`: "INSTA/GRAM" 48px centered two lines, "FOLLOW OUR JOURNEY" 14px, "@yog_sakshi" pill, **2-column grid** of square posts 172×172 (gap ~13px), "VIEW POST" overlay is hover-only (`opacity-0`) → invisible on touch. CTA below.
- Footer total height ≈1108px. Columns stack single-column at x 19 (`max-w-[90%]`): "QUESTIONS?" 17px + "Send us a message" row with 40×15 arrow; "STUDIO" (15px h3) 4 links 14px (`space-y-3`); "CONNECT" 4 links; "CONTACT" 2 links (`space-y-4`). Bottom block: sidebar logo full width `[19 338×145]`, 4 social circles centered (y ≈10065), 100px rule, "© 2026 Yog Sakshi, All Rights Reserved" 13px centered.

## MB.10 Classes hero (13.1)
- Section `pt-24 pb-16 text-center overflow-hidden`, h1 "CLASSES" **72px** Edensor `[46,96 283×118]` (giant title + sparkle).
- Slideshow card `[17,255 ~341×884]` (`min-h-[680px]`, `rounded-[28px]`), image fills card behind a dark overlay; content left-aligned inside with ~24px padding (x 41):
  - pill "LIVE ONLINE YOGA · ZOOM" (11px) then pill "Led by Certified instructor, 14+ years" stacked (`flex-col` < sm);
  - gold pill "ONLINE GROUP YOGA · MON TO FRI" 11px;
  - h2 "Your Daily Yoga Practice, Guided Live" **34px** white Edensor (3 lines);
  - para 14px white/80;
  - "BOOK YOUR CLASS ›" gold leaf button `[41 228×48]` 13px; "View pricing plans" underlined link below (stacked);
  - shield + "Small batches · Live posture corrections" 13px;
  - fact chips wrap: "60-minute sessions" + "4 batches a day" (row), "20 classes a month", "Diet plan on 3 and 6 month plans" — 12px, dark translucent pills;
  - controls at bottom: 5 dot buttons (44×44 hit areas, active dot is a wider white pill) on one row, then Pause / Previous / Next (44×44) on the next row.
- Flowers: flower-bg-1 150px top-left, flower-bg-2 150px bottom-right.

## MB.11 Classes weekly schedule table (13.3) — horizontal scroll
- Section `py-16 bg-[#F9F9F9]`, h2 "WEEKLY CLASS SCHEDULE" 36px (2 lines), sub 16px.
- Scroll container: `<div role="region" tabindex="0" aria-label="Weekly class schedule; scroll horizontally to see all days" class="overflow-x-auto focus-visible:outline-2 focus-visible:outline-[#3E4939]">` → clientWidth **343**, scrollWidth **1100**.
- Table `w-full min-w-[1100px] border border-[#E5E5E5] bg-[#F4F4F0] table-fixed` → 8 equal columns of ≈137px (Time (IST), Monday…Sunday). **No sticky first column**, no scroll-snap, no shadows/fade hints; native touch swipe only. Header cells `p-4 text-sm font-medium text-[#666666]`.
- Hint paragraph shown at ALL widths (not md:hidden): `<p class="mt-4 text-center text-[#7A8B6E] text-sm">On smaller screens, swipe across the schedule to see all days.</p>`.
- Page itself does not overflow horizontally.

## MB.12 Pricing cards (13.4)
- Section `#pricing-plans` (`py-20`, `max-w-[92%]` → 345px content at x 15). h2 "Practice yoga from the comfort of your home" **26px** Lato bold.
- Stacking order (single column): intro → badge → `<dl>` class details card `[15,4680 345×380]` → 1 Month card `[15,5100 345×286]` → 3 Month `[15,5410 345×337]` → 6 Month (BEST VALUE, highlighted) `[15,5771 345×355]` → Bonuses card `[15,6150 345×374]` → footnote 12px. Gaps 24px (`gap-6`).
- Prices Edensor **48px** (`md:text-[56px]`). Cards `p-7`, `rounded-[28px]`.

## MB.13 Checkout
- Hero area (`pt-20` wrapper, cream `#F5F3EE` panel `h-[750px] rounded-b-[60px]` behind): eyebrow "START YOUR JOURNEY" 13px gold tracking, h2 "BOOK" / "A CLASS" **48px** Edensor (left-aligned, x 9), italic para 16px with left gold border, "BOOK YOUR CLASS" dark leaf button `[9,411 210×52]`.
- Hero image `/images/book.png` `[33,559 308×380]` below text, with the 6 feature badges floating around it in two columns (left x≈62, right x≈283–300) at y≈530/564, 708/733, 934 — white rounded cards with icon circle, title 12px bold + subtitle 10px ("Live Interactive / Sessions", "Group Yoga / Live Batches", "Community / Access", "Expert / Instructors", "Flexible / Scheduling", "Affordable / Packages").
- `#your-details` wrapper `max-w-6xl px-4 pt-32 pb-20` starts y≈975; "BACK TO HOME" link 14px at `[16,1135]`.
- Grid `grid-cols-1 lg:grid-cols-12 gap-12`: left panel (`lg:col-span-5 pt-8`, 343×544: BEGIN YOUR journey copy, pay-agreed link, +2k trust, quote) **above** the form card.
- Form card `bg-white rounded-[32px] p-8 md:p-12 …` 343px wide → inner form **277px** (`space-y-10`). Field grid `grid-cols-1 md:grid-cols-2 gap-6` → single column. Inputs 277×58, 16px text (prevents iOS zoom).
- Radio pills (visually hidden radios, label chips 42px tall): Gender "Female"/"Male" side by side (`flex gap-3`); Batch time `flex flex-wrap gap-2` → **2×2** (6:00 AM, 7:00 AM / 8:30 AM, 6:30 PM, ~89px each); Practiced before Yes/No in a row; Surya Namaskar Yes/No/Very Little in one row (`flex-wrap gap-3`). Health checkboxes `flex flex-wrap gap-2` chips wrap.
- Submit "CONFIRM BOOKING" full form width 277×61.
- Page total height ≈ 4680px (+ footer).

## MB.14 Test checklist for the clone (375×812)
1. No horizontal page scroll on `/`, `/about`, `/classes`, `/checkout`, `/terms`, `/contact-us`, `/faqs`, `/blog`.
2. Hamburger opens full-width drawer sliding from right in 500ms; X / link / logo closes; page behind still scrollable.
3. Home hero title 15vw (56px at 375), image block 300px tall with two floating badges.
4. Practice cards & stats are 2×2; testimonials stack 3 cards + pager.
5. Classes schedule table scrolls inside its own region (1100px wide), header row not sticky.
6. Pricing: 4 cards single column, prices 48px.
7. Checkout: form single column, batch pills wrap 2×2, inputs 58px tall.
