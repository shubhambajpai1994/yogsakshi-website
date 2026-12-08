
---

## 13. CLASSES `/classes`

Wrapper: `<div class="w-full bg-white">` → Hero (with slideshow card) → How classes work → Weekly schedule table → Pricing (`#pricing-plans`) → Testimonials (§8).

### 13.1 Hero + slideshow card
```html
<section class="relative pt-24 md:pt-32 pb-16 text-center overflow-hidden">
 <div class="absolute top-0 left-0 w-full h-full pointer-events-none">
  <div class="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-[#B8A47E]/10 to-transparent rounded-full blur-3xl"></div>
  <div class="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#7A8B6E]/10 to-transparent rounded-full blur-3xl"></div></div>
 <div class="absolute top-20 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-0"><img flower-bg-1 class="w-full h-auto"></div>
 <div class="absolute bottom-10 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none z-0"><img flower-bg-2 class="w-full h-auto"></div>
 <div class="max-w-[1440px] mx-auto px-4 md:px-8 relative z-10">
  <div class="relative inline-block mb-10">
    <h1 class="font-family-edensor pt-15 text-[#3E4939] text-[72px] md:text-[120px] lg:text-[160px] leading-[0.8] uppercase tracking-wide wrap-anywhere relative z-10">Classes</h1>
    <div class="absolute -top-4 -right-8 text-[#B8A47E] animate-pulse pt-10"><!-- Sparkles 32 sw1 --></div></div>
  <!-- OfferStrip here with className "mb-6 md:mb-8" (only when offer active) -->
  <div class="relative w-full" onMouseEnter=pause onMouseLeave=resume ref=observeRef>
   <div class="relative w-full min-h-[680px] lg:min-h-[720px] rounded-[28px] md:rounded-[40px] overflow-hidden shadow-[0_20px_50px_rgba(62,73,57,0.18)] border border-[#E8E4DC] bg-[#3E4939]">
    <AnimatePresence> <motion.div key={`${index}:${img}`} initial={reducedMotion?false:{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration: reducedMotion?0:0.8, ease:'easeInOut'}} class="absolute inset-0 w-full h-full">
        <img src="{slide.image}" alt="{slide.alt}" class="w-full h-full object-cover object-[60%_center]"></motion.div></AnimatePresence>
    <div class="absolute inset-0 bg-gradient-to-t from-[#1F261C]/95 via-[#1F261C]/55 to-[#1F261C]/30 pointer-events-none"></div>
    <div class="absolute inset-0 bg-gradient-to-r from-[#1F261C]/95 via-[#1F261C]/65 to-[#1F261C]/10 pointer-events-none"></div>
    <div class="relative z-20 p-6 md:p-10 text-left">
     <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <div class="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/90 text-[#3E4939]"><span class="w-2 h-2 rounded-full bg-[#7A8B6E] shrink-0"></span><span class="font-lato text-[11px] md:text-[12px] font-bold uppercase tracking-wider">Live online yoga · Zoom</span></div>
      <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#3E4939]/85 text-white border border-white/20"><!-- Sparkles 14 sw2 class="text-[#D4C49A] shrink-0" --><span class="font-lato text-[11px] md:text-[12px] font-medium tracking-wide">Led by Certified instructor, 14+ years</span></div></div>
     <div class="space-y-4 max-w-[760px] lg:max-w-[58%] py-12 md:py-16">
      <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#CBBB8E] text-[#3E4939] font-lato text-[11px] uppercase tracking-widest font-bold"><!-- Compass 13 class="shrink-0" --><span>ONLINE GROUP YOGA · MON TO FRI</span></div>
      <h2 class="font-family-edensor text-white text-[34px] sm:text-[44px] md:text-[54px] lg:text-[62px] leading-[1.05] tracking-wide">Your Daily Yoga Practice, Guided Live</h2>
      <p class="font-lato text-[#E8E4DC] text-[14px] md:text-[17px] leading-[1.6] max-w-[620px]">Small-batch live classes …</p>
      <div class="pt-2 md:pt-4 flex flex-wrap items-center gap-4">
        <a href="/checkout" class="inline-flex items-center gap-2 bg-[#CBBB8E] hover:bg-[#D4C49A] text-[#3E4939] font-lato font-bold text-[13px] md:text-[14px] uppercase tracking-widest py-3.5 px-7 rounded-[18px_0_18px_0] transition-colors"><span>Book your class</span><!-- ChevronRight 18 --></a>
        <a href="#pricing-plans" class="inline-flex items-center min-h-11 text-white font-lato text-[14px] md:text-[16px] font-semibold underline underline-offset-4 decoration-white/60 hover:decoration-white">View pricing plans</a></div>
      <p class="inline-flex items-center gap-2 text-white font-lato text-[13px] md:text-[15px]"><!-- ShieldCheck 18 class="text-[#D4C49A] shrink-0" --><span>Small batches · Live posture corrections</span></p>
     </div>
     <ul aria-label="Class facts" class="flex flex-wrap gap-2 text-white font-lato text-[12px] md:text-[14px]">
       <li class="rounded-full bg-white/15 px-4 py-2">60-minute sessions</li><li …>4 batches a day</li><li …>20 classes a month</li><li …>Diet plan on 3 and 6 month plans</li></ul>
     <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-4">
      <div class="flex items-center" aria-label="Background images"><!-- ×5 -->
        <button aria-label="Show image {n}" class="w-11 h-11 flex items-center justify-center cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><span class="h-2 rounded-full {active ? 'w-6 bg-white' : 'w-2 bg-white/50'}"></span></button></div>
      <div class="flex items-center gap-2.5">
        <button aria-label="Pause Slideshow|Play Slideshow" class="w-11 h-11 rounded-full bg-white/20 hover:bg-white/30 border border-white/30 text-white flex items-center justify-center cursor-pointer"><!-- Pause 15 / Play 15 --></button>  <!-- hidden when prefers-reduced-motion -->
        <button aria-label="Previous image" class="(same)"><!-- ChevronLeft 20 --></button>
        <button aria-label="Next image" class="(same)"><!-- ChevronRight 20 --></button></div></div>
    </div></div></div></div></section>
```
- Days chip text = `${daysPrefix} · MON TO FRI` (derived from schedule days). Facts list: sessionFact, `${batches.length} batches a day`, `20 classes a month`, bonuses.heroFact.
- Slideshow: 5 slides from `siteContent.heroes.classesSlides`; auto-advance every **6000 ms** (`setInterval`), paused when: user pressed Pause, mouse over the card, `prefers-reduced-motion`, card <10% visible (IntersectionObserver threshold 0.1), or `document.hidden`. Prev/next wrap around. Crossfade 0.8s easeInOut (AnimatePresence, overlapping).
- Mobile: same card, min-h 680px, badges stack (`flex-col`), controls stack.

### 13.2 How classes work
```html
<section class="max-w-7xl mx-auto px-4 md:px-8 py-12 md:py-20">
 <h2 id="how-classes-work" class="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] text-center mb-8 md:mb-10">How classes work</h2>
 <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 wrap-anywhere bg-[#F7F6F0] border border-[#E8E4DC] rounded-[24px] p-4 md:p-6">
  <!-- card shell ×3 -->
  <article class="min-w-0 bg-white rounded-[24px] p-6 md:p-7 border border-[#E8E4DC]">
   <div class="flex items-center gap-4 mb-6"><div class="w-12 h-12 rounded-full bg-[#EDE7D3] text-[#6B745E] flex items-center justify-center shrink-0"><!-- Users|Clock|Info 24 sw1.5 --></div><h3 id="class-benefits|class-times|class-facts" class="text-[28px] font-family-edensor text-[#3E4939] leading-tight">What you get</h3></div>
   ...
  </article>
 </div>
 <div class="text-center mt-8"><a href="/checkout" class="inline-flex items-center justify-center gap-3 bg-[#3E4939] hover:bg-[#52624C] text-white font-lato font-bold text-[14px] uppercase tracking-widest py-4 px-8 rounded-[18px_0_18px_0] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]">Book your class <!-- ArrowRight 18 --></a></div>
</section>
```
Card 1 "What you get": `<p class="font-lato text-[16px] md:text-[17px] text-[#5A6655] leading-relaxed mb-4">Online group yoga, live on Zoom</p>` + `<ul class="divide-y divide-[#E8E4DC] border-t border-[#E8E4DC] font-lato">` items `<li class="flex items-start gap-3 py-5 text-[16px] md:text-[17px] text-[#3E4939] leading-relaxed"><Check size=19 sw=1.75 class="text-[#887449] shrink-0 mt-1"/><span>…</span></li>`.
Card 2 "Pick your time": `<p class="… mb-5">All times IST · 60 minutes each</p>`, then per group (Morning = AM batches, Evening = PM): `<div class="mb-5 last:mb-0"><h4 class="font-lato text-[13px] font-semibold tracking-widest uppercase text-[#887449] mb-2">Morning</h4><ul aria-label="Morning batches" class="divide-y divide-[#E8E4DC] border-t border-[#E8E4DC] font-lato"><li class="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-3 py-4 text-[16px] leading-relaxed"><span class="text-[#3E4939] font-medium tabular-nums">{slot.replace(' - ',' – ')}</span><span class="text-[#5A6655] text-right">{info==='Sakshi (Holistic Wellness Coach)'?'With Sakshi':info==='Certified Yoga Instructor'?'Certified instructor':info}</span></li></ul></div>`.
Card 3 "At a glance": `<dl class="divide-y divide-[#E8E4DC] font-lato mb-6">` first item `<div class="pb-4"><dt class="text-[13px] font-semibold tracking-widest uppercase text-[#887449] mb-1">Days</dt><dd class="text-[16px] md:text-[17px] text-[#3E4939] leading-relaxed"><span>Monday to Friday</span><span class="block">20 classes a month</span></dd></div>`, then facts (Level / Format) as `<div class="py-4 last:pb-0">…`. Then inclusions box: `<section class="bg-[#3E4939] rounded-[18px] p-5 font-lato"><h4 id="class-plan-inclusions" class="text-[#D4C49A] text-[16px] font-semibold leading-relaxed mb-3">Included in 3 and 6 month plans</h4><ul class="space-y-3 text-white text-[15px] leading-relaxed"><li class="flex items-start gap-2"><Check 17 sw1.75 class="shrink-0 mt-1 text-[#D4C49A]"/><span>Complimentary Diet Plan</span></li>…</ul></section>`.

### 13.3 Weekly class schedule (table, horizontal scroll)
```html
<section class="py-16 md:py-24 bg-[#F9F9F9] relative overflow-hidden">
 <div class="absolute top-10 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-0"><img flower-bg-1></div>
 <div class="absolute bottom-10 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none z-0"><img flower-bg-2></div>
 <div class="max-w-[1440px] mx-auto px-4 md:px-8 relative z-10">
  <h2 class="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] lg:text-[56px] leading-[1.1] text-center mb-4">WEEKLY <span class="text-[#B8A47E]">CLASS SCHEDULE</span></h2>
  <p class="text-center text-[#5A6655] text-[16px] md:text-[17px] mb-12">Online Group Yoga · Live on Zoom · 60 minutes · All times IST</p>
  <div class="overflow-x-auto focus-visible:outline-2 focus-visible:outline-[#3E4939]" tabindex="0" role="region" aria-label="Weekly class schedule; scroll horizontally to see all days">
   <table class="w-full min-w-[1100px] border border-[#E5E5E5] bg-[#F4F4F0] table-fixed">
    <caption class="sr-only">4 online group yoga batches, Monday to Friday, Indian Standard Time</caption>
    <thead><tr class="border-b border-[#E5E5E5]">
      <th scope="col" class="p-4 border-r border-[#E5E5E5] text-[#666666] text-sm font-medium">Time (IST)</th>
      <th scope="col" class="p-4 text-center text-[#666666] text-sm font-medium border-r border-[#E5E5E5] last:border-r-0">Monday</th> … Sunday</tr></thead>
    <tbody><!-- per batch -->
     <tr class="border-b border-[#E5E5E5] last:border-b-0">
      <th scope="row" class="p-4 text-center text-[#666666] text-sm font-medium border-r border-[#E5E5E5]">6:00 - 7:00 AM</th>
      <!-- Mon–Fri (days in schedule.days) -->
      <td class="relative group border-r border-[#E5E5E5] last:border-r-0 p-4 text-center align-middle bg-[#F4F4F0]"><div class="flex min-h-[175px] flex-col items-center justify-center gap-2">
        <h3 class="font-bold text-[#3E4939] uppercase text-sm tracking-wider">Group Yoga</h3>
        <p class="text-[#7A8B6E] text-xs font-medium">Live on Zoom</p>
        <p class="text-[#5A6655] text-xs leading-relaxed">Certified Yoga Instructor</p>
        <a aria-label="Book your class · Monday 6:00 AM online group yoga" href="/checkout?batch=6%3A00%20AM" class="mt-2 inline-flex min-h-11 items-center justify-center rounded-[12px_0_12px_0] bg-[#4A5240] px-4 py-3 text-white hover:bg-[#3E4939] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E4939] transition-colors"><span class="text-[11px] font-bold uppercase tracking-wider">Book your class</span></a></div></td>
      <!-- Sat/Sun (days not in schedule) -->
      <td class="(same td classes)"><span class="text-[#7A8B6E] text-xs">No regular batch</span></td>
     </tr></tbody></table></div>
  <p class="mt-4 text-center text-[#7A8B6E] text-sm">On smaller screens, swipe across the schedule to see all days.</p>
 </div></section>
```
Caption count = `${batches.length}`. Batch link = `/checkout?batch=${encodeURIComponent(batch.time)}`.

### 13.4 Pricing plans `#pricing-plans`
```html
<section id="pricing-plans" class="w-full scroll-mt-24 py-20 md:py-28 bg-gradient-to-br from-[#F5F3EE] via-[#FAF9F6] to-[#F0EDE6] relative overflow-hidden">
 <div class="absolute inset-0 overflow-hidden pointer-events-none">
  <div class="absolute top-20 left-[5%] w-40 h-40 rounded-full bg-gradient-to-br from-[#3E4939]/8 to-[#7A8B6E]/5 blur-2xl animate-pulse"></div>
  <div class="absolute bottom-32 right-[8%] w-32 h-32 rounded-full bg-gradient-to-br from-[#B8A47E]/12 to-[#7A8B6E]/8 blur-xl animate-[pulse_5s_ease-in-out_infinite]"></div>
  <div class="absolute top-1/2 right-[3%] w-36 h-36 rounded-full bg-gradient-to-tl from-[#3E4939]/6 to-[#B8A47E]/10 blur-2xl animate-[pulse_6s_ease-in-out_infinite_1s]"></div>
  <div class="absolute top-[30%] left-[20%] w-20 h-20 rounded-full bg-[#B8A47E]/8 blur-lg animate-[pulse_7s_ease-in-out_infinite]"></div></div>
 <svg class="absolute top-16 left-[3%] w-32 h-32 opacity-[0.08] drop-shadow-sm" viewBox="0 0 100 100"><!-- lotus + circle r8 #B8A47E op .5 --></svg>
 <div class="absolute top-0 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-10"><img alt="" class="w-full h-auto" src="/images/b-1.png"></div>
 <div class="absolute bottom-0 right-0 translate-x-1/3 w-[120px] md:w-[200px] opacity-10 z-0 pointer-events-none"><img alt="" class="w-full h-auto" src="/images/b-3.png"></div>
 <div class="max-w-[92%] md:max-w-[85%] lg:max-w-[80%] mx-auto relative z-20"><div class="flex flex-col lg:flex-row gap-10 lg:gap-14">
  <!-- LEFT: intro + details -->
  <div class="w-full lg:w-[38%] min-w-0 flex flex-col">
   <div class="text-left mb-6">
    <div class="inline-flex items-center gap-2 mb-4"><span class="w-8 h-[2px] bg-gradient-to-r from-[#B8A47E] to-[#3E4939]"></span><span class="text-[#B8A47E] font-lato text-[11px] uppercase tracking-[0.2em] font-bold">Pricing Plans</span></div>
    <h2 class="font-lato text-[26px] md:text-[30px] font-bold text-[#3E4939] leading-tight mb-5 text-balance">Practice yoga from the comfort of your home</h2>
    <p class="inline-flex max-w-full items-center gap-2 rounded-full border border-[#B8A47E]/60 bg-[#ECE7D5] px-4 py-2 text-[#3E4939] font-lato text-[12px] md:text-[13px] font-semibold leading-relaxed"><!-- BadgeCheck 18 sw1.75 shrink-0 --><span>Certified instructor · 14+ years experience</span></p></div>
   <dl aria-label="Class details" class="bg-white rounded-3xl px-5 md:px-6 divide-y divide-[#E3E1D8]"><!-- ×4: Clock/Duration, CalendarDays/Schedule, ChartNoAxesColumnIncreasing/Level, Video/Format -->
    <div class="flex items-center gap-4 py-5 md:py-6"><span class="flex h-11 w-11 md:h-12 md:w-12 shrink-0 items-center justify-center rounded-full bg-[#ECE7D5] text-[#727A59]"><!-- icon 23 sw1.75 --></span>
     <div class="min-w-0 font-lato"><dt class="text-[#887449] text-[11px] md:text-[12px] uppercase tracking-[0.12em] font-semibold mb-1">Duration</dt><dd class="text-[#3E4939] text-[16px] md:text-[18px] font-bold leading-snug">60-minute live sessions</dd></div></div>
   </dl>  <!-- Schedule value: "Mon to Fri · 20 classes a month" -->
  </div>
  <!-- RIGHT: cards -->
  <div class="w-full lg:w-[62%]">
   <div class="grid grid-cols-1 md:grid-cols-2 gap-6"> [1 Month] [3 Month] [6 Month (highlight)] [Bonuses] </div>
   <p class="font-lato text-[12px] leading-relaxed text-[#5A6655] mt-4">Monthly equivalents are rounded down. Full plan total is paid upfront; savings compare with ₹3,999 paid monthly.</p>
  </div></div></div>
 <div class="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[#EDE9E0]/40 to-transparent pointer-events-none"></div>
</section>
```
**Normal plan card:**
```html
<article aria-label="1 Month Plan" class="group relative rounded-[28px] p-7 md:p-8 flex flex-col items-center text-center transition-all duration-500 ease-out overflow-hidden bg-white/90 backdrop-blur-sm border border-[#E8E4DC]/80 shadow-[0_8px_32px_rgba(62,73,57,0.08)] hover:shadow-[0_24px_60px_rgba(62,73,57,0.2)] hover:-translate-y-2 ">
 <div class="absolute inset-0 rounded-[28px] opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-[#B8A47E]/8 via-transparent to-[#3E4939]/5"></div>
 <div class="relative z-10 w-full flex flex-col flex-1">
  <h3 class="font-lato font-bold text-[17px] md:text-[19px] uppercase tracking-[0.1em] mb-5 mt-4 text-[#3E4939]">1 Month Plan</h3>
  <div class="mb-5 relative flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
    <!-- offer only: --><span class="font-lato text-[18px] md:text-[20px] text-[#5A6655]"><span class="sr-only">Earlier price </span><s>₹X</s></span>
    <span class="font-family-edensor text-[48px] md:text-[56px] font-bold leading-none text-[#3E4939]">₹3,999</span></div>
  <div class="font-lato text-[14px] leading-relaxed mb-6 text-[#5A6655]">
    <!-- offer only: --><p class="font-bold mb-2">Pay for 3 months · practise for 4 (1 free)</p>
    <!-- 1-month: --><p>20 live classes</p>
    <!-- 3/6-month: --><div class="flex flex-wrap items-center justify-center gap-2"><span>₹3,333/month</span><span class="rounded-full px-3 py-1 font-bold text-[#3E4939] bg-[#ECE7D5]">Save 17%</span></div>
    <!-- bonus plans: --><p class="flex items-center justify-center gap-2 mt-3 mb-2"><!-- Gift 18 sw1.75 shrink-0 --><span>Diet plan + flexible slots</span></p></div>
  <a href="/checkout?plan=1-month" class="group/btn relative flex items-center justify-center gap-3 w-full py-4 px-6 rounded-xl mt-auto transition-all duration-400 overflow-hidden bg-gradient-to-r from-[#3E4939]/5 to-[#3E4939]/10 hover:from-[#3E4939] hover:to-[#4A5744] border border-transparent hover:border-[#3E4939]">
    <div class="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/15 to-transparent"></div>
    <span class="font-lato font-bold text-[12px] uppercase tracking-[0.15em] transition-colors duration-300 relative z-10 text-[#3E4939] group-hover/btn:text-white">Book your class</span>
    <svg width="20" height="10" viewBox="0 0 20 10" fill="none" class="group-hover/btn:translate-x-1.5 transition-all duration-300 relative z-10 text-[#3E4939] group-hover/btn:text-white"><path d="M19.5 5L15 0.5M19.5 5L15 9.5M19.5 5H0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
 </div>
 <div class="absolute top-5 right-5 w-6 h-6 opacity-15 text-[#B8A47E]"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L13.09 7.26L18 5L15.45 9.12L20.71 10.21L15.45 11.29L18 15L13.09 12.74L12 18L10.91 12.74L6 15L8.55 10.88L3.29 9.79L8.55 8.71L6 5L10.91 7.26L12 2Z"/></svg></div>
</article>
```
**Highlight (6 Month) card** differences: article bg `bg-gradient-to-br from-[#3E4939] via-[#4A5744] to-[#3E4939] text-white shadow-[0_20px_50px_rgba(62,73,57,0.3)] hover:shadow-[0_24px_60px_rgba(62,73,57,0.2)] hover:-translate-y-2 pt-12 md:pt-14` (no border/backdrop); hover overlay `bg-gradient-to-t from-[#B8A47E]/15 to-transparent`; ribbon `<div class="absolute top-0 left-1/2 -translate-x-1/2 z-20 rounded-b-2xl bg-[#CBBB8E] text-[#3E4939] text-[10px] md:text-[11px] font-bold uppercase tracking-[0.15em] px-5 py-2">Best Value</div>`; title/price `text-white`; detail text `text-[#F0EBDD]`; Save pill `bg-[#CBBB8E]`; button `… bg-[#CBBB8E] hover:bg-[#D8C99F] border border-transparent text-[#3E4939]` with span/svg `text-[#3E4939]` (no hover colour change); corner star `text-white`.
**Bonuses card** (same shell as normal card): inner `<div class="flex flex-col items-center h-full py-3"><h3 class="font-lato text-[#3E4939] font-bold text-[20px] md:text-[22px] uppercase tracking-[0.1em] mb-2">Bonuses</h3><p class="font-lato text-[#887449] text-[12px] uppercase tracking-[0.06em] mb-5">Included in 3 and 6 month plans</p><ul class="w-full divide-y divide-[#E3E1D8] border-t border-[#E3E1D8] text-left"><li class="flex items-center gap-3 py-4 text-[#3E4939] text-[15px] md:text-[16px] font-lato"><span class="w-9 h-9 rounded-full bg-[#ECE7D5] text-[#727A59] flex items-center justify-center shrink-0"><Check 18 sw1.75/></span><span class="font-medium">Complimentary Diet Plan</span></li>…</ul></div>` (no corner star).
**Plan display math** (no offer): `perMonth = floor(amount/months)` (shown for months>1, formatted ₹ with en-IN grouping, e.g. ₹3,333/month); `save% = round((1 - amount/(oneMonthAmount*months))*100)` (only if >0); footnote "Monthly equivalents are rounded down. Full plan total is paid upfront; savings compare with ₹3,999 paid monthly." **With offer**: `total = months + extraMonths`; `perMonth = floor(amount/total)` labelled "per month of practice" (`₹X per month of practice`); `save% = round((1 - amount/oldPricePaise)*100)`; freeMonthsLine `Pay for {N months} · practise for {total} ({extra} free)`; footnote "Savings compare with the earlier price shown crossed out."
Loading/error: error text "Pricing is currently unavailable. Please contact us before booking."
Layout: lg → left column 38% / cards 62% (2×2 grid); <lg stacked; <md cards single column.

### 13.5 Testimonials (§8)
