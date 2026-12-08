
---

## 16. FAQS `/faqs`

Source: live DOM + live chunk `Faqs-*.js` (captured 2026-11-26). `document.title` "Online Yoga Class FAQs | Yog Sakshi".
Wrapper inside main: `<div class="w-full bg-white">` with 1. Title hero + banner · 2. Accordion section (contains the "Still have a question?" box). **No ContactSection, Instagram or Testimonials.** No framer-motion — accordion animates with CSS `max-height` + opacity transitions.
CMS: `faq.intro` = `{headline:"FAQs", bannerHeading:"Your Questions, Answered", stillHeading:"Still have a question?", stillText:"Message us on WhatsApp and we’ll help you choose the right batch."}`; `site.buttons.message` "Message us"; image slot `faq.banner` (default `clientMedia.faqBanner` — `/images/client/faq-garden-meditation.png`, alt "Woman meditating in a sunlit tropical garden", 1672×941). Hidden CMS fields → `style={hiddenStyle}`.

### 16.1 Title hero + banner
```html
<section class="relative pt-24 md:pt-32 pb-16 text-center overflow-hidden">
 <div class="absolute top-0 left-0 w-full h-full pointer-events-none">
  <div class="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-[#B8A47E]/10 to-transparent rounded-full blur-3xl"></div>
  <div class="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#7A8B6E]/10 to-transparent rounded-full blur-3xl"></div>
 </div>
 <!-- NOTE: no flower-bg images on this hero (unlike Contact/About) -->
 <div class="max-w-[1440px] mx-auto px-4 md:px-8 relative z-10">
  <div class="relative inline-block mb-10">
   <h1 class="font-family-edensor pt-15 text-[#3E4939] text-[72px] md:text-[120px] lg:text-[160px] leading-[0.8] uppercase tracking-wide wrap-anywhere relative z-10">FAQs</h1>  <!-- renders "FAQS" via uppercase -->
   <div class="absolute -top-4 -right-8 text-[#B8A47E] animate-pulse pt-10"><!-- lucide Sparkles size 32 strokeWidth 1 --></div>
  </div>
  <div class="relative w-full h-[300px] md:h-[400px] rounded-[32px] overflow-hidden shadow-2xl group">
   <div class="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-700 z-10"></div>
   <img alt="Woman meditating in a sunlit tropical garden" width="1672" height="941" class="w-full h-full object-cover object-[75%_25%] scale-105 group-hover:scale-100 transition-transform duration-[1.5s]" src="/images/client/faq-garden-meditation.png">
   <!-- only if bannerHeading -->
   <div class="absolute inset-0 flex items-end justify-center px-6 pb-8 md:pb-10 bg-gradient-to-t from-black/40 via-transparent to-transparent z-20">
    <h2 class="text-white font-family-edensor text-[24px] md:text-[48px] leading-[1.2] uppercase tracking-widest drop-shadow-lg">Your Questions, Answered</h2>
   </div>
  </div>
 </div>
</section>
```
Hover on banner: veil fades, image zooms 105→100% (1.5s). Heading is always visible (not hover-revealed, unlike Contact caption).

### 16.2 Accordion
Data: initial state = 13 hard-coded fallback FAQs (JSX answers); then `GET /api/faqs` replaces them if the response is a non-empty array (answers are strings). Use `research/seed-data.json` `faqs` (13 items, sorted by `order`) — copy answers verbatim, **including the trailing "(Keyword: …)" lines** that the live API returns (they render as visible paragraphs).
State: `openIndex` default **0** (first item open on load). Click → `setOpen(open === i ? null : i)` (single-open; clicking the open one closes all). IDs from `useId()`: `${id}-question-${i}`, `${id}-answer-${i}`.
String answer render: `<div class="space-y-4">` + `answer.split("\n").map(line => line.trim() ? <p>{line}</p> : null)`.

```html
<section class="py-16 md:py-24 max-w-4xl mx-auto px-6">
 <div class="space-y-6">
  <!-- ×N -->
  <div class="group border transition-all duration-500 rounded-[24px] overflow-hidden {OPEN ? 'border-[#C9BFA6] bg-white' : 'border-[#E8E4DC] bg-white hover:border-[#B8A47E]'}">
   <button type="button" id="{qid}" aria-expanded="{open}" aria-controls="{aid}" class="w-full flex justify-between items-center gap-3 text-left p-4 md:p-6 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#3E4939]">
    <div class="flex min-w-0 items-center gap-3 md:gap-5">
     <div aria-hidden="true" class="w-11 h-11 md:w-14 md:h-14 shrink-0 rounded-full bg-[#EDE7D3] text-[#69735C] flex items-center justify-center">
      <!-- <TopicIcon className="w-6 h-6 md:w-7 md:h-7" strokeWidth={1.75} aria-hidden/> -->
     </div>
     <span class="font-family-edensor text-[20px] md:text-[24px] transition-colors duration-300 {OPEN ? 'text-[#3E4939]' : 'text-gray-700'}">{question}</span>
    </div>
    <div aria-hidden="true" class="w-11 h-11 md:w-12 md:h-12 shrink-0 rounded-full flex items-center justify-center border transition-colors duration-300 {OPEN ? 'bg-[#3E4939] border-[#3E4939] text-white' : 'bg-white border-[#C9BFA6] text-[#3E4939]'}">
     <!-- OPEN ? <Minus size=22/> : <Plus size=22/> (lucide, default strokeWidth 2) -->
    </div>
   </button>
   <div id="{aid}" role="region" aria-labelledby="{qid}" aria-hidden="{!open}" inert="{!open}" class="transition-all duration-500 ease-in-out overflow-hidden {OPEN ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'}">
    <div class="px-4 md:pl-[100px] md:pr-6 pb-6 pt-0 text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em]">
     <div class="space-y-4"><p>…</p><p>…</p></div>
    </div>
   </div>
  </div>
 </div>

 <!-- support box -->
 <section aria-labelledby="faq-support" class="mt-8 bg-[#3E4939] rounded-[24px] p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
  <div class="min-w-0">
   <h2 id="faq-support" class="font-family-edensor text-white text-[28px] mb-2">Still have a question?</h2>
   <p class="text-white/90 font-lato text-[16px] leading-relaxed">Message us on WhatsApp and we’ll help you choose the right batch.</p>
  </div>
  <a href="https://wa.me/917893751525" target="_blank" rel="noopener noreferrer" class="inline-flex shrink-0 items-center justify-center gap-3 bg-[#CBBB8E] hover:bg-[#D4C49A] text-[#3E4939] font-lato font-bold text-[13px] uppercase tracking-widest px-6 py-4 rounded-[16px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
   <!-- MessageCircle 20 --> Message us <!-- ArrowRight 18 -->
  </a>
 </section>
</section>
```
Note the outer string literal on the item div contains the classes exactly as above with a single space before the conditional part (live: `"group border transition-all duration-500 rounded-[24px] overflow-hidden " + cond`).

**Animation:** open/close = `max-height 0 ↔ 1000px` + `opacity 0 ↔ 1`, `transition-all duration-500 ease-in-out`; border colour transitions 500ms; question colour + toggle circle colours 300ms. Plus↔Minus swap is instant (no rotation). Closed answers are `inert` (not focusable).
**Open vs closed:** open → border `#C9BFA6`, question `#3E4939`, toggle filled olive with white Minus. Closed → border `#E8E4DC` (hover `#B8A47E`), question `text-gray-700`, toggle white with `#C9BFA6` border + olive Plus. Icon circle (`#EDE7D3` bg, `#69735C` icon) never changes.
**Responsive:** paddings `p-4 → md:p-6`; icon circle 44→56px; toggle 44→48px; answer indented `md:pl-[100px]` (aligns under question text) and only `px-4` on mobile; support box stacks below md.

**Topic icon** = first regex match on `question.toLowerCase()` (order matters), lucide icons:
| key | regex | icon |
|---|---|---|
| equipment | `/equipment\|\bmat\b\|props\|bring\|blocks\|straps/` | Backpack |
| flexibility | `/flexib\|stretch/` | PersonStanding |
| schedule | `/how often\|frequency\|how many\|practice.*week/` | CalendarDays |
| beginner | `/beginner\|experience\|never.*yoga\|new to yoga/` | Sprout |
| online | `/online\|zoom\|internet\|camera/` | Video |
| timing | `/batch\|timing\|schedule\|miss.*class\|reschedul/` | Clock |
| health | `/medical\|condition\|injur\|pregnan/` | HeartPulse |
| breathing | `/stress\|sleep\|emotional\|breath\|meditat/` | Wind |
| classes | `/type.*class\|private\|personalized\|group/` | Users |
| general | (fallback) | CircleQuestionMark (`HelpCircle`) |
Live result for the 13 seed questions: HelpCircle, Sprout, Users, Backpack, PersonStanding, CalendarDays, Sprout, Video, HeartPulse, Video, Sprout, Users, Wind.

### Gotchas
- First FAQ is open on initial render (index 0), not all closed.
- `max-h-[1000px]` cap — very long answers would clip; keep as live.
- Fallback JSX FAQs (used only if API fails/empty) have no "(Keyword: …)" lines and use `<ul class="list-disc pl-6 space-y-1">` lists; API string answers are plain paragraphs. Implement fallback = seed strings is acceptable since the API is always seeded.
