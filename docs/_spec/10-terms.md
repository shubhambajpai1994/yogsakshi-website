# Yog Sakshi — Design Spec: TERMS `/terms`

Source: live DOM + `/assets/Terms-D9j7Q1hT.js` + `/assets/RenderMarks-BR_xbQsy.js`, captured 2026-11-26. Class strings verbatim; `class` → `className`.

---

## 14. TERMS `/terms`

`document.title` "Terms and Conditions | Yog Sakshi"; meta description "Booking terms for Yog Sakshi online group yoga classes: no refunds, no plan holds or extensions, no transfers, and booking emails." (see 11-misc §M.6 for full head).
No framer-motion, no ContactSection / Instagram / Testimonials on this page — just the content block, then footer.
Lucide icon: `Sparkles` size 28 strokeWidth 1.5. Everything else is text/emoji.

### 14.1 Full markup
```html
<div class="w-full bg-[#FAFAF9] min-h-screen relative overflow-hidden">
 <div class="absolute top-0 right-0 w-[200px] md:w-[500px] opacity-15 pointer-events-none z-0"><img src="/images/flower-bg-2.png" alt="" class="w-full h-auto"></div>
 <div class="absolute bottom-0 left-0 w-[200px] md:w-[400px] opacity-15 pointer-events-none z-0 rotate-180"><img src="/images/flower-bg-1.png" alt="" class="w-full h-auto"></div>

 <div class="max-w-3xl mx-auto px-4 md:px-8 pt-32 pb-20 relative z-10">
  <!-- Intro -->
  <div class="text-center mb-16">
   <div class="flex justify-center mb-4"><!-- lucide Sparkles size=28 strokeWidth=1.5 className="text-[#B8A47E]" --></div>
   <h1 class="font-family-edensor text-[#3E4939] text-[48px] md:text-[72px] leading-[1] uppercase tracking-wide mb-6">Terms &amp; <span class="text-[#B8A47E] italic">Conditions</span></h1>
   <!-- ONLY if termsUpdatedAt is set (currently NOT set → not rendered): -->
   <!-- <p class="font-lato text-[#7A8B6E] text-[14px] -mt-2 mb-6">Last updated {D Month YYYY}</p> -->
   <div class="w-20 h-[2px] bg-[#B8A47E] mx-auto mb-6"></div>
   <p class="font-lato text-[#5A6655] text-[16px] md:text-[17px] leading-relaxed max-w-xl mx-auto">At Yog Sakshi, we prioritize your transformation through discipline and consistency. To ensure fairness, commitment, and smooth operations, we have a strict <strong class="text-[#3E4939]">No Refund, No Plan Hold &amp; No Transfer</strong> policy for all our offerings.</p>
   <p class="font-lato text-[#7A8B6E] text-[14px] mt-4 italic">This applies across all online group classes, wellness coaching, and workshops.</p>
  </div>

  <div class="space-y-10">
   <!-- ×4 white section cards (data: terms.sections items) -->
   <div class="bg-white rounded-[24px] p-8 md:p-10 border border-[#E8E4DC] shadow-sm">
    <h2 class="font-family-edensor text-[#3E4939] text-[28px] md:text-[32px] mb-2 flex items-center gap-3"><span class="text-2xl">❌</span> No Refunds</h2>
    <p class="font-lato text-[#5A6655] text-[15px] leading-relaxed mb-5">Once you enroll and make a payment, no refund will be issued under any circumstances, including:</p>
    <ul class="space-y-3">
     <!-- ×N points -->
     <li class="flex items-start gap-3"><span class="w-1.5 h-1.5 rounded-full bg-[#B8A47E] mt-2.5 shrink-0"></span><span class="font-lato text-[#5A6655] text-[15px] leading-relaxed">Change of mind after purchase</span></li>
    </ul>
   </div>
   <!-- Card with NO points (Booking emails): paragraph has NO mb-5 and there is NO <ul>:
        class="font-lato text-[#5A6655] text-[15px] leading-relaxed" -->

   <!-- Dark closing card -->
   <div class="bg-[#3E4939] rounded-[24px] p-8 md:p-10 text-white">
    <h3 class="font-family-edensor text-[24px] md:text-[28px] mb-4 flex items-center gap-3"><span class="text-2xl">⚠️</span> Please read carefully before you commit</h3>
    <p class="font-lato text-white/80 text-[15px] leading-relaxed mb-6">We recommend joining only when you are ready to show up for yourself, regularly and sincerely. Your health journey deserves your full attention – and we're here to support you 100% when you're all in.</p>
    <div class="border-t border-white/20 pt-6">
     <p class="font-lato text-white/70 text-[14px] leading-relaxed">For any doubts before joining, feel free to DM <a href="https://www.instagram.com/yog_sakshi/" target="_blank" rel="noopener noreferrer" class="text-[#B8A47E] font-semibold hover:underline">@yog_sakshi</a> or email <a href="mailto:yogsakshi26@gmail.com" class="text-[#B8A47E] font-semibold hover:underline">yogsakshi26@gmail.com</a></p>
    </div>
   </div>
  </div>
 </div>
</div>
```

### 14.2 Icon/emoji block cards
- The "icons" are plain **emoji text** in `<span class="text-2xl">` (24px, line-height 2rem), not images/SVG. Exact code points (copy these, do not substitute):
  | card | emoji | code points |
  |---|---|---|
  | No Refunds | ❌ | U+274C |
  | No Plan Holds or Extensions | ⏸ | U+23F8 (**no** FE0F) |
  | No Transfers | 🔁 | U+1F501 |
  | Booking emails | ✉️ | U+2709 U+FE0F |
  | closing (dark card, `h3`) | ⚠️ | U+26A0 U+FE0F |
- JSX: `{item.icon && <><span className="text-2xl">{item.icon}</span>{' '}</>}{item.heading}` — i.e. a literal space text node between the emoji span and heading (plus `gap-3` from flex). Icon is optional (admin may blank it).
- Heading is `h2` for white cards, `h3` for the dark closing card.
- Emoji render in the system emoji font (body font stack ends with Apple/Segoe/Noto Color Emoji) — the Edensor heading font has no emoji glyphs.

### 14.3 List style
- No native bullets: `ul.space-y-3` (12px gap) of `li.flex items-start gap-3`; bullet = 6×6px gold dot `w-1.5 h-1.5 rounded-full bg-[#B8A47E] mt-2.5 shrink-0` (10px top offset aligns with first line of 15px/relaxed text).
- Text span: `font-lato text-[#5A6655] text-[15px] leading-relaxed` (font-lato is a no-op; system font — see 01-global gotcha 2).
- Paragraph above list gets ` mb-5` only when `points.length > 0` (template string: `` `font-lato text-[#5A6655] text-[15px] leading-relaxed${points.length>0?' mb-5':''}` ``).

### 14.4 Copy / data (CMS defaults — keep exact)
Page-content keys (admin-editable, `pages.terms.text`):
- `intro` (fields): `line1` "Terms &" (max 16), `line2` "Conditions" (gold italic, max 16), `paragraph` (max 400, supports `**bold**` / `*italic*` marks via RenderMarks → `<strong class="text-[#3E4939]">`), `note` (max 160; `<p>` omitted when empty).
- `sections` (type sections; limits count 4, icon 4 chars, heading 60, paragraph 500, maxPoints 10, point 200). Defaults:
  1. ❌ **No Refunds** — "Once you enroll and make a payment, no refund will be issued under any circumstances, including:" — Change of mind after purchase · Scheduling conflicts or personal commitments · Illness, travel, or emergencies · Technical issues (internet/device problems on the client's side) · Incomplete attendance or missed sessions · Lack of interest/motivation post joining · Due to pregnancy
  2. ⏸ **No Plan Holds or Extensions** — "All plans are time-bound (e.g., 1 month = 20 sessions). No plan can be paused, extended, or carried forward, even for reasons like:" — Exams, travel, or vacation · Personal/family emergencies · Health issues during the plan · Festivals or holidays · Busy work schedules or time zone conflicts
  3. 🔁 **No Transfers** — "Plans are non-transferable and meant solely for the individual who purchased them. You cannot transfer your class package to:" — A family member or friend · Another existing/new student · A later date or upcoming batch
  4. ✉️ **Booking emails** — "We send booking confirmations by email through Brevo (Sendinblue SAS), an email delivery service. Brevo receives your name, email address and booking details only to send these emails." — (no points)
- `closing` (fields): `icon` "⚠️" (max 4), `heading` "Please read carefully before you commit" (max 60), `paragraph` (max 500) — note the **en dash** "–" in "full attention – and" and straight apostrophes in "we're", "you're", "client's".
- The final DM/email line is NOT editable text; it is built from site contact (`instagramHandle` "@yog_sakshi", `socials.instagram`, `email`, `mailto:` href). JSX: `For any doubts before joining, feel free to DM{' '}<a…/>{' '}or email{' '}<a…/>`.
- Optional `termsUpdatedAt` ("YYYY-MM-DD") on the terms page content → renders "Last updated 26 November 2026" format (`${day} ${MonthName} ${year}`, day not zero-padded). Unset live.

### 14.5 Content-hold behaviour
While site content is still "pending" (no inline `#site-content` JSON and fetch not yet resolved, max 1.5 s), each text block gets `style="visibility:hidden"` (h1, paragraph, note / each h2, p, ul / closing h3, p) so CMS overrides don't flash over defaults. Layout space is preserved. (Shared mechanism — see 11-misc §M.5.)

### 14.6 Responsive
- `<md`: h1 48px (wraps naturally onto 2 lines at 375px; no `<br>`), cards `p-8`, h2 28px, flower decorations 200px wide.
- `md+`: h1 72px, cards `p-10`, h2 32px, closing h3 28px; flowers 500px (top-right) / 400px (bottom-left, rotated 180°).
- Content column `max-w-3xl` (768px) centered; `pt-32` clears the fixed header.
