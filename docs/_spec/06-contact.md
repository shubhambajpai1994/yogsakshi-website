
---

## 15. CONTACT `/contact-us`

Source: live DOM + live chunk `ContactUs-*.js` (captured 2026-11-26). `document.title` "Contact Yog Sakshi Studio | Online Yoga Classes".
Wrapper inside main: `<div class="w-full bg-white">` containing, in order:
1. Title hero + banner image · 2. Enquiry form `#enquiry` · 3. "Not sure where to start?" contact cards (page-specific, NOT the shared ContactSection §9) · 4. **InstagramSection (§10, shared, unchanged)**.
No Testimonials, no ContactSection. No framer-motion. Lucide icons: Sparkles, Mail, MessageCircle, Instagram, ArrowRight, LoaderCircle (`Loader2`), CircleCheck (`CheckCircle2`).
CMS text groups (admin may override / hide; hidden → `style={hiddenStyle}` on that node, same mechanism as other pages): `contact.intro`, `contact.form`, `contact.cta`, `site.buttons`; image slot `contact.banner`.

### 15.1 Title hero + banner
```html
<section class="relative pt-24 md:pt-32 pb-16 text-center overflow-hidden">
 <div class="absolute top-0 left-0 w-full h-full pointer-events-none">
  <div class="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-[#B8A47E]/10 to-transparent rounded-full blur-3xl"></div>
  <div class="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#7A8B6E]/10 to-transparent rounded-full blur-3xl"></div>
 </div>
 <div class="absolute top-20 left-0 w-[150px] md:w-[300px] opacity-20 pointer-events-none z-0"><img alt="" class="w-full h-auto" src="/images/flower-bg-1.png"></div>
 <div class="absolute bottom-10 right-0 w-[150px] md:w-[350px] opacity-20 pointer-events-none z-0"><img alt="" class="w-full h-auto" src="/images/flower-bg-2.png"></div>
 <div class="max-w-[1440px] mx-auto px-4 md:px-8 relative z-10">
  <div class="relative inline-block mb-10">
   <h1 class="font-family-edensor pt-15 text-[#3E4939] text-[56px] sm:text-[72px] md:text-[120px] lg:text-[160px] leading-[0.8] uppercase tracking-wide wrap-anywhere relative z-10">CONTACT US</h1>
   <div class="absolute -top-4 -right-8 text-[#B8A47E] animate-pulse pt-10"><!-- lucide Sparkles size 32 strokeWidth 1 --></div>
  </div>
  <div class="relative w-full h-[400px] md:h-[600px] lg:h-[700px] rounded-[32px] overflow-hidden shadow-2xl group">
   <div class="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-700 z-10"></div>
   <img alt="Sakshi meditating beside a river with palms resting on her knees" width="1600" height="1067" class="w-full h-full object-cover scale-105 group-hover:scale-100 transition-transform duration-[1.5s]" src="/images/client/sakshi-contact-riverside.webp">
   <div class="absolute bottom-10 left-0 right-0 text-center z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-700 transform translate-y-4 group-hover:translate-y-0">
    <p class="text-white font-lato text-[14px] uppercase tracking-[0.2em] font-bold shadow-sm">Get in touch</p>
   </div>
  </div>
 </div>
</section>
```
CMS defaults `contact.intro` = `{headline:"CONTACT US", bannerCaption:"Get in touch"}` (caption block omitted if empty). Banner image slot `contact.banner` default `clientMedia.contactBanner` (src only set once site-content is ready; width/height fall back to 1600×1067).
Hover: dark 10% veil fades out, image zooms 105%→100% over 1.5s, caption fades + slides up 16px. Note the H1 has an extra `sm:text-[72px]` step and a 56px mobile size (unlike About's 72px).

### 15.2 Enquiry form `#enquiry`
```html
<section id="enquiry" aria-labelledby="enquiry-heading" class="relative py-16 md:py-24 bg-white overflow-hidden scroll-mt-24">
 <div class="max-w-3xl mx-auto px-4 md:px-8">
  <div class="text-center mb-10">
   <p class="text-[#5A6655] font-lato text-[12px] uppercase tracking-[0.2em] font-bold mb-4">Send a message</p>
   <h2 id="enquiry-heading" class="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] leading-[1.1] mb-4 uppercase">Ask us <span class="text-[#887449]">anything</span></h2>
   <p class="font-lato text-[16px] md:text-[17px] text-[#5A6655] max-w-[560px] mx-auto leading-relaxed">Questions about classes, timings or plans? Write to us here and the studio will get back to you.</p>
  </div>
  <div class="bg-white rounded-[24px] md:rounded-[32px] p-5 sm:p-8 md:p-10 shadow-[0_20px_50px_rgba(62,73,57,0.08)] border border-[#E8E4DC]">
   <!-- status==="sent" ? SUCCESS : FORM -->
   <form novalidate aria-busy="{sending}" class="relative space-y-6">
    <div>
     <label for="enquiry-name" class="LABEL">Name</label>
     <input id="enquiry-name" name="name" type="text" autocomplete="name" required maxlength="80" aria-invalid aria-describedby="enquiry-name-error?" class="INPUT BORDER(name)">
     <p id="enquiry-name-error" class="ERR">…</p>   <!-- only when error -->
    </div>
    <div>
     <p id="enquiry-contact-hint" class="font-lato text-sm text-[#5A6655] mb-3">Give us a phone number, an email, or both, so we can reply.</p>
     <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="min-w-0"><label for="enquiry-phone" class="LABEL">Phone / WhatsApp</label>
       <input id="enquiry-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="30" aria-describedby="enquiry-contact-hint [enquiry-phone-error] [enquiry-contact-error]" class="INPUT BORDER(phone||contact)">
       <p id="enquiry-phone-error" class="ERR">…</p></div>
      <div class="min-w-0"><label for="enquiry-email" class="LABEL">Email</label>
       <input id="enquiry-email" name="email" type="email" autocomplete="email" maxlength="254" aria-describedby="enquiry-contact-hint [enquiry-email-error] [enquiry-contact-error]" class="INPUT BORDER(email||contact)">
       <p id="enquiry-email-error" class="ERR">…</p></div>
     </div>
     <p id="enquiry-contact-error" class="ERR">Please give a phone number or an email address so we can reply.</p>  <!-- only when errors.contact -->
    </div>
    <div>
     <label for="enquiry-message" class="LABEL">Message</label>
     <textarea id="enquiry-message" name="message" rows="5" required maxlength="1000" aria-describedby="enquiry-message-count [enquiry-message-error]" class="INPUT BORDER(message) resize-y min-h-[140px]"></textarea>
     <p id="enquiry-message-count" class="mt-1 font-lato text-xs text-[#5A6655] text-right">0/1000</p>  <!-- {message.length}/1000, raw (untrimmed) length, live -->
     <p id="enquiry-message-error" class="ERR">…</p>
    </div>
    <!-- honeypot -->
    <div aria-hidden="true" class="absolute -left-[10000px] top-0 w-px h-px overflow-hidden">
     <label for="enquiry-website">Website</label>
     <input id="enquiry-website" name="website" type="text" tabindex="-1" autocomplete="off">
    </div>
    <!-- status==="error" -->
    <div role="alert" class="rounded-xl border border-red-200 bg-red-50 p-4 font-lato text-sm text-red-800 leading-relaxed">
     <p>Sorry, your message could not be sent. Please try again in a moment.</p>
     <p class="mt-1">You can also <a href="https://wa.me/917893751525" target="_blank" rel="noopener noreferrer" class="font-bold underline underline-offset-4">message us on WhatsApp</a>.</p>
    </div>
    <div class="text-center pt-2">
     <button type="submit" disabled="{sending}" class="inline-flex w-full sm:w-auto items-center justify-center gap-3 bg-[#3E4939] hover:bg-[#52624C] disabled:opacity-70 disabled:cursor-wait text-white font-lato font-bold text-[13px] md:text-[14px] uppercase tracking-widest py-4 px-8 rounded-[18px_0_18px_0] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]">Send message <!-- ArrowRight 18 --></button>
     <!-- while sending: "Sending " + <LoaderCircle size=18 class="animate-spin"/> -->
    </div>
   </form>
   <!-- SUCCESS (replaces the form inside the same card) -->
   <div role="status" class="text-center py-6">
    <!-- lucide CircleCheck size 48 strokeWidth 1.5 class="mx-auto mb-5 text-[#3E4939]" -->
    <h3 tabindex="-1" class="font-family-edensor text-[#3E4939] text-[28px] md:text-[32px] mb-3 focus:outline-none">Thank you, {submittedName}</h3>  <!-- focused on mount -->
    <p class="font-lato text-[16px] text-[#5A6655] leading-relaxed max-w-[460px] mx-auto">Your message has reached the studio. We will reply soon.</p>
   </div>
  </div>
 </div>
</section>
```
Class constants (verbatim):
- `LABEL` = `block font-lato text-[#5A6655] font-bold text-xs uppercase tracking-widest mb-2`
- `INPUT` = `w-full bg-[#FAFAF9] border-b-2 rounded-t-lg py-3.5 px-4 font-lato text-[16px] text-[#3E4939] placeholder-[#A9A396] focus:outline-none focus:border-[#3E4939] focus:bg-white transition-all`
- `BORDER(err)` = err ? `border-red-700` : `border-[#E8E4DC]` (appended after INPUT, space-separated)
- `ERR` = `mt-2 font-lato text-sm text-red-700`
Labels have **no asterisks** and inputs **no placeholders** on live.
CMS defaults `contact.form` = `{eyebrow:"Send a message", line1:"Ask us", line2Accent:"anything", intro:"Questions about classes, timings or plans? Write to us here and the studio will get back to you.", thanks:"Your message has reached the studio. We will reply soon."}` (eyebrow omitted if empty).

**Behaviour (port exactly; shared with server validation in `shared/`):**
- Limits `{name:80, phone:30, phoneDigitsMin:7, phoneDigitsMax:15, email:254, messageMin:10, message:1000}`; honeypot field name `website`.
- Normalise: name → control chars `[\u0000-\u001F\u007F]`→space, collapse whitespace, trim; phone/email → strip control chars, trim; message → `\r\n?`→`\n`, strip `[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]`, trim.
- Validate → errors object:
  - name empty: "Please enter your name." · >80: "Your name must be 80 characters or fewer."
  - phone (if given): length>30 OR not `/^[\d\s+\-()]+$/` OR digits <7 or >15 → "Enter a phone number with 7 to 15 digits. Only digits, spaces, + - and brackets are allowed."
  - email (if given): >254 OR not `/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/` → "Enter a valid email address, like name@example.com."
  - neither phone nor email → `contact`: "Please give a phone number or an email address so we can reply." (red border on BOTH phone+email)
  - message empty: "Please write your message." · <10: "Your message must be at least 10 characters." · >1000: "Your message must be 1000 characters or fewer."
- Errors appear only after the first submit attempt; after that, every keystroke re-validates live.
- On invalid submit: focus first field in order name, phone (also for `contact` error), email, message.
- Submit: status `sending` → `POST /api/enquiries` JSON `{...normalised, website}`. `ok` → status `sent`, show success with trimmed name. `400` with `fields` object → set those as field errors, back to idle, focus first. Else → status `error`, message = server `error` string if status 429, otherwise the generic "Sorry, your message could not be sent…". Network throw → generic. Ignore submits while sending.

### 15.3 "Not sure where to start?" contact cards (page-specific)
```html
<section aria-labelledby="contact-enquiry" class="py-16 md:py-24 bg-[#F6F4EF] relative overflow-hidden">
 <div aria-hidden="true" class="absolute top-0 -left-24 md:-left-36 w-32 md:w-48 opacity-15 pointer-events-none"><img alt="" class="w-full h-auto" src="/images/flower-bg-1.png"></div>
 <div aria-hidden="true" class="absolute bottom-0 -right-24 md:-right-36 w-32 md:w-48 opacity-15 pointer-events-none"><img alt="" class="w-full h-auto" src="/images/flower-bg-2.png"></div>
 <div class="max-w-7xl mx-auto px-6 relative">
  <div class="text-center mb-10 md:mb-12">
   <p class="text-[#5A6655] font-lato text-[12px] uppercase tracking-[0.2em] font-bold mb-5">Get in touch</p>
   <h2 id="contact-enquiry" class="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] lg:text-[56px] leading-[1.1] mb-6 uppercase">Not sure where to start? <span class="text-[#887449]">Ask us</span></h2>
   <p class="font-lato text-[16px] md:text-[18px] text-[#5A6655] max-w-[880px] mx-auto leading-relaxed">Wondering which batch or plan suits you? Message us and we’ll help you choose, whether you’re new to yoga or getting back after a break.</p>
  </div>
  <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-7">
   <article aria-labelledby="contact-email" class="min-w-0 bg-white rounded-[24px] p-6 md:p-8 border border-[#E8E4DC] flex flex-col items-center text-center">
    <div class="w-16 h-16 rounded-full bg-[#F2EEE5] flex items-center justify-center mb-6 text-[#3E4939]"><!-- Mail 28 sw1.5 --></div>
    <h3 id="contact-email" class="font-family-edensor text-[#3E4939] text-[28px] mb-3">Email us</h3>
    <p class="font-lato text-[16px] md:text-[17px] text-[#5A6655] leading-relaxed mb-5">For detailed questions and booking support</p>
    <a href="mailto:yogsakshi26@gmail.com" class="font-lato text-[#3E4939] font-bold text-[16px] underline underline-offset-4 break-all py-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]">yogsakshi26@gmail.com</a>
   </article>
   <article aria-labelledby="contact-whatsapp" class="min-w-0 bg-[#3E4939] rounded-[24px] p-6 md:p-8 flex flex-col items-center text-center text-white">
    <div class="w-16 h-16 rounded-full bg-[#CBBB8E] flex items-center justify-center mb-6 text-[#3E4939]"><!-- MessageCircle 28 sw1.5 --></div>
    <h3 id="contact-whatsapp" class="font-family-edensor text-white text-[28px] mb-3">Chat on WhatsApp</h3>
    <p class="font-lato text-[16px] md:text-[17px] text-white leading-relaxed mb-5">The quickest way to get answers and book your class</p>
    <a href="https://wa.me/917893751525" target="_blank" rel="noopener noreferrer" class="font-lato font-bold text-[17px] text-white underline underline-offset-4 py-2 mb-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">+91 78937 51525</a>
    <a href="https://wa.me/917893751525" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-3 bg-[#CBBB8E] hover:bg-[#D4C49A] text-[#3E4939] font-lato font-bold text-[13px] uppercase tracking-widest py-3.5 px-6 rounded-[18px_0_18px_0] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Message us <!-- ArrowRight 18 --></a>
   </article>
   <article aria-labelledby="contact-instagram" class="min-w-0 bg-white rounded-[24px] p-6 md:p-8 border border-[#E8E4DC] flex flex-col items-center text-center">
    <div class="w-16 h-16 rounded-full bg-[#F2EEE5] flex items-center justify-center mb-6 text-[#3E4939]"><!-- Instagram 28 sw1.5 --></div>
    <h3 id="contact-instagram" class="font-family-edensor text-[#3E4939] text-[28px] mb-3">Follow on Instagram</h3>
    <p class="font-lato text-[16px] md:text-[17px] text-[#5A6655] leading-relaxed mb-5">Daily yoga tips and class updates</p>
    <a href="https://www.instagram.com/yog_sakshi/" target="_blank" rel="noopener noreferrer" class="font-lato text-[#3E4939] font-bold text-[17px] underline underline-offset-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]">@yog_sakshi</a>
   </article>
  </div>
  <p class="font-lato text-center text-[14px] md:text-[16px] text-[#5A6655] leading-relaxed mb-6">We reply on WhatsApp within 2 hours.</p>  <!-- only if replyPromise -->
  <div class="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
   <a class="inline-flex items-center justify-center gap-3 bg-[#3E4939] hover:bg-[#52624C] text-white font-lato font-bold text-[13px] md:text-[14px] uppercase tracking-widest py-4 px-7 rounded-[18px_0_18px_0] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]" href="/checkout">Book your class <!-- ArrowRight 18 --></a>
   <a class="inline-flex items-center min-h-11 font-lato text-[16px] text-[#3E4939] font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]" href="/classes#pricing-plans">View pricing plans</a>
  </div>
 </div>
</section>
```
CMS defaults `contact.cta` = `{eyebrow:"Get in touch", line1:"Not sure where to start?", line2Accent:"Ask us", intro:(above), emailTitle:"Email us", emailText:"For detailed questions and booking support", whatsappTitle:"Chat on WhatsApp", whatsappText:"The quickest way to get answers and book your class", instagramTitle:"Follow on Instagram", instagramText:"Daily yoga tips and class updates", replyPromise:"We reply on WhatsApp within 2 hours."}`; `site.buttons` = `{book:"Book your class", pricing:"View pricing plans", message:"Message us"}`.
Contact values come from the site contact hook (§ global): `email`, `mailtoHref`, `phoneDisplay` "+91 78937 51525", `whatsappHref` "https://wa.me/917893751525", `instagramHandle` "@yog_sakshi", `socials.instagram` "https://www.instagram.com/yog_sakshi/".
Responsive: cards stack 1-col until **lg** (3-col at lg); CTA row stacks below sm. Middle card is the olive "featured" card.

### 15.4 InstagramSection — shared component §10, rendered as-is (lazy chunk `InstagramSection`).

### Gotchas
- Heading accent gold here is **`#887449`** (darker than the usual `#B8A47E`).
- Form is `noValidate`; all validation is JS. Do not add `*` to labels or placeholders.
- Success state replaces the form *inside* the white card (card stays); heading gets focus.
- Section 15.3 is NOT the shared ContactSection (§9) — different markup; do not reuse §9 here.
