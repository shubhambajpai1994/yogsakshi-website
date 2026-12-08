
---

## 8. Shared section: Testimonials (`components/Testimonials.tsx`)
Used on Home (after stats) and Classes (end). Data: `GET /api/testimonials` with `{cache:'no-store'}`; filter items with non-empty `text` and `author`. Page size **3**, `page` state clamps to `[0, totalPages-1]`. No autoplay, no animation.
```html
<section class="w-full relative py-16 md:py-20 overflow-hidden">
 <div class="absolute top-0 left-0 w-[150px] md:w-[300px] pointer-events-none select-none z-99 opacity-20"><img src="/images/b-2.png" alt="" class="w-full h-auto object-contain"></div>
 <div class="absolute bottom-[-50px] right-0 w-[120px] md:w-[300px] pointer-events-none select-none z-99 opacity-20"><img src="/images/b-3.png" alt="" class="w-full h-auto object-contain"></div>
 <div class="max-w-[95%] md:max-w-[77%] mx-auto px-6 relative z-10">
  <h2 class="font-family-edensor text-[#3E4939] font-bold text-[36px] md:text-[48px] lg:text-[56px] uppercase text-center mb-8">Testimonials</h2>
  <!-- loading: <p role="status" class="text-center text-[#3E4939]">Loading testimonials…</p>
       error:   <p role="alert" class="text-center text-[#3E4939]">Testimonials are currently unavailable. Please try again later.</p>
       empty:   <p class="text-center text-[#3E4939]">New student feedback will appear here.</p> -->
  <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
   <!-- ×3 -->
   <figure class="min-w-0 bg-[#F5F3EE] rounded-2xl shadow-md px-6 sm:px-8 lg:px-6 xl:px-8 py-10 hover:shadow-lg transition-shadow duration-300 flex flex-col">
     <span aria-hidden="true" class="font-family-edensor text-[#B8A47E] text-[64px] leading-[0.6] mb-4">“</span>
     <blockquote class="flex-1 whitespace-pre-line text-[17px] md:text-[18px] text-[#3E4939] leading-relaxed mb-8">{text.replace(/\bsakshi\b/gi,'Sakshi')}</blockquote>
     <figcaption class="border-t border-[#E8E4DC] pt-5">
       <p class="font-lato font-bold text-[13px] uppercase tracking-[0.12em] text-[#3E4939]">{titleCase(author)}</p>
       <!-- if city --><p class="font-lato text-[13px] text-[#7A8B6E] mt-1">{titleCase(city)}</p>
     </figcaption></figure>
  </div>
  <div class="flex flex-col items-center gap-4 mt-12">
   <div class="flex items-center justify-center gap-4 md:gap-8">
     <button class="px-4 md:px-6 py-2 border rounded-md font-lato font-bold text-[12px] md:text-[13px] uppercase tracking-[0.1em] disabled:opacity-20 hover:bg-gray-100 transition bg-white" disabled>← Previous</button>
     <span class="font-lato font-bold text-[12px] md:text-[13px] uppercase tracking-[0.1em] text-[#5A6655]">1 / 8</span>
     <button class="(same)">Next →</button></div>
   <a href="https://www.instagram.com/stories/highlights/18088147622626547/" target="_blank" rel="noopener noreferrer" class="font-lato text-[15px] text-[#3E4939] underline underline-offset-4 text-center focus-visible:outline-2 focus-visible:outline-offset-4">See more feedback on Instagram</a>
 </div></div></section>
```
`titleCase = s => s.trim().replace(/\S+/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase())`.
Mobile: single column; still 3 cards per page stacked.

## 9. Shared section: ContactSection (`components/ContactSection.tsx`)
Used on Home and About (end of page).
```html
<section class="relative w-full py-14 md:py-20 overflow-hidden">
 <div class="absolute top-0 left-0 w-[120px] md:w-[250px] opacity-20 pointer-events-none z-0"><img alt="" class="w-full h-auto" src="/images/flower-bg-1.png"></div>
 <div class="absolute bottom-0 right-0 w-[120px] md:w-[250px] opacity-20 pointer-events-none z-0"><img alt="" class="w-full h-auto" src="/images/flower-bg-2.png"></div>
 <div class="absolute top-0 left-0 w-[400px] h-[400px] opacity-[0.03] pointer-events-none"><!-- blob svg (see 2.4) class="w-full h-full" --></div>
 <div class="max-w-[95%] md:max-w-[85%] lg:max-w-[80%] mx-auto relative z-10">
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
   <div>
    <div class="mb-10">
     <div class="inline-flex items-center gap-2 mb-4"><span class="w-8 h-[1px] bg-[#B8A47E]"></span><span class="text-[#B8A47E] font-lato text-[12px] uppercase tracking-[0.2em] font-bold">Get In Touch</span></div>
     <h2 class="font-family-edensor text-[#3E4939] text-[40px] md:text-[56px] leading-[1.1] mb-6">Let's Start Your<br><span class="text-[#B8A47E]">Yoga Journey</span></h2>
     <p class="text-[16px] md:text-[17px] text-[#5A6655] leading-relaxed max-w-[500px]">Have questions about our online group yoga classes? We'd love to hear from you.</p>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2 gap-4 mb-10">
     <a href="mailto:yogsakshi26@gmail.com" class="group flex items-center gap-4 p-4 bg-white rounded-2xl border border-[#E8E4DC] hover:border-[#B8A47E] transition-all duration-300 hover:shadow-md">
       <div class="w-10 h-10 rounded-full bg-[#3E4939]/5 flex items-center justify-center group-hover:bg-[#3E4939] transition-colors duration-300"><!-- lucide Mail size 18 class="text-[#3E4939] group-hover:text-white transition-colors" --></div>
       <div><p class="text-[11px] uppercase text-[#B8A47E] font-bold tracking-wider mb-0.5">Email Us</p><p class="text-[#3E4939] font-medium text-[14px]">yogsakshi26@gmail.com</p></div></a>
     <a href="tel:+917893751525" class="(same)"> <!-- lucide Phone --> "Call Us" / "+91 78937 51525" </a>
    </div>
    <div class="bg-white rounded-[32px] p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-[#E8E4DC]"><div class="space-y-6">
      <a class="w-full block text-center cursor-pointer bg-[#3E4939] text-white font-bold text-[13px] uppercase tracking-[0.1em] py-4 rounded-xl hover:bg-[#2c3329] transition-all duration-300 gap-2 group" href="/checkout"><span>Book your class</span></a>
    </div></div>
   </div>
   <div class="relative h-full min-h-[500px] hidden lg:block"><div class="relative group h-full">
     <div class="absolute -top-4 -right-4 -bottom-4 -left-4 border border-[#B8A47E]/20 rounded-[40px] transform rotate-1 group-hover:rotate-0 transition-transform duration-700"></div>
     <div class="relative z-10 rounded-[32px] overflow-hidden shadow-2xl h-full">
       <div class="absolute inset-0 bg-gradient-to-t from-[#3E4939]/20 to-transparent mix-blend-multiply opacity-60 group-hover:opacity-20 transition-opacity duration-500 z-10"></div>
       <img alt="Contact Us" class="absolute inset-0 w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-[2s]" src="/images/contatPage.png"></div>
     <div class="absolute -bottom-6 -left-6 bg-white p-5 rounded-[24px] shadow-xl border border-[#E8E4DC] flex items-center gap-4 z-20 animate-float-slow">
       <div class="w-10 h-10 rounded-full bg-[#3E4939]/10 flex items-center justify-center text-[#3E4939]"><!-- lucide MapPin size 20 --></div>
       <div><p class="font-bold text-[#3E4939] text-[14px]">Online Classes</p><p class="text-[#7A8B6E] text-[11px] uppercase tracking-wider">Worldwide Access</p></div></div>
   </div></div>
   <style>@keyframes float-slow { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(5px, -10px); } } .animate-float-slow { animation: float-slow 6s ease-in-out infinite; }</style>
  </div></div></section>
```
Image column hidden below lg.

## 10. Shared section: InstagramSection (`components/InstagramSection.tsx`)
Used on Home (last section) and Contact Us. Data: `GET /api/instagram/feed`, keep valid items (`_id`,`url`,`image` strings), max 6. **Fallback** if fetch fails or empty: curated list
`[{url:"https://www.instagram.com/reel/C3XpbPASXxw/",image:"/images/reel1.jpg"},{…/reel/C2YiKCQyeup/, "/images/reel22.png"},{…/reel/C3TsUlZS8zD/,"/images/reel3.jpg"},{…/reel/C3Oi2DASbY_/,"/images/reel4.jpg"},{…/reel/C1vgwB3ygDR/,"/images/reel5.jpg"},{…/reel/C0xq7fZSumv/,"/images/reel6.jpg"}]` (alt for curated: `Yoga practice shared by @yog_sakshi, post N`). Link aria-label: `View ${alt || `yoga post ${n} from @yog_sakshi`} on Instagram`.
```html
<section class="w-full py-16 md:py-24 bg-[#F5F3EE] overflow-hidden relative">
 <div class="absolute top-20 left-[5%] w-20 h-20 rounded-full bg-[#3E4939]/5"></div>
 <div class="absolute bottom-16 right-[8%] w-14 h-14 rounded-full bg-[#AEA17E]/10"></div>
 <div class="absolute bottom-0 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none z-0"><img alt="" class="w-full h-auto" src="/images/flower-bg-2.png"></div>
 <div class="absolute top-30 left-0 w-[120px] md:w-[300px] opacity-20 pointer-events-none z-0"><img alt="" class="w-full h-auto" src="/images/flower-bg-1.png"></div>
 <svg class="absolute bottom-10 left-[3%] w-24 h-24 opacity-[0.06]"><!-- lotus, 5 paths #3E4939, no circle --></svg>
 <div class="max-w-[95%] md:max-w-[92%] mx-auto relative z-10">
  <div class="grid grid-cols-1 lg:grid-cols-4 gap-8 lg:gap-10 items-center">
   <div class="lg:col-span-1 flex flex-col items-center lg:items-end pr-0 lg:pr-8">
     <div class="w-16 h-16 rounded-full bg-gradient-to-br from-[#3E4939] to-[#7A8B6E] flex items-center justify-center mb-6 shadow-lg"><!-- IG glyph 28px stroke white strokeWidth 1.5 --></div>
     <h2 class="font-family-edensor text-[#3E4939] font-bold text-[48px] md:text-[72px] lg:text-[60px] xl:text-[72px] 2xl:text-[90px] leading-[0.95] tracking-wide uppercase text-center lg:text-right"><span class="block">INSTA</span><span class="block">GRAM</span></h2>
     <p class="font-lato text-[#7A8B6E] text-[14px] md:text-[16px] leading-[1.5em] mb-8 uppercase tracking-[0.15em] font-semibold">Follow Our Journey</p>
     <a href="https://www.instagram.com/yog_sakshi/" target="_blank" rel="noopener noreferrer" class="mt-4 inline-flex items-center gap-2 bg-white px-5 py-3 rounded-full border border-[#E8E4DC] hover:border-[#3E4939] hover:shadow-md transition-all duration-300 group"><span class="font-lato text-[#3E4939] text-[13px] font-semibold">@yog_sakshi</span><svg width="14" height="14" class="text-[#3E4939] group-hover:translate-x-1 transition-transform duration-300"><!-- ↗ arrow path --></svg></a>
   </div>
   <div class="lg:col-span-3">
    <div class="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-5">
     <!-- ×6 -->
     <a href="{url}" target="_blank" rel="noopener noreferrer" class="relative w-full aspect-square overflow-hidden group cursor-pointer rounded-[16px] md:rounded-[20px] shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
       <img alt="{alt}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" src="{image}">
       <div class="absolute inset-0 bg-gradient-to-t from-[#3E4939]/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
       <div class="absolute inset-0 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
         <div class="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center mb-2 border border-white/30"><!-- IG glyph 24px stroke white --></div>
         <span class="text-white text-[12px] font-lato tracking-wider uppercase">View Post</span></div>
       <div class="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-md"><svg width="14" height="14" class="text-[#3E4939]"><!-- ↗ --></svg></div>
     </a>
    </div>
    <div class="mt-8 text-center"><a href="https://www.instagram.com/yog_sakshi/" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-3 bg-[#3E4939] text-white font-bold text-[12px] md:text-[13px] uppercase tracking-[0.12em] py-4 px-8 rounded-[15px_0_15px_0] hover:bg-[#2c3329] hover:shadow-lg transition-all duration-300"><!-- IG glyph 18 stroke currentColor -->Follow Us on Instagram</a></div>
   </div></div></div></section>
```

---

## 11. HOME `/`

Order inside `<main>`: [OfferStrip (only if active)] → Hero → Practice cards → Founder → Stats → **Testimonials** → Authentic practice → Class schedule → **ContactSection** → **InstagramSection**. Then footer.

### 11.1 Hero (3 separate layouts: lg+, md only, mobile)
Section: `relative pt-20 w-full overflow-x-clip bg-[#F5F3EE]` (`pt-20` omitted when OfferStrip renders above).
**Parallax (framer-motion, lg layout only):** `const {scrollYProgress} = useScroll({target: sectionRef, offset:['start start','end start']})`; image wrapper `style={{x: useTransform(scrollYProgress,[0,1],[0,200])}}`; text wrapper `style={{x: useTransform(scrollYProgress,[0,1],[0,-200])}}` (both `motion.div`). So on scroll, image drifts right and title drifts left.

**lg+ (`hidden lg:block relative min-h-[100vh]`):**
```html
<motion.div class="pt-45 absolute right-0 top-1/2 -translate-y-1/2 w-[50%] z-10" style={{x:imgX}}>
 <div class="animate-scale-in delay-200 relative bg-[#D5D0C8] rounded-sm">
  <img alt="Yoga pose" class="w-full h-[500px] object-contain rounded-sm" src="/images/yoga-hero-white.png">
  <div class="absolute -top-6 left-[70%] -translate-x-1/2 bg-[#F5F3EE] rounded-[16px] px-4 py-3 shadow-md flex items-center gap-3 animate-float-slow border border-[#D4CFC4]">
    <div class="w-9 h-9 rounded-full bg-[#3E4939]/10 flex items-center justify-center"><!-- "people" svg 18 --></div>
    <div><p class="font-bold text-[#3E4939] text-base leading-tight font-family-edensor">100k+</p><p class="text-[#7A8B6E] text-xs font-family-lato">Followers across countries</p></div></div>
  <div class="absolute top-[70%] -translate-y-1/2 -left-12 bg-[#F5F3EE] rounded-[16px] px-4 py-3 shadow-md flex items-center gap-3 animate-float-slow border border-[#D4CFC4]">
    <div class="w-9 h-9 …same"><!-- "star" svg 18 --></div>
    <div><p (same)>14+</p><p (same)>Years Of Experience</p></div></div>
 </div></motion.div>
<motion.div class="relative z-20 pt-[10vh]" style={{x:textX}}>
 <div class="absolute bottom-[-250px] w-[320px] pointer-events-none select-none"><img alt="" class="w-full h-auto" src="/images/flower-bg-1.png"></div>
 <h1 class="pt-13 font-family-edensor text-[#3E4939] uppercase leading-[0.92] animate-fade-in-up">
   <span class="ps-35 block text-[10vw] xl:text-[11vw] 2xl:text-[10vw] tracking-wide">yog sakshi</span>
   <span class="ps-75 block text-[10vw] xl:text-[11vw] 2xl:text-[10vw] tracking-wide animate-fade-in-up delay-200">studio</span></h1>
 <p class="pl-[22%] font-lato text-[#AEA17E] font-bold text-[16px] uppercase tracking-[0.25em] animate-fade-in-up delay-300">by Sakshi Dubey</p>
</motion.div>
```
Composition: giant two-line olive Edensor title overlapping a warm-grey image block on the right half; "STUDIO" indented further right (staircase); gold byline below; flower outline bottom-left.
Badge SVGs (stroke `#3E4939`, width 1.5):
- people: `<circle cx="12" cy="6" r="3"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M12 9V12M12 12L6 16M12 12L18 16" stroke-linecap="round"/>`
- star: `<path d="M12 3L14.5 8.5L21 9.5L16.5 14L17.5 21L12 18L6.5 21L7.5 14L3 9.5L9.5 8.5L12 3Z" stroke-linecap="round" stroke-linejoin="round"/>`

**md only (`hidden md:block lg:hidden relative min-h-[75vh]`):** no parallax.
```html
<div class="absolute right-0 top-1/2 -translate-y-1/2 w-[45%] z-10 animate-scale-in delay-200"><div class="relative bg-[#D5D0C8] rounded-sm">
  <img class="w-full h-[350px] object-contain rounded-sm" …>
  badge1: "absolute -top-5 left-[60%] -translate-x-1/2 bg-[#F5F3EE] rounded-[16px] px-3 py-2 shadow-md flex items-center gap-2 animate-float-slow border border-[#D4CFC4]"; icon circle "w-8 h-8 …"; svg 16; value "font-bold text-[#3E4939] text-sm leading-tight font-family-edensor"; label "text-[#7A8B6E] text-[10px] font-family-lato"
  badge2: "absolute top-[65%] -translate-y-1/2 -left-10 …(same as badge1 rest)"
</div></div>
<div class="relative z-20 pt-[10vh] pl-[5%]">
  <div class="absolute bottom-[-120px] left-[2%] w-[180px] opacity-15 pointer-events-none select-none"><img flower-bg-1 class="w-full h-auto"></div>
  <h1 class="pt-8 font-family-edensor text-[#3E4939] uppercase leading-[0.92] animate-fade-in-up"><span class="ps-8 block text-[11vw] tracking-wide">yog sakshi</span><span class="ps-20 block text-[11vw] tracking-wide animate-fade-in-up delay-200">studio</span></h1>
  <p class="mt-4 pl-[15%] font-lato text-[#AEA17E] font-bold text-[13px] uppercase tracking-[0.25em] animate-fade-in-up delay-300">by Sakshi Dubey</p></div>
```
**mobile (`md:hidden flex flex-col pb-10`):**
```html
<div class="pt-6 px-5 relative z-20">
  <div class="absolute bottom-[-80px] left-0 w-[120px] opacity-15 pointer-events-none select-none"><img flower-bg-1 class="w-full h-auto"></div>
  <h1 class="font-family-edensor text-[#3E4939] uppercase leading-[0.92] animate-fade-in-up text-center"><span class="block text-[15vw] tracking-wide">yog sakshi</span><span class="block text-[15vw] tracking-wide delay-200">studio</span></h1>
  <p class="mt-3 text-center font-lato text-[#AEA17E] font-bold text-[11px] uppercase tracking-[0.25em] animate-fade-in-up delay-300">by Sakshi Dubey</p></div>
<div class="mt-6 mx-4 animate-scale-in delay-200"><div class="relative bg-[#D5D0C8] rounded-sm">
  <img class="w-full h-[300px] object-contain rounded-sm" …>
  badge1: "absolute -top-4 right-4 bg-[#F5F3EE] rounded-[14px] px-3 py-2 shadow-md flex items-center gap-2 animate-float-slow border border-[#D4CFC4]"; icon "w-7 h-7 rounded-full bg-[#3E4939]/10 flex items-center justify-center" svg 14; value "font-bold text-[#3E4939] text-xs leading-tight font-family-edensor" "100k+"; label "text-[#7A8B6E] text-[9px] font-family-lato" "Followers"
  badge2: "absolute -bottom-4 left-4 …same" "14+" / "Years Experience"
</div></div>
```
(Text in markup is lowercase "yog sakshi"/"studio"; CSS uppercases. Mobile uses the *Short* stat labels.)

### 11.2 Practice cards ("pillars")
```html
<section class="relative w-full py-12 md:py-24 bg-[#F5F3EE] overflow-hidden">
 <div class="absolute left-[-20px] top-[-10px] w-[140px] md:w-[21%] h-auto pointer-events-none z-10"><img alt="Yoga class" class="w-full h-auto object-contain opacity-20" src="/images/yoga-class-image-2.png"></div>
 <div class="absolute right-[-20px] top-[-10px] w-[140px] md:w-[20%] h-auto pointer-events-none z-10"><img alt="Yoga class" class="w-full h-auto object-contain opacity-20" src="/images/yoga-class-image-1.png"></div>
 <div class="relative max-w-[95%] md:max-w-[77%] mx-auto"><div class="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
  <!-- ×4, icons: /images/hatha.png, /images/ashtanga-icon.svg, /images/prenatal.png, /images/sound-healing-icon.svg -->
  <a class="flex flex-col items-center text-center group" href="/classes">
   <div class="mb-4 md:mb-6 flex items-center justify-center w-20 h-20 md:w-24 md:h-24 cursor-pointer">
     <div class="w-16 h-16 md:w-20 md:h-20 bg-[#afa99a] transition-all duration-300 ease-in-out group-hover:bg-[#8B7355] group-hover:scale-110"
          style="mask-image:url(ICON);-webkit-mask-image:url(ICON);mask-size:contain;-webkit-mask-size:contain;mask-repeat:no-repeat;-webkit-mask-repeat:no-repeat;mask-position:center;-webkit-mask-position:center"></div></div>
   <h3 class="font-lato text-[#3E4939] font-bold text-[15px] uppercase tracking-[0.05em] leading-[1.4em] mb-2 md:mb-4 group-hover:text-[#8B7355] transition-colors">Asana &amp; Strength</h3>
   <div class="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em]"><p>Core stability, posture, and full-body stamina.</p></div>
  </a></div></div></section>
```
Icons are rendered as CSS **masks** tinted `#afa99a` (hover `#8B7355` + scale 110). Mask is set to `none` until the image has loaded.

### 11.3 Founder ("Meet the Founder")
```html
<section class="w-full py-12 md:py-2 bg-white relative overflow-hidden">
 <div class="absolute top-16 left-[5%] w-24 h-24 rounded-full bg-[#3E4939]/5 animate-pulse"></div>
 <div class="absolute bottom-20 right-[8%] w-16 h-16 rounded-full bg-[#AEA17E]/8"></div>
 <div class="absolute top-1/2 right-[3%] w-12 h-12 rounded-full bg-[#7A8B6E]/5"></div>
 <svg class="absolute top-20 right-[4%] w-28 h-28 opacity-[0.06]" viewBox="0 0 100 100"><!-- lotus #3E4939 + circle #AEA17E op .4 --></svg>
 <div class="max-w-[95%] md:max-w-[80%] mx-auto relative z-10"><div class="flex flex-col lg:flex-row gap-8 lg:gap-0 items-center">
  <div class="w-full lg:w-[47%] mb-8 lg:mb-0 relative group">
   <div class="absolute inset-0 bg-gradient-to-br from-[#B8A47E]/20 to-[#7A8B6E]/10 rounded-tl-[96px] md:rounded-tl-[192px] rounded-br-[48px] md:rounded-br-[96px] -translate-x-3 -translate-y-3 group-hover:translate-x-0 group-hover:translate-y-0 transition-all duration-700 z-0"></div>
   <img alt="Sakshi Dubey - Yoga Instructor" class="relative z-10 w-full h-auto object-cover rounded-tl-[96px] md:rounded-tl-[192px] rounded-br-[48px] md:rounded-br-[96px] shadow-xl group-hover:shadow-2xl transition-all duration-500" src="/images/sakshi.JPG">
   <div class="absolute -bottom-4 -right-4 z-20 bg-white p-3 rounded-full shadow-lg border border-[#E8E4DC] group-hover:scale-110 transition-transform duration-300"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3E4939" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17L4 12"/></svg></div>
  </div>
  <div class="relative w-full lg:w-[53%] flex flex-col justify-center px-4 md:px-8 lg:px-16 py-6 md:py-12">
   <div class="pe-30 absolute top-1/2 -translate-y-1/2 right-0 translate-x-1/2 pointer-events-none select-none z-0"><img alt="" class="w-[150px] md:w-[450px] h-auto object-contain opacity-20" src="/images/b-1.png"></div>
   <div class="relative z-10">
    (Eyebrow A "Meet the Founder")
    <h2 class="font-family-edensor text-[#3E4939] font-bold text-[36px] md:text-[48px] lg:text-[56px] uppercase tracking-wide mb-3 leading-[1.1]">Sakshi Dubey</h2>
    <p class="font-lato text-[#7A8B6E] text-[14px] md:text-[16px] leading-[1.5em] mb-8 uppercase tracking-[0.15em] font-semibold">Holistic Wellness Coach</p>
    <div class="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.75em] mb-10 max-w-[480px] space-y-4 wrap-anywhere">
      <p>{paragraph 1}</p><p>{paragraph 2}</p>
      <p class="italic text-[#3E4939] border-l-4 border-[#B8A47E]/30 pl-4">"{quote}"</p></div>   <!-- straight double quotes wrap the quote -->
    <div class="flex flex-wrap gap-4 mb-10"><!-- 4 social circles (light variant) --></div>
    <a href="/about" class="group inline-flex items-center gap-4 font-lato font-bold text-[#3E4939] text-[12px] uppercase tracking-[0.12em] hover:text-[#B8A47E] transition-colors w-fit"><span>Read Full Story</span>
      <div class="w-10 h-10 rounded-full bg-[#F5F3EE] group-hover:bg-[#3E4939] flex items-center justify-center transition-all duration-300"><svg width="18" height="18" class="text-[#3E4939] group-hover:text-white transition-colors duration-300"><!-- ↗ --></svg></div></a>
 </div></div></div></div></section>
```

### 11.4 Stats band
```html
<section class="w-full bg-[#3E4939] py-16 md:py-20 relative overflow-hidden">
 <div class="absolute top-0 left-0 w-full h-full opacity-10">
  <div class="absolute top-10 left-[10%] w-24 h-24 rounded-full border border-white/20"></div>
  <div class="absolute bottom-10 right-[15%] w-32 h-32 rounded-full border border-white/20"></div>
  <div class="absolute top-1/2 left-[50%] w-16 h-16 rounded-full border border-white/10"></div></div>
 <svg class="absolute left-8 top-1/2 -translate-y-1/2 w-20 h-20 opacity-[0.08]" viewBox="0 0 100 100"><!-- lotus 5 paths fill white --></svg>
 <svg class="absolute right-8 top-1/2 -translate-y-1/2 w-20 h-20 opacity-[0.08]" …same></svg>
 <div class="max-w-[90%] md:max-w-[77%] mx-auto relative z-10"><div class="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6 xl:gap-12">
  <!-- ×4 -->
  <div class="text-center group">
   <div class="w-14 h-14 mx-auto mb-4 rounded-full bg-white/10 flex items-center justify-center text-[#AEA17E] group-hover:bg-white/20 transition-colors duration-300"><svg width="28" height="28" viewBox="0 0 24 24" fill="none"><!-- icon --></svg></div>
   <h3 class="font-family-edensor text-[#F5F3EE] text-4xl md:text-5xl xl:text-6xl font-bold mb-2 tracking-wide">200k+</h3>
   <p class="text-[#AEA17E] text-[14px] sm:text-[16px] md:text-[17px] uppercase tracking-[0.15em]">Satisfied Clients</p>
   <div class="w-12 h-[2px] bg-[#AEA17E]/30 mx-auto mt-4 group-hover:w-20 transition-all duration-300"></div></div>
 </div></div></section>
```
Icons (feather-style, stroke currentColor, width 1.5, round caps/joins):
1. users: `M17 21V19C17 17.9391 16.5786 16.9217 15.8284 16.1716C15.0783 15.4214 14.0609 15 13 15H5C3.93913 15 2.92172 15.4214 2.17157 16.1716C1.42143 16.9217 1 17.9391 1 19V21` + `M9 11C11.2091 11 13 9.20914 13 7C13 4.79086 11.2091 3 9 3C6.79086 3 5 4.79086 5 7C5 9.20914 6.79086 11 9 11Z` + `M23 21V19C22.9993 18.1137 22.7044 17.2528 22.1614 16.5523C21.6184 15.8519 20.8581 15.3516 20 15.13` + `M16 3.13C16.8604 3.35031 17.623 3.85071 18.1676 4.55232C18.7122 5.25392 19.0078 6.11683 19.0078 7.005C19.0078 7.89318 18.7122 8.75608 18.1676 9.45769C17.623 10.1593 16.8604 10.6597 16 10.88` (= lucide/feather `users`)
2. check-circle: `M22 11.08V12C21.9988 14.1564 21.3005 16.2547 20.0093 17.9818C18.7182 19.709 16.9033 20.9725 14.8354 21.5839C12.7674 22.1953 10.5573 22.1219 8.53447 21.3746C6.51168 20.6273 4.78465 19.2461 3.61096 17.4371C2.43727 15.628 1.87979 13.4881 2.02168 11.3363C2.16356 9.18455 2.99721 7.13631 4.39828 5.49706C5.79935 3.85781 7.69279 2.71537 9.79619 2.24013C11.8996 1.7649 14.1003 1.98232 16.07 2.85999` + `M22 4L12 14.01L9 11.01`
3. award: `M12 15C15.866 15 19 11.866 19 8C19 4.13401 15.866 1 12 1C8.13401 1 5 4.13401 5 8C5 11.866 8.13401 15 12 15Z` + `M8.21 13.89L7 23L12 20L17 23L15.79 13.88`
4. clock: `M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z` + `M12 6V12L16 14`
Values/labels: 200k+ Satisfied Clients · 10k+ Active Members · 10+ Certified Instructors · 14+ Years of Experience. **Static, no count-up.**

### 11.5 Testimonials — shared component §8.

### 11.6 Authentic practice ("gallery"/Philosophy)
```html
<section class="w-full bg-[#F6F4EF] py-20 md:py-32 relative overflow-hidden">
 <div class="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-[#B8A47E]/10 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>
 <div class="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#7A8B6E]/10 to-transparent rounded-full blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>
 <div class="absolute top-0 left-0 w-[150px] md:w-[400px] opacity-15 pointer-events-none z-0"><img alt="" class="w-full h-auto" src="/images/flower-bg-1.png"></div>
 <div class="absolute bottom-0 right-0 w-[200px] md:w-[200px] opacity-15 pointer-events-none z-0"><img alt="" class="w-full h-auto" src="/images/flower-bg-2.png"></div>
 <div class="absolute top-12 right-[45%] md:right-[52%] animate-float pointer-events-none opacity-20"><svg width="80" height="80" viewBox="0 0 100 100"><!-- lotus #3E4939 + circle r8 #B8A47E op .6 --></svg></div>
 <div class="absolute bottom-20 left-10 md:left-20 animate-float-delayed pointer-events-none opacity-20 hidden lg:block"><svg width="120" height="120" viewBox="0 0 100 100"><!-- 3-petal sage --></svg></div>
 <div class="max-w-[1440px] mx-auto px-6 md:px-12 relative z-10"><div class="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-center">
  <div class="order-2 lg:order-1 relative">
   (Eyebrow C gap-3 mb-8, 0.3em: "Authentic Practice")
   <div class="relative mb-12">
    <div class="absolute -top-6 -left-6 text-[#B8A47E]/20"><!-- lucide Quote size 80 --></div>
    <blockquote class="relative font-family-edensor text-[#3E4939] text-[32px] md:text-[42px] lg:text-[48px] leading-[1.2] pt-4 mb-6 italic">“Yoga is the journey of the self, through the self, to the self.”</blockquote>
    <div class="flex items-center gap-4"><span class="w-8 h-[2px] bg-[#B8A47E]"></span><p class="font-lato text-[#3E4939] font-bold text-[14px] uppercase tracking-widest">— Bhagavad Gita</p></div></div>
   <div class="bg-white/40 backdrop-blur-md border border-white/60 p-8 md:p-10 rounded-[32px] shadow-sm relative group overflow-hidden">
    <div class="absolute top-0 left-0 w-2 h-full bg-[#B8A47E] transform origin-bottom scale-y-0 group-hover:scale-y-100 transition-transform duration-500"></div>
    <div class="flex items-start gap-4 mb-4"><!-- lucide Sparkles 20 class="text-[#B8A47E] mt-1 shrink-0" -->
      <p class="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.8] font-lato">At <strong class="text-[#3E4939] font-bold">Yog Sakshi Studio</strong>, yoga is not approached …</p></div>
    <p class="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.8] font-lato pl-9">Through mindful movement, …</p></div>
  </div>
  <div class="order-1 lg:order-2 relative"><div class="relative group">
   <div class="absolute -top-4 -right-4 -bottom-4 -left-4 border border-[#B8A47E]/20 rounded-[40px] transform rotate-1 group-hover:rotate-0 transition-transform duration-700"></div>
   <div class="relative z-10 rounded-[32px] overflow-hidden shadow-2xl">
     <div class="absolute inset-0 bg-gradient-to-t from-[#3E4939]/20 to-transparent mix-blend-multiply opacity-60 group-hover:opacity-20 transition-opacity duration-500"></div>
     <img alt="Yoga meditation" class="w-full h-auto object-cover transform group-hover:scale-105 transition-transform duration-[2s]" src="/images/img.png"></div>
   <div class="absolute -bottom-6 -left-6 bg-white p-5 rounded-[24px] shadow-xl border border-[#E8E4DC] hidden md:flex items-center gap-4 z-20 animate-float-slow">
     <div class="w-10 h-10 rounded-full bg-[#3E4939]/10 flex items-center justify-center text-[#3E4939]"><!-- lucide Sparkles 20 --></div>
     <div><p class="font-bold text-[#3E4939] text-[14px]">Resilience</p><p class="text-[#7A8B6E] text-[11px] uppercase tracking-wider">Mindful Healing</p></div></div>
  </div></div>
 </div></div>
 <style>(the float/float-slow/.animate-float* block from §1)</style>
</section>
```
Quote marks “ ” are added around the quote text; attribution prefixed with "— ". `paragraph1` supports `**bold**` marks (RenderMarks → `<strong class="text-[#3E4939] font-bold">`).

### 11.7 Class schedule (Home)
Data `GET /api/class-schedule/group`. Rows: "Morning Group Yoga" = batches whose `time` ends with AM; "Evening Group Yoga" = PM. Each time line = `{slot} IST` + `{info}`; day column repeats "Mon - Fri" once per batch.
```html
<section class="w-full py-16 md:pb-20 relative overflow-hidden">
 <div class="absolute top-20 right-[5%] w-28 h-28 rounded-full bg-gradient-to-br from-[#3E4939]/8 to-[#7A8B6E]/5 animate-pulse"></div>
 <div class="absolute bottom-24 left-[6%] w-20 h-20 rounded-full bg-gradient-to-tr from-[#B8A47E]/10 to-transparent"></div>
 <div class="absolute top-1/2 left-[2%] w-14 h-14 rounded-full bg-[#7A8B6E]/5"></div>
 <div class="absolute bottom-1/3 right-[3%] w-10 h-10 rounded-full bg-[#B8A47E]/8"></div>
 <div class="absolute top-10 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-0"><img alt="" class="w-full h-auto" src="/images/flower-bg-1.png"></div>
 <div class="absolute bottom-20 right-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-0"><img alt="" class="w-full h-auto" src="/images/flower-bg-2.png"></div>
 <svg class="absolute top-16 right-[3%] w-36 h-36 opacity-[0.08]" viewBox="0 0 100 100"><!-- big lotus --></svg>
 <div class="absolute -bottom-10 -left-10 w-[200px] h-[200px] opacity-[0.03] pointer-events-none"><!-- concentric rings --></div>
 <div class="max-w-[95%] md:max-w-[80%] mx-auto relative z-10">
  <div class="text-center mb-14 md:mb-20">(Eyebrow B "Plan Your Practice")<h2 class="font-family-edensor text-[#3E4939] font-bold text-[36px] md:text-[48px] lg:text-[56px] uppercase tracking-wide leading-[1]">Class Schedule</h2></div>
  <div class="hidden md:grid grid-cols-12 mb-8 pb-5 border-b-2 border-[#E8E4DC]/60">
    <div class="col-span-3 font-lato text-[#3E4939] font-bold text-[14px] uppercase tracking-[0.2em] font-bold">Class</div>
    <div class="col-span-4 …same">Time</div><div class="col-span-4 …same">Day</div><div class="col-span-1"></div></div>
  <div class="flex flex-col">
   <!-- ×2 rows (Morning / Evening) -->
   <div class="group relative grid grid-cols-2 md:grid-cols-12 py-10 md:py-12 border-b border-[#E8E4DC]/50 items-start hover:bg-[#F5F3EE] transition-all duration-500 px-5 md:px-8 -mx-5 md:-mx-8 rounded-2xl">
    <div class="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-0 bg-gradient-to-b from-[#B8A47E] to-[#7A8B6E] rounded-full group-hover:h-16 transition-all duration-500 opacity-0 group-hover:opacity-100"></div>
    <div class="col-span-2 md:col-span-3 mb-6 md:mb-0">
     <h3 class="font-family-edensor text-[#3E4939] font-bold text-[22px] md:text-[26px] uppercase tracking-wider mb-5 group-hover:text-[#3E4939] transition-colors leading-[1.1]">Morning Group Yoga</h3>
     <div class="flex items-center gap-4"><div class="relative">
       <div class="absolute -inset-1 bg-gradient-to-br from-[#B8A47E]/30 to-[#7A8B6E]/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
       <img alt="Yog Sakshi" class="relative w-[52px] h-[52px] rounded-full object-cover border-[3px] border-[#F5F3EE] shadow-lg group-hover:border-[#B8A47E]/50 group-hover:shadow-xl transition-all duration-300" src="/images/yog_sakshi.jpg">
       <div class="absolute -bottom-1 -right-1 w-5 h-5 bg-[#3E4939] rounded-full flex items-center justify-center shadow-md group-hover:bg-[#B8A47E] transition-colors duration-300"><svg width="10" height="10" viewBox="0 0 24 24" fill="none"><path d="M20 6L9 17L4 12" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>
      <div><span class="font-lato text-[#B8A47E] text-[11px] block uppercase tracking-[0.15em] font-semibold mb-0.5">Instructor</span><span class="font-lato text-[#3E4939] text-[15px] font-bold">Yog Sakshi</span></div></div></div>
    <div class="col-span-1 md:col-span-4 mb-5 md:mb-0">
     <span class="md:hidden font-lato font-bold uppercase text-[10px] tracking-[0.15em] mb-4 block text-[#B8A47E]">Time</span>
     <div class="flex flex-col gap-2"><!-- per batch -->
      <div class="flex items-center gap-3 group/time"><div class="w-2 h-2 rounded-full bg-[#B8A47E] group-hover/time:scale-125 transition-transform"></div><div><p class="text-[16px] md:text-[17px] text-[#5A6655]">6:00 - 7:00 AM IST</p><p class="text-[12px] text-[#7A8B6E]">Certified Yoga Instructor</p></div></div></div></div>
    <div class="col-span-1 md:col-span-4 mb-5 md:mb-0">
     <span class="md:hidden font-lato font-bold uppercase text-[10px] tracking-[0.15em] mb-4 block text-[#7A8B6E]">Day</span>
     <div class="flex items-center justify-between"><div class="flex flex-col gap-2"><!-- per batch -->
       <div class="flex items-center gap-3 group/day"><div class="w-2 h-2 rounded-full bg-[#7A8B6E] group-hover/day:scale-125 transition-transform"></div><p class="text-[16px] md:text-[17px] text-[#5A6655]">Mon - Fri</p></div></div>
      <a href="/classes" class="md:hidden w-10 h-10 rounded-full bg-[#F5F3EE] group-hover:bg-[#3E4939] group-hover:shadow-xl flex items-center justify-center transition-all duration-500 cursor-pointer group-hover:scale-110 shrink-0 ml-3"><!-- ↗ 18 --></a></div></div>
    <div class="hidden md:flex col-span-1 justify-end items-center h-full"><a href="/classes" class="w-12 h-12 rounded-full bg-[#F5F3EE] group-hover:bg-[#3E4939] group-hover:shadow-xl flex items-center justify-center transition-all duration-500 cursor-pointer group-hover:scale-110"><!-- ↗ 20 --></a></div>
   </div></div>
  <div class="mt-16 md:mt-20 text-center relative">
   <div class="absolute left-1/2 -translate-x-1/2 -top-10 flex items-center gap-2"><span class="w-8 h-[1px] bg-gradient-to-r from-transparent to-[#E8E4DC]"></span><div class="w-2 h-2 rounded-full bg-[#B8A47E]/40"></div><span class="w-8 h-[1px] bg-gradient-to-l from-transparent to-[#E8E4DC]"></span></div>
   (Large leaf CTA "Book your class" → /checkout, see 2.1)
 </div></div></section>
```

### 11.8 ContactSection (§9) · 11.9 InstagramSection (§10)
