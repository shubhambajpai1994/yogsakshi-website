
---

## 12. ABOUT `/about`

Wrapper inside main: `<div class="w-full bg-white">` containing, in order:
0. Fixed ambient glow layer: `<div class="fixed inset-0 pointer-events-none z-0"><div class="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-[#B8A47E]/5 to-transparent rounded-full blur-3xl"></div><div class="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#7A8B6E]/5 to-transparent rounded-full blur-3xl"></div></div>`
1. Title hero · 2. Story · 3. Feature cards · 4. Photo carousel · 5. Benefits · 6. Philosophy · 7. ContactSection (§9).
No framer-motion on this page. Lucide strokeWidths: hero Sparkles 1; feature icons 1.5; ArrowRight/Check/Star 2.

### 12.1 Title hero
```html
<section class="relative pt-24 md:pt-32 text-center z-10 overflow-hidden">
 <div class="absolute top-20 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none"><img alt="" class="w-full h-auto" src="/images/flower-bg-1.png"></div>
 <div class="absolute bottom-10 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none"><img alt="" class="w-full h-auto" src="/images/flower-bg-2.png"></div>
 <div class="max-w-[1440px] mx-auto px-4 md:px-8"><div class="relative inline-block mb-10 md:mb-16">
   <h1 class="font-family-edensor pt-15 text-[#3E4939] text-[72px] md:text-[120px] lg:text-[160px] leading-[0.8] uppercase tracking-wide wrap-anywhere relative z-10">About Us</h1>
   <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-r from-transparent via-[#B8A47E]/10 to-transparent blur-3xl -z-10"></div>
   <div class="absolute -top-4 -right-8 text-[#B8A47E] animate-pulse pt-10"><!-- lucide Sparkles size 32 strokeWidth 1 --></div>
 </div></div></section>
```
(This same "giant Edensor title + sparkle" pattern is reused on Classes / Contact / FAQ / Blog / Terms heroes — see each page.)

### 12.2 Story ("Meet Sakshi")
```html
<section class="relative py-20 md:pb-32 bg-[#FAFAF9] overflow-hidden z-10">
 <div class="absolute top-0 right-0 w-[200px] md:w-[400px] opacity-15 pointer-events-none"><img alt="" class="w-full h-auto" src="/images/flower-bg-2.png"></div>
 <div class="absolute bottom-0 left-0 w-[150px] md:w-[300px] opacity-15 pointer-events-none"><img alt="" class="w-full h-auto" src="/images/flower-bg-1.png"></div>
 <div class="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#E8E4DC] to-transparent"></div>
 <div class="max-w-[1000px] mx-auto px-6">
  <div class="flex justify-center mb-10"><div class="relative"><div class="absolute inset-0 bg-[#B8A47E]/20 blur-xl rounded-full"></div>
    <svg width="40" height="30" viewBox="0 0 40 30" fill="none" class="relative z-10"><path d="M20 5C20 5 25 15 35 15C35 15 25 15 20 25C15 15 5 15 5 15C15 15 20 5 20 5Z" stroke="#B8A47E" stroke-width="1.5"/><circle cx="20" cy="28" r="2" fill="#B8A47E"/></svg></div></div>
  <div class="grid md:grid-cols-12 gap-12 items-start">
   <div class="md:col-span-5 sticky top-24">
    <div class="relative"><h2 class="font-family-edensor text-[#3E4939] text-[42px] md:text-[56px] leading-[1.1] mb-6">Meet Sakshi <br><span class="text-[#B8A47E] text-[32px] md:text-[42px] font-normal italic">Your Holistic Guide</span></h2><div class="w-16 h-[2px] bg-[#3E4939]"></div></div>
    <div class="mt-8 rounded-[24px] overflow-hidden shadow-lg border-4 border-white max-w-[350px]"><img alt="Sakshi" class="w-full h-[415px] object-cover" src="/images/sakshi.JPG"></div>
   </div>
   <div class="md:col-span-7 space-y-6 min-w-0 wrap-anywhere">
    <p class="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em]"><span class="font-bold text-[#B8A47E] text-[20px]">Namaste!</span> I’m Sakshi, founder of <strong class="text-[#3E4939] font-semibold">Yog Sakshi Studio</strong>, … over <strong class="text-[#3E4939] font-semibold">14 years ago</strong> — not just as a practice, but as a way of life.</p>
    <p class="(same)">With a deep-rooted belief in the <em class="italic text-[#3E4939]">mind–body–spirit connection</em>, I’ve guided over <strong class="text-[#3E4939] font-semibold">10,000+ students globally</strong> through …</p>
    <p class="(same)">From beginner-friendly foundations …</p>
    <div class="bg-white p-6 rounded-[20px] border border-[#E8E4DC] shadow-sm mt-8"><p class="font-family-edensor text-[#3E4939] text-[20px] md:text-[24px] leading-[1.4] text-center italic">"At Yog Sakshi Studio, we don’t just stretch and strengthen — we breathe, we grow, we glow. Yoga isn’t about the perfect pose — it’s about presence, progress, and personal connection."</p></div>
    <div class="flex items-center gap-3 pt-4"><span class="w-12 h-[1px] bg-[#B8A47E]"></span><p class="text-[#3E4939] font-bold text-[14px] uppercase tracking-[0.1em]">Come flow with us</p></div>
   </div></div></div></section>
```
Story copy uses marks: `**bold**` → `<strong class="text-[#3E4939] font-semibold">`, `*italic*` → `<em class="italic text-[#3E4939]">` (see research/cms-schema.json `about.story`). Greeting "Namaste!" is prepended inside the first paragraph followed by a space. Quote wrapped in straight `"…"`.

### 12.3 Feature cards
```html
<section class="pt-12 md:pt-15 bg-white relative z-10 overflow-hidden">
 <div class="absolute top-10 left-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none"><img flower-bg-1></div>
 <div class="absolute bottom-10 right-0 w-[200px] md:w-[400px] opacity-20 pointer-events-none"><img flower-bg-2></div>
 <div class="max-w-[1240px] mx-auto px-6"><div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
  <!-- ×4: Healthy Body (lucide Sun, stroke #B8A47E) · Calm Mind (Sparkles, #7A8B6E) · Spirituality (Heart, #3E4939) · Relations (Users, #B8A47E) -->
  <div class="group relative bg-[#FAFAF9] rounded-[24px] p-8 hover:bg-[#3E4939] transition-all duration-500 hover:-translate-y-2 border border-[#E8E4DC] hover:border-[#3E4939]">
   <div class="mb-6 w-14 h-14 rounded-full bg-white flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-500"><Sun size={28} strokeWidth={1.5} color="#B8A47E" className="group-hover:text-[#3E4939]"/></div>
   <h3 class="font-family-edensor text-[#3E4939] text-[24px] mb-3 group-hover:text-white transition-colors duration-300">Healthy Body</h3>
   <p class="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em] group-hover:text-white/80 transition-colors duration-300">Building strength, flexibility, and balance for a healthier body.</p>
   <div class="absolute bottom-8 right-8 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-2 group-hover:translate-x-0"><ArrowRight size={20} className="text-[#B8A47E]"/></div>
  </div></div></div></section>
```
Hover: card turns olive, text white, card lifts 8px, arrow slides in.

### 12.4 Photo carousel (3D-ish 3-up, click to select; NO autoplay)
Items = `about.carousel` gallery (default 3 photos below). Active index default = 1 (if ≥3 items) else 0. Position of item `i` relative to active `a` (n items): `i===a` center; `i===(a+1)%n` right; `i===(a-1+n)%n` left; else hidden.
```html
<section class="bg-[#F5F3EE] overflow-hidden relative pb-10">
 <div class="absolute top-10 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none"><img flower-bg-1 loading=lazy></div>
 <div class="absolute bottom-10 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none"><img flower-bg-2 loading=lazy></div>
 <div class="relative w-full max-w-[1440px] mx-auto">
  <div class="relative flex items-center justify-center h-[320px] md:h-[560px]">
   <!-- per item -->
   <button type="button" aria-label="Select photo {i+1}: {alt}" aria-pressed="{i===a}" class="absolute aspect-[3/2] cursor-pointer overflow-hidden rounded-[16px] transition-all duration-500 ease-in-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939] {POS}">
     <img alt="{alt}" width="1440" height="960" loading="lazy" class="w-full h-full object-cover" src="{src}"></button>
  </div>
  <div class="flex justify-center items-center gap-2"><!-- dots ×n -->
   <button type="button" aria-label="Go to photo {i+1}" aria-pressed="{i===a}" class="w-11 h-11 flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E4939]">
     <span class="w-3 h-3 rotate-45 border border-[#7A6846] transition-colors duration-300 motion-reduce:transition-none {active ? 'bg-[#7A6846]' : 'bg-transparent hover:bg-[#7A6846]/30'}"></span></button>
  </div></div></section>
```
POS classes:
- center: `z-20 left-1/2 -translate-x-1/2 w-[82%] md:w-[48%] shadow-xl`
- left: `z-10 left-[2%] md:left-[8%] w-[70%] md:w-[40%] scale-90`
- right: `z-10 right-[2%] md:right-[8%] w-[70%] md:w-[40%] scale-90`
- hidden: `z-0 left-1/2 -translate-x-1/2 w-[70%] md:w-[40%] scale-75 opacity-0 pointer-events-none` (+ `aria-hidden`, `tabIndex=-1`, `inert`)
Default photos: `/images/client/sakshi-meditation.webp` "Sakshi seated in meditation among green palms"; `/images/client/sakshi-wheel.webp` "Sakshi practising wheel pose on a mat outdoors"; `/images/client/sakshi-side-balance.webp` "Sakshi practising a side balance on a mat among green palms". Dots are small diamonds (rotated squares) in `#7A6846`.

### 12.5 Benefits ("Why Practice With Us")
```html
<section class="py-20 md:py-32 bg-white overflow-hidden relative">
 <div class="absolute top-0 right-0 w-[200px] md:w-[400px] opacity-15 pointer-events-none"><img flower-bg-2></div>
 <div class="absolute bottom-0 left-0 w-[150px] md:w-[350px] opacity-15 pointer-events-none"><img flower-bg-1></div>
 <div class="max-w-[1240px] mx-auto px-4 md:px-8 relative z-10"><div class="flex flex-col lg:flex-row items-center gap-16 lg:gap-24">
  <div class="relative w-full lg:w-1/2 min-h-[500px] md:min-h-[600px] flex items-center">
   <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] border border-[#B8A47E]/20 rounded-full"></div>
   <div class="absolute top-0 right-0 md:right-10 w-[55%] z-0 rounded-[20px] overflow-hidden shadow-lg"><img alt="Sakshi practising an upper-body back stretch outdoors" width="800" height="1200" class="w-full h-auto object-cover" src="/images/client/sakshi-upper-back-stretch.webp"></div>
   <div class="relative z-10 w-[60%] mt-24 md:mt-32 ml-0 md:ml-10"><div class="bg-white p-2 rounded-[24px] shadow-xl"><img alt="Sakshi practising tree pose" width="408" height="612" class="w-full h-auto object-cover rounded-[20px] bg-[#D8D6D7]" src="/images/p-11.png"></div></div>
  </div>
  <div class="w-full lg:w-1/2 pl-0 lg:pl-10">
   <div class="inline-flex items-center gap-2 mb-6"><!-- lucide Star class="text-[#B8A47E] w-4 h-4 fill-current" --><span class="text-[#B8A47E] font-lato text-[12px] uppercase tracking-[0.2em] font-bold">Why Practice With Us</span></div>
   <h2 class="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] lg:text-[56px] leading-[1.1] mb-8 uppercase max-w-[600px]">The benefits we get from <span class="text-[#B8A47E]">practicing yoga</span> are manifold</h2>
   <p class="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em] mb-10 max-w-[500px]">Discover a transformative journey …</p>
   <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4"><!-- ×8 -->
    <div class="flex items-center gap-3 group"><div class="w-6 h-6 rounded-full bg-[#FAFAF9] flex items-center justify-center group-hover:bg-[#B8A47E] transition-colors duration-300"><!-- lucide Check 14 class="text-[#B8A47E] group-hover:text-white transition-colors duration-300" --></div><span class="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em] group-hover:opacity-100 transition-opacity">Improved flexibility &amp; balance</span></div>
   </div></div></div></div></section>
```

### 12.6 Philosophy
```html
<section class="py-20 md:py-32 bg-[#F6F4EF] overflow-hidden relative">
 <div class="absolute top-10 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none"><img flower-bg-1></div>
 <div class="absolute bottom-10 right-0 w-[200px] md:w-[400px] opacity-20 pointer-events-none"><img flower-bg-2></div>
 <div class="max-w-[1240px] mx-auto px-4 md:px-8"><div class="flex flex-col lg:flex-row items-center gap-12 lg:gap-24">
  <div class="w-full lg:w-1/2">
   (Eyebrow C gap-2 mb-4 "Our Philosophy")
   <h2 class="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] lg:text-[56px] leading-[1.1] mb-8 uppercase max-w-[600px]">TRANSFORM YOUR<span class="text-[#B8A47E]"> BODY,</span> CALM YOUR<span class="text-[#B8A47E]"> MIND</span></h2>
   <p class="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em] mb-6">We purposefully keep …</p>
   <p class="text-[16px] md:text-[17px] text-[#5A6655] leading-[1.667em] mb-10">Whether you are a beginner …</p>
   <a href="/checkout" class="inline-flex items-center gap-3 bg-[#3E4939] text-white font-lato font-bold text-[13px] uppercase tracking-[0.1em] py-4 px-8 rounded-[20px_0_20px_0] hover:bg-[#B8A47E] hover:text-white transition-all duration-300 shadow-lg hover:shadow-xl">Book your class</a>
  </div>
  <div class="w-full lg:w-1/2 flex justify-center lg:justify-end"><div class="relative w-full max-w-[300px] md:max-w-[450px] lg:max-w-[500px] aspect-square">
   <div class="absolute inset-0 border-2 border-[#B8A47E]/30 rounded-full animate-spin-slow"></div>
   <div class="absolute inset-4 rounded-full overflow-hidden shadow-2xl"><img alt="Sakshi Pranayama Meditation" class="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-700" src="/images/about/sakshi_pranayama.webp"></div>
   <div class="absolute bottom-8 -left-4 bg-white px-6 py-4 rounded-[16px] shadow-lg border border-[#E8E4DC] hidden md:block"><p class="font-family-edensor text-[#3E4939] text-[24px]">14+</p><p class="font-lato text-[#7A8B6E] text-[12px] uppercase tracking-wider">Years Experience</p></div>
  </div></div></div></div>
 <style>@keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } .animate-spin-slow { animation: spin-slow 20s linear infinite; }</style>
</section>
```
(Heading spans: line2Accent / line4Accent are prefixed with a space inside the span.)

### 12.7 ContactSection (§9)
