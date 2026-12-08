---

## C. CHECKOUT `/checkout` (component `Checkout`, prop `paymentMode: 'plan' | 'agreed'`, default `'plan'`)

Source: live DOM + `/assets/Checkout-lzxCOvHk.js` + `/assets/index-Dx5zXOTl.js` (copy defaults) + `/assets/coupons-Crgph25z.js`, captured 2026-11-26.
`/pay-agreed-amount` renders the SAME component with `paymentMode="agreed"` → see `09-pay-agreed.md` for the diff. Below, `isAgreed = paymentMode==='agreed'`.
All visible copy has an admin-editable default (page `checkout` text keys, see C.9). Uppercase on screen comes from CSS `uppercase`; source strings are mixed case — keep them mixed case.

Page tree:
```
<div class="w-full bg-[#FAFAF9] min-h-screen relative overflow-hidden">
  {!isAgreed && <div class="pt-20"> <OfferStrip className="relative z-10"/>  <div class="relative z-10 bg-[#F5F3EE]"><CheckoutHero/></div> </div>}
  <div class="absolute top-0 left-0 w-full h-[750px] bg-[#F5F3EE] rounded-b-[60px] md:rounded-b-[100px] shadow-sm z-0"></div>
  <div class="absolute top-0 right-0 w-[200px] md:w-[500px] opacity-15 pointer-events-none z-0 animate-pulse-slow"><img src="/images/flower-bg-2.png" alt="" class="w-full h-auto"></div>
  <div class="absolute bottom-0 left-0 w-[200px] md:w-[400px] opacity-15 pointer-events-none z-0 rotate-180"><img src="/images/flower-bg-1.png" alt="" class="w-full h-auto"></div>
  <div class="absolute top-40 left-10 w-64 h-64 bg-[#B8A47E]/10 rounded-full blur-3xl pointer-events-none"></div>
  <div class="absolute bottom-40 right-10 w-80 h-80 bg-[#7A8B6E]/10 rounded-full blur-3xl pointer-events-none"></div>
  <div id="your-details" class="max-w-6xl mx-auto px-4 md:px-8 relative z-10 pt-32 pb-20">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
      <div class="lg:col-span-5 pt-8"> LEFT PANEL (C.2) </div>
      <div class="lg:col-span-7"> FORM CARD (C.3) </div>
    </div></div>
</div>
```
OfferStrip = shared §7 (01-global.md). No header padding wrapper beyond `pt-20`.

### C.1 Hero (`CheckoutHero`) — `#F5F3EE` band, text left / image + 6 floating badges right
```html
<section class="w-full pb-5 pt-16 md:pt-24 bg-[#F5F3EE] relative overflow-hidden">
 <div class="absolute top-20 right-[60%] w-32 h-32 rounded-full bg-[#3E4939]/5 animate-pulse"></div>
 <div class="absolute bottom-10 left-10 w-20 h-20 rounded-full bg-[#7A8B6E]/8"></div>
 <div class="absolute top-1/2 left-[5%] w-12 h-12 rounded-full bg-[#AEA17E]/10"></div>
 <div class="absolute top-0 right-0 w-[200px] md:w-[400px] opacity-15 pointer-events-none z-0"><img src="/images/flower-bg-2.png" alt="" class="w-full h-auto"></div>
 <svg class="absolute top-12 right-[45%] w-20 h-20 opacity-[0.08]" viewBox="0 0 100 100" fill="none"><!-- 5-petal lotus, fill #3E4939, centre circle cx50 cy50 r8 fill #AEA17E opacity .5 (same as global lotus §2.4) --></svg>
 <svg class="absolute bottom-20 left-[8%] w-24 h-24 opacity-[0.06]" viewBox="0 0 50 50" fill="none">
   <path d="M25 5C25 5 42 22 35 45C28 28 25 5 25 5Z" fill="#7A8B6E"/><path d="M25 5C25 5 8 22 15 45C22 28 25 5 25 5Z" fill="#7A8B6E"/></svg>
 <div class="max-w-[95%] md:max-w-[77%] mx-auto relative z-10">
  <div class="relative flex flex-col md:flex-row items-center">
   <div class="w-full min-w-0 md:w-[55%] md:pr-12 mb-8 md:mb-0">
     <p class="font-lato text-[#AEA17E] text-[13px] md:text-[14px] uppercase tracking-[0.2em] mb-4">Start Your Journey</p>
     <div class="mb-8 md:mb-12">
       <h2 class="font-family-edensor text-[#3E4939] font-bold text-[48px] md:text-[80px] lg:text-[100px] leading-[1.1] uppercase tracking-wide">book</h2>
       <h2 class="(same)">a class</h2></div>
     <p class="italic text-[#3E4939] border-l-4 border-[#B8A47E]/30 pl-4 w-full max-w-[450px] text-[#7A8B6E] font-lato leading-relaxed text-justify">Ready to transform your mind and body? Book your session now and experience the power of authentic yoga practice.</p>
     <div class="space-y-4"><a href="#your-details" class="inline-flex items-center gap-3 mt-4 bg-[#3E4939] text-white font-lato font-bold text-[13px] uppercase tracking-[0.1em] py-4 px-8 rounded-[15px_0_15px_0] hover:bg-[#2c3329] hover:shadow-lg transition-all duration-300 cursor-pointer">Book Your Class</a></div>
   </div>
   <div class="w-full md:w-[45%] relative mt-12 md:mt-0 px-2 md:px-0">
     <div class="absolute -top-4 left-0 md:-left-4 w-24 h-24 md:w-32 md:h-32 border-t-2 border-l-2 border-[#AEA17E]/30 rounded-tl-3xl"></div>
     <div class="absolute -bottom-4 right-0 md:-right-4 w-24 h-24 md:w-32 md:h-32 border-b-2 border-r-2 border-[#AEA17E]/30 rounded-br-3xl"></div>
     <div class="relative bg-gradient-to-br from-white/40 to-transparent rounded-[30px] p-4">
       <img src="/images/book.png" alt="Yoga class booking" class="w-full h-auto object-contain max-h-[380px] md:max-h-[500px] drop-shadow-lg mx-auto">
       <!-- while hero image not ready: <div aria-hidden="true" class="w-full h-[380px] md:h-[500px]"></div> -->
     </div>
     BADGE ×6 (below)
   </div></div></div></section>
```
- Eyebrow / lines / intro: page `checkout` key `hero` = `{eyebrow:"Start Your Journey", line1:"book", line2:"a class", intro:"Ready to transform your mind and body? Book your session now and experience the power of authentic yoga practice."}`. Button text = `site.buttons.book` ("Book Your Class", shared global button label).
- Button `onClick`: `e.preventDefault(); document.getElementById('your-details')?.scrollIntoView({behavior:'smooth'})`.
- Image from `siteContent.heroes.checkoutHero` (default `/images/book.png`, alt "Yoga class booking").

Badge shell (feature row = 6 floating cards around the image):
```html
<div class="absolute {POS} bg-white rounded-[16px] px-3 md:px-4 py-3 shadow-lg border border-[#D4CFC4] flex items-center gap-2 md:gap-3 animate-float-slow z-20" style="animation-delay:{D}">
  <div class="w-8 h-8 md:w-10 md:h-10 rounded-full bg-[#3E4939]/10 flex items-center justify-center flex-shrink-0">{ICON}</div>
  <div><p class="font-bold text-[#3E4939] text-xs whitespace-nowrap">{title}</p><p class="text-[#7A8B6E] text-[10px] whitespace-nowrap">{text}</p></div></div>
```
| # | title / text | POS | delay | ICON (20×20, stroke `#3E4939`, sw 1.5, round caps) |
|---|---|---|---|---|
| 1 | Live Interactive / Sessions | `-top-6 left-0 md:top-0 md:-left-12` | 0s | video camera: `M15 10L19.553 7.724A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z` |
| 2 | Group Yoga / Live Batches | `top-2 right-0 md:top-10 md:-right-8` | 1.5s | sliders: path `M4 6h16M4 12h16M4 18h16` + filled circles (8,6) (14,12) (10,18) r1.5 |
| 3 | Community / Access | `top-[44%] left-0 md:top-1/2 md:-left-16 transform -translate-y-1/2` | 0.8s | users (lucide `users` paths: `M17 21V19C17 16.79 15.21 15 13 15H5C2.79 15 1 16.79 1 19V21`, circle 9,7 r4, `M23 21V19C23 17.18 21.77 15.59 20 15.13`, `M16 3.13C17.77 3.58 19.01 5.18 19.01 7.005C19.01 8.83 17.77 10.43 16 10.88`) |
| 4 | Expert / Instructors | `top-[50%] right-0 md:top-1/2 md:-right-12 transform -translate-y-1/2` | 2s | award: circle-ish `M12 15C15.87 15 19 11.87 19 8C19 4.13 15.87 1 12 1C8.13 1 5 4.13 5 8C5 11.87 8.13 15 12 15Z` + ribbon `M8.21 13.89L7 23L12 20L17 23L15.79 13.88` |
| 5 | Flexible / Scheduling | `-bottom-6 left-2 md:left-auto md:translate-x-0 md:bottom-8 md:-left-8` | 1.2s | clock: circle 12,12 r10 + `M12 6V12L16 14` |
| 6 | Affordable / Packages | `-bottom-6 right-0 md:bottom-12 md:-right-4` | 2.5s | lucide `PackageOpen` size 20 sw 1.5 `text-[#3E4939]` |
Badge copy = list `checkout.heroBadges` (exactly 6 items `{title,text}`).

### C.2 Left panel (`lg:col-span-5 pt-8`)
```html
<a href="/" class="flex w-fit items-center gap-2 text-[#7A8B6E] font-lato text-sm font-bold uppercase tracking-wider mb-8 hover:text-[#3E4939] transition-colors"><!-- ArrowRight 16 class="rotate-180" -->Back to Home</a>
<div class="relative inline-block mb-6">
  <h1 class="font-family-edensor text-[#3E4939] text-[48px] md:text-[64px] leading-[1] uppercase tracking-wide">Begin Your <br><span class="text-[#B8A47E] italic lowercase transform -translate-y-2 inline-block">Journey</span></h1></div>
<p class="font-lato text-[#5A6655] text-[16px] leading-relaxed mb-10 max-w-md">You are just one step away from transforming your mind, body, and soul. Secure your spot in our exclusive sessions today.</p>
<p class="font-lato text-[#5A6655] mb-8">Already agreed a fee with the studio? <a href="/pay-agreed-amount" class="text-[#3E4939] font-bold underline underline-offset-4">Pay agreed amount</a></p>
<div class="bg-white/60 backdrop-blur-sm rounded-2xl p-6 border border-[#E8E4DC] shadow-sm">
  <div class="flex items-center gap-4 mb-3">
    <div class="flex -space-x-3">
      <div class="w-10 h-10 rounded-full bg-[#D4CFC4] border-2 border-white"></div>
      <div class="w-10 h-10 rounded-full bg-[#B8A47E] border-2 border-white"></div>
      <div class="w-10 h-10 rounded-full bg-[#3E4939] border-2 border-white flex items-center justify-center text-white text-xs font-bold">+2k</div></div>
    <div><p class="font-family-edensor text-[#3E4939] text-xl">Trusted by Many</p></div></div>
  <p class="text-sm text-[#7A8B6E] italic">"The best decision I made for my wellness journey. Highly recommended!"</p></div>
```
(The quote's straight `"` marks are added in JSX around `trust.quote`.)

### C.3 Form card + shared class constants
```html
<div class="bg-white rounded-[32px] p-8 md:p-12 shadow-[0_20px_50px_rgba(62,73,57,0.08)] border border-[#E8E4DC]/80 relative overflow-hidden">
  <div class="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-[#B8A47E]/10 to-transparent rounded-bl-[100px] pointer-events-none"></div>
  {isSuccess ? SUCCESS (C.7) : <form class="relative z-10 space-y-10" onSubmit=…> … </form>}
</div>
```
Constants (copy verbatim):
```ts
const LABEL  = "block font-lato text-[#7A8B6E] font-bold text-xs uppercase tracking-widest mb-2 group-focus-within:text-[#3E4939] transition-colors";
const INPUT  = "w-full bg-[#FAFAF9] border-b-2 border-[#E8E4DC] rounded-t-lg py-4 pl-12 pr-4 text-[#3E4939] placeholder-[#D4CFC4] focus:outline-none focus:border-[#3E4939] focus:bg-white transition-all";
const SELECT = "w-full bg-[#FAFAF9] border-b-2 border-[#E8E4DC] rounded-t-lg py-4 pl-12 pr-10 text-[#3E4939] focus:outline-none focus:border-[#3E4939] focus:bg-white transition-all appearance-none cursor-pointer";
const ICON_WRAP = "absolute left-0 bottom-0 top-0 w-12 flex items-center justify-center text-[#B8A47E] group-focus-within:text-[#3E4939] transition-colors";
const SECTION_H4 = "font-family-edensor text-[#3E4939] text-xl mb-4 flex items-center gap-2";
const RADIO_PILL = "flex items-center gap-2 cursor-pointer px-4 py-2.5 rounded-xl border border-[#E8E4DC] hover:border-[#B8A47E] transition-all text-sm font-lato text-[#3E4939] has-[:checked]:bg-[#3E4939] has-[:checked]:text-white has-[:checked]:border-[#3E4939]";
const CHECK_PILL = "flex items-center gap-2 cursor-pointer px-3 py-2 rounded-lg border border-[#E8E4DC] hover:border-[#B8A47E] transition-all text-sm font-lato text-[#3E4939] has-[:checked]:bg-[#3E4939]/10 has-[:checked]:border-[#3E4939]";
const TEXTAREA = "w-full bg-[#FAFAF9] border-b-2 border-[#E8E4DC] rounded-t-lg py-3 px-4 text-[#3E4939] placeholder-[#D4CFC4] focus:outline-none focus:border-[#3E4939] focus:bg-white transition-all resize-none";
```
Icon field pattern (×every text/number/date/select field):
```html
<div class="group"><label class="{LABEL}" for="{id}">{Label} *</label>
  <div class="relative"><div class="{ICON_WRAP}"><!-- Lucide {Icon} size 20 strokeWidth 1.5 --></div>
    <input type="{t}" id="{id}" name="{id}" required class="{INPUT}" placeholder="…"></div></div>
```
Radio pattern: `<div><label class="{LABEL}">Gender *</label><div class="flex gap-3 mt-1"><label class="{RADIO_PILL}"><input type="radio" name="gender" value="Female" required class="sr-only">Female</label>…</div></div>` — input is `sr-only`; whole pill turns `bg-[#3E4939] text-white` when checked (CSS `has-[:checked]`, no JS styling). `required` only on the first radio of each group.
Checkbox pattern: `<label class="{CHECK_PILL}"><input type="checkbox" class="w-4 h-4 rounded border-[#E8E4DC] text-[#3E4939] focus:ring-[#3E4939]">Diabetes</label>` — native checkbox visible (Tailwind has no forms plugin → renders as browser default checkbox, accent not set); checked pill = `bg-[#3E4939]/10 border-[#3E4939]`.
Section dividers between groups: `<div class="border-t border-[#E8E4DC]"></div>`. NO numbered badges — section headers are icon + title only.

### C.4 Form contents (in order)
`{retryBooking && RETRY PANEL (C.8)}` then
`<fieldset disabled={isLoading || !!retryBooking} class="min-w-0 space-y-10">` containing:

1. **Your Details** (only this header is an h3):
   ```html
   <div><div class="flex items-center gap-3 mb-6"><!-- Sparkles 24 class="text-[#B8A47E]" --><h3 class="font-family-edensor text-[#3E4939] text-3xl">Your Details</h3></div>
   <div class="grid grid-cols-1 md:grid-cols-2 gap-6"> …8 cells… </div></div>
   ```
   | label (exact) | id/name | type | icon | placeholder | extra |
   |---|---|---|---|---|---|
   | `Name *` | name | text | User | `e.g. Aditi Sharma` | required |
   | `Age *` | age | number | Calendar | `e.g. 27` | required min=5 max=100 |
   | `Weight (kg)` | weight | number | Weight | `e.g. 65` | optional |
   | `Gender *` | gender | radio pills `Female`, `Male` | — | — | wrapper `<div>` (no group), `flex gap-3 mt-1` |
   | `WhatsApp Number *` | whatsapp | tel | Phone | `+91 ....` | required |
   | `Instagram Username *` | instagram | text | Instagram | `@yourusername` | required |
   | `Email *` | email | email | Mail | `name@example.com` | required |
   | `City / State *` | city | text | MapPin | `e.g. Mumbai, Maharashtra` | required |
2. divider
3. **Class Preferences** `<h4 class="{SECTION_H4}"><Clock 20 class="text-[#B8A47E]"/>Class Preferences</h4><div class="space-y-6">`:
   - `Program *` (yogaType, Activity icon): `<input readOnly value="Online Group Yoga (Live on Zoom · Mon - Fri)" class="{INPUT} bg-[#F0EDE6]/60 text-[#3E4939] font-medium cursor-default select-none">`. Days part = `formatDays(schedule.days, short=true)`: if days are consecutive weekdays → `${first.slice(0,3)} - ${last.slice(0,3)}` (long form `Monday to Friday`), else comma-joined.
   - `Select Pricing *` (plan, Calendar icon): `<select id="plan" name="plan" required disabled={plansLoading||!!plansError} class="{SELECT}">` options: `<option value="" disabled>` = `Select a plan...` (while loading: `Loading pricing plans…`), then per plan `{title} - {now}` + ` ({bestValueLabel})` if highlight → `1 Month Plan - ₹3,999`, `3 Month Plan - ₹9,999`, `6 Month Plan - ₹17,999 (Best Value)`. When an offer is active the label becomes `{title} – {now}` + (oldPrice? ` (was ₹X)`) + (extraMonths>0? ` · practise {totalMonths} months`) + highlight suffix (en dash!). Chevron after select: `<div class="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#7A8B6E]"><svg width="12" height="8" viewBox="0 0 12 8" fill="none"><path d="M1 1.5L6 6.5L11 1.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>` (path approximated — a simple down chevron in a 12×8 box). Plans error: `<p role="alert" class="mt-2 font-lato text-sm text-red-700">{error}</p>`.
     `?plan=1-month|3-month|6-month` preselects; `?batch=<time>` preselects batch if it exists in schedule.
   - Coupon block (C.5) `<div class="space-y-2">`.
   - `Preferred Batch Time (IST) *`: `<div class="flex flex-wrap gap-2 mt-1">` RADIO_PILL per `schedule.batches[].time` (`6:00 AM`, `7:00 AM`, `8:30 AM`, `6:30 PM`), `name="batchTime" required`, disabled while schedule loading/error. Then loading `<p role="status" class="mt-2 text-sm text-[#7A8B6E]">Loading current batches…</p>`, error `<p role="alert" class="mt-2 text-sm text-red-700">Class schedule is unavailable. Please contact us before booking.</p>`, and always `<p class="mt-2 text-sm text-[#7A8B6E]">Live online, Monday to Friday.</p>` (= `Live online, ${formatDays(days)}.`).
   - `Date of Joining *` (joiningDate, `type="date"`, Calendar icon, required). NOTE: live has NO `min` attribute (research.md says "min today" — live doesn't set it; adding `min={todayIST}` is harmless but not pixel-relevant).
4. divider
5. **Yoga Experience** (h4, Activity icon): `Have you practiced yoga before? *` radios `Yes`,`No` (`flex gap-3 mt-1`, name practicedBefore); `Do you know how to perform Surya Namaskar? *` radios `Yes`,`No`,`Very Little` (`flex flex-wrap gap-3 mt-1`, name suryaNamaskar). Wrapper `space-y-6`.
6. divider
7. **Health Information** (h4, Heart icon), `space-y-6`:
   - `Any Metabolic Syndrome?` CHECK_PILLs (`flex flex-wrap gap-2 mt-1`): `Diabetes`, `High/low BP`, `Heart diseases`, `Arthritis`, `No`
   - `Any Endocrine Disorder?`: `PCOD / PCOS`, `Endometriosis`, `Fibroids`, `Thyroid`, `No`
   - `Any other health condition?` `<textarea id="otherHealth" name="otherHealth" rows="2" class="{TEXTAREA}" placeholder="Please describe here...">` (inside `div.group` with LABEL)
   - "No" mutual exclusion (arrays `metabolicSyndrome`, `endocrineDisorder`):
     ```ts
     toggle(field, v) { const cur = form[field];
       if (v === 'No') return set(field, cur.includes('No') ? [] : ['No']);   // No clears everything else
       const rest = cur.filter(x => x !== 'No');                             // any other value un-ticks No
       set(field, rest.includes(v) ? rest.filter(x => x !== v) : [...rest, v]); }
     ```
8. **Message for Yog Sakshi** (h4, MessageSquare icon; NO divider before it): `<textarea id="message" name="message" rows="3" class="{TEXTAREA}" placeholder="Feel free to leave a message here...">`
9. Terms:
   ```html
   <div class="pt-2"><label class="flex items-start gap-3 cursor-pointer group">
     <div class="relative mt-0.5"><input type="checkbox" class="w-5 h-5 rounded border-2 border-[#E8E4DC] text-[#3E4939] focus:ring-[#3E4939] focus:ring-offset-0 cursor-pointer transition-colors"></div>
     <span class="text-[14px] text-[#5A6655] leading-relaxed font-lato">I agree to the <a href="/terms" target="_blank" class="text-[#3E4939] font-semibold underline underline-offset-2 hover:text-[#B8A47E] transition-colors">Terms &amp; Conditions</a> and <a href="/terms" target="_blank" class="(same)">Privacy Policy</a></span></label></div>
   ```
   Not `required` — gates the submit button via `disabled` instead.
`</fieldset>` then submit block (C.6).

Lucide icons used: Sparkles, User, Calendar, Weight, Phone, Instagram, Mail, MapPin, Clock, Activity, Ticket, Heart, MessageSquare, ArrowRight, PackageOpen, CircleCheckBig, IndianRupee (agreed).

### C.5 Coupon UI (plan mode only)
State: `couponOpen`, `couponInput`, `couponError`, `couponNotice`, `checking`, `applied` (`{code,label,plan,pricePaise,discountPaise,finalPaise}`).
- Collapsed (no applied, closed): `<button type="button" class="font-lato text-sm font-bold text-[#3E4939] underline underline-offset-4 hover:text-[#B8A47E] transition-colors">Have a coupon code?</button>` → opens + focuses input.
- Open:
  ```html
  <div class="group"><label class="{LABEL}" for="couponCode">Coupon code</label>
   <div class="flex gap-3"><div class="relative flex-1"><div class="{ICON_WRAP}"><!-- Ticket 20 sw1.5 --></div>
     <input id="couponCode" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" class="{INPUT} uppercase placeholder:normal-case" placeholder="e.g. SAVE10" aria-invalid aria-describedby="coupon-error"></div>
    <button type="button" class="shrink-0 px-6 rounded-xl border border-[#3E4939] font-lato font-bold text-xs uppercase tracking-widest text-[#3E4939] hover:bg-[#3E4939] hover:text-white transition-all disabled:opacity-70 disabled:cursor-not-allowed">Apply</button></div>
   <p id="coupon-error" role="alert" class="mt-2 font-lato text-sm text-red-700">{error}</p></div>
  ```
  Button text while checking: `Checking…` (disabled). Enter key in input = Apply. Typing clears error.
- Then always: `<div class={applied ? "flex items-start justify-between gap-4 rounded-xl border border-[#E8E4DC] bg-[#FAFAF9] p-4" : undefined}><div aria-live="polite" class="font-lato text-sm text-[#5A6655]">…</div>{applied && Remove}</div>`
  - Applied content:
    ```html
    <p class="flex items-center gap-2 font-bold text-[#3E4939]"><!-- Ticket 16 sw1.5 class="text-[#B8A47E]" -->Coupon {CODE} applied · {label}</p>
    <p class="mt-1">You save ₹1,000</p>
    <p class="mt-1 text-[#3E4939]">Total: <s class="text-[#5A6655]">₹9,999</s> <span class="text-lg font-bold">₹8,999</span></p>
    ```
    Remove: `<button type="button" aria-label="Remove coupon {CODE}" class="shrink-0 font-lato text-xs font-bold uppercase tracking-widest text-[#3E4939] underline underline-offset-4 hover:text-[#B8A47E] transition-colors">Remove</button>` → clears coupon, reopens empty input, focuses it.
  - Notice (not applied): `<p>{notice}</p>`.
- Apply logic: `code = input.trim().toUpperCase()`; empty → `Enter a coupon code.`; no plan → `Choose a plan first, then apply your code.`; fails `/^[A-Z0-9][A-Z0-9-]{2,19}$/` → `This coupon code is not valid.`; else POST `/api/payment/check-coupon` `{code, plan}`. Response `ok && valid===false` → `message ?? "This coupon code is not valid."`; ok → validate shape (`valid:true`, string code+label, safe ints, `pricePaise === finalPaise + discountPaise`, final>0) else error; 400/429 → `message ?? "Couldn't check the code. Please try again."`; network error → `Couldn't check the code. Please try again.` Stale responses ignored (request counter). Verified live: fake code `FAKE123` on 3-month → `This coupon code is not valid.`
  - Server must return `label` (e.g. "10% off") and `pricePaise` — research.md's `{valid,message?,discountPaise,finalPaise,code}` is missing `label`, `pricePaise`.
- Changing plan with a coupon applied: coupon removed, input refilled with its code, notice `Your coupon was removed because the plan changed. Apply it again for this plan.`
- Money format `formatINR(paise)`: `₹${Intl.NumberFormat('en-IN').format(paise/100)}` + `.NN` only if paise remainder ≠0.

### C.6 Submit button + privacy line
```html
<div class="pt-4">
 <button type="submit" disabled={…} class="w-full bg-[#3E4939] text-white font-lato font-bold text-[14px] uppercase tracking-[0.15em] py-5 rounded-[20px_0_20px_0] hover:bg-[#2c3329] hover:shadow-[0_10px_30px_rgba(62,73,57,0.25)] hover:-translate-y-1 transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3 relative overflow-hidden group/btn">
   <div class="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700 ease-out"></div>
   <!-- idle: -->Confirm Booking<!-- ArrowRight 18 -->
   <!-- loading: --><span class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>Processing...
 </button>
 <!-- admin preview only: --><p role="note" class="text-center text-[#3E4939] text-[13px] font-bold mt-4 font-lato">Payments are disabled in preview</p>
 <p class="text-center text-[#7A8B6E] text-[11px] mt-4 font-lato">Secure &amp; Confidential. We respect your privacy.</p></div>
```
- Idle label: retry pending → `Retry Booking Confirmation`; agreed → `Pay agreed amount`; else `Confirm Booking` (displayed uppercase). **The button shows NO amount** (the payable total only appears in the coupon box).
- `disabled = preview || loading || checkingCoupon || !agreedTerms || (!retry && (scheduleLoading || !!scheduleError)) || (!isAgreed && !retry && (plansLoading || !!plansError || !plans.some(p => p.planId === form.plan)))` → button stays disabled (opacity 70) until terms ticked AND a plan selected.
- Privacy line = `checkout.success.privacyNote` (optional key; hidden if empty).

### C.7 Success state (replaces form inside card)
```html
<div class="text-center py-10 animate-fade-in">
  <div class="w-24 h-24 bg-[#3E4939]/5 rounded-full flex items-center justify-center mx-auto mb-6 relative">
    <div class="absolute inset-0 border border-[#3E4939]/20 rounded-full animate-ping"></div>
    <!-- CircleCheckBig size 48 strokeWidth 1.5 class="text-[#3E4939]" --></div>
  <h2 class="font-family-edensor text-[#3E4939] text-4xl mb-4">Booking Confirmed!</h2>
  <p class="font-lato text-[#5A6655] mb-8 max-w-sm mx-auto">Your payment is verified and your booking is confirmed. We will connect with you on WhatsApp or Email with your class details.</p>
  {receipt && <p class="font-lato font-bold text-[#3E4939] mb-8 max-w-sm mx-auto">{receiptLine(receipt)}</p>}
  {isAgreed && <dl class="font-lato text-[#3E4939] mb-8 space-y-2">
     <div><dt class="text-sm text-[#5A6655]">Amount paid</dt><dd class="text-2xl font-bold">₹2,500</dd></div>
     <div><dt class="text-sm text-[#5A6655]">Payment reference</dt><dd class="break-all">{razorpay_payment_id}</dd></div></dl>}
  <button class="inline-flex items-center gap-2 text-[#3E4939] font-bold uppercase tracking-wider text-sm hover:text-[#B8A47E] transition-colors"><!-- ArrowRight 16 class="rotate-180" -->Book Your Class</button>
</div>
```
- Heading/text from `checkout.success` (agreed mode heading is hard-coded `Agreed-fee booking confirmed`). Back button = `site.buttons.book`, onClick → hide success (form shows again, state kept).
- `receipt` (from `/api/bookings` response, used only if `amountPaise` safe int >0 and `paidMonths===null || (int && typeof plan==='string')`) → `receiptLine`:
  ```ts
  const extra = int(r.extraMonths) ? r.extraMonths : 0;
  const head = `${formatINR(r.amountPaise)} paid`;
  if (r.paidMonths == null) return extra ? `${head} · +${extra} free month${extra===1?'':'s'} on top of your agreed plan` : head;
  const total = r.totalMonths ?? r.paidMonths + extra;
  const coupon = (r.couponCode && r.couponDiscountPaise>0) ? ` · Coupon ${r.couponCode} saved ${formatINR(r.couponDiscountPaise)}` : '';
  const dates = (validISO(r.startDate) && validISO(r.endDate)) ? ` · Classes from ${fmt(r.startDate)} to ${fmt(r.endDate)} · ${r.classesPerMonth>0 ? r.classesPerMonth : 20} live classes a month` : '';
  return (extra ? `${r.plan} · ${head}${coupon} · ${extra} free month${extra===1?'':'s'} · ${total} months of classes in total`
                : `${r.plan} · ${head}${coupon} · ${r.paidMonths} month${r.paidMonths===1?'':'s'} of classes`) + dates;
  // fmt('2026-12-01') → "1 Dec 2026" (day monthShort year)
  ```
  So `/api/bookings` should return `receipt:{plan:"3 Month Plan", amountPaise, paidMonths, extraMonths, totalMonths, couponCode?, couponDiscountPaise?, listPricePaise?, startDate, endDate, classesPerMonth}`.

### C.8 Retry-confirmation panel (payment captured but `/api/bookings` failed)
Shown at top of the form (fieldset disabled, button → `Retry Booking Confirmation`, submit re-POSTs the saved `{intake, payment}`):
```html
<p role="status" class="rounded-xl bg-[#F5F3EE] p-4 font-lato text-sm text-[#3E4939]">Your booking is awaiting confirmation. Retry below before making another payment. Your original booking details will be used. If this continues, contact the studio with your payment ID: {razorpay_payment_id}. Keep this page open until confirmation is complete.</p>
```

### C.9 Submit flow, alerts (exact copy) and Razorpay options
```ts
onSubmit: e.preventDefault(); if (preview) return;
if (retry) { await confirmBooking(retry); return; }
if (!form.plan) return alert("Please select a pricing plan.");                 // agreed mode: plan = "agreed-amount"
if (schedLoading || schedError || !batches.some(b => b.time === form.batchTime))
  return alert(schedError || "Please choose a current batch before paying.");
if (!isAgreed && (plansLoading || plansError || !plan)) return alert("Please wait for the current pricing plans or reload before paying.");
const coupon = !isAgreed && applied?.plan === form.plan ? applied : null;
const expected = isAgreed ? parseAgreed(agreedAmount) : coupon ? coupon.finalPaise : plan.amountPaise;
if (isAgreed && expected === null) { setAgreedError("Enter an amount of at least ₹1,999, with no more than two decimal places."); focus('#agreedAmount'); return; }
const intake = isAgreed ? {...form, agreedAmount} : {...form, expectedAmountPaise: expected};
const body = coupon ? {...intake, couponCode: coupon.code} : intake;
const extra = offerContextReady ? (isAgreed ? offer.agreedExtraMonths ?? 0 : plan.display.extraMonths) : undefined;  // → expectedExtraMonths
setLoading(true);
if (!await loadScript("https://checkout.razorpay.com/v1/checkout.js")) { alert("Razorpay SDK failed to load. Are you online?"); setLoading(false); return; }
POST `/api/payment/${isAgreed ? 'create-agreed-order' : 'create-order'}` body (extra===undefined ? body : {...body, expectedExtraMonths: extra})
if (!res.ok || !d?.id || !d.keyId || !safeInt(d.amount) || d.amount<=0 || d.currency!=='INR' || d.amount!==expected) {
  alert((res.status===400||res.status===409) && typeof d.message==='string' ? d.message
      : res.status===409 ? (isAgreed ? "This offer has changed. Please reload to review it before paying."
                                     : "This plan's price or offer has changed. Please reload to review it before paying.")
      : "Failed to create payment order. Please try again.");
  if (coupon && res.status===409) { clearCoupon(); setCouponInput(coupon.code); setCouponOpen(true); }
  setLoading(false); return; }
const options = {
  key: d.keyId, amount: d.amount, currency: d.currency,
  name: "Yog Sakshi Studio",
  description: isAgreed ? "Agreed-fee booking payment" : "Booking Payment",
  order_id: d.id,
  handler: async function (response) { const p = {intake, payment: response, amountPaise: d.amount}; setRetry(p); await confirmBooking(p); },
  prefill: { name: form.name, email: form.email, contact: form.whatsapp },
  theme: { color: "#3E4939" },
  modal: { ondismiss: function () { setLoading(false); } },
};
const rzp = new window.Razorpay(options);
rzp.on('payment.failed', function (r) { alert(r.error.description); setLoading(false); });
rzp.open();
// catch(e): console.error("Booking submission error:", e); alert("Failed to submit booking. Please check your connection and try again."); setLoading(false);
```
`confirmBooking(p)`: setLoading(true); POST `/api/bookings` (agreed: `/api/bookings/agreed`) body `{...p.intake, ...p.payment}` (payment = `razorpay_payment_id, razorpay_order_id, razorpay_signature`). `ok && success` → success state `{amountPaise, reference: payment id, receipt}`, clear retry; else `alert(data.message || "Booking is not confirmed. Retry confirmation before paying again.")`; network error → `alert("We could not confirm your booking. Retry confirmation below before paying again.")`; finally setLoading(false).
NB: description is `"Booking Payment"`, NOT the plan title (research.md step 3 is wrong on this). Dev mock mode (research.md §7) is ours, not live — label it clearly.

Initial form state: `{name:'',age:'',weight:'',gender:'',whatsapp:'',instagram:'',email:'',city:'',yogaType:'Online Group Yoga',plan: isAgreed?'agreed-amount':'',batchTime:'',joiningDate:'',practicedBefore:'',suryaNamaskar:'',metabolicSyndrome:[],endocrineDisorder:[],otherHealth:'',message:''}` (note `yogaType` state is the short string even though the read-only input displays the long one).

Editable copy keys (page `checkout`): `hero{eyebrow,line1,line2,intro}`, `heroBadges[6]{title,text}`, `form{line1:"Begin Your",line2:"Journey",intro,durationNote,agreedPrompt:"Already agreed a fee with the studio?",agreedLink:"Pay agreed amount",agreedHeading:"Pay agreed amount",agreedIntro}`, `trust{value:"+2k",label:"Trusted by Many",quote}`, `success{heading:"Booking Confirmed!",text,privacyNote}`. Meta: title `Book Your Online Yoga Class | Yog Sakshi`.

### C.10 Mobile
Single column (left panel above form card); hero stacks (`flex-col`), image below text with badges repositioned per POS (base classes). Details grid 1 col < md. Form card `p-8`.
