# Yog Sakshi Studio — Clone Research Brief (source of truth for the team)

Live site: https://yogsakshi.com (owner: Sakshi Dubey — this is HER OWN site; we are rebuilding it locally).

## Owner decisions (FINAL)
- Scope: **Full clone + admin CMS** (public site, Razorpay checkout, /admin CMS incl. bookings list).
- Copy: **Keep the live site's copy EXACTLY word for word** (do NOT fix "students", "(Keyword: ...)" notes, stats, etc.).
- Razorpay: integrate fully in **test mode** with placeholder keys in `.env`; owner will add real keys/auth later.
- Stack (matches live build exactly): React 19.2.3 + TypeScript, rolldown-vite 7.3, Tailwind CSS 4.1.18, React Router 7.12.0, Framer Motion 12, Lucide icons; SEO like live (server-injected head + client document.title, no react-helmet). Backend: Node + Express + TypeScript + Mongoose (MongoDB), Razorpay Node SDK, JWT admin auth, zod.
- Must run locally with one command (`npm install && npm run dev` at root) with **zero external installs**: use `mongodb-memory-server` when `MONGODB_URI` is unset, auto-seed on first boot.

## Network constraint (IMPORTANT)
- The cloud build container CANNOT reach yogsakshi.com (proxy 403). Only the Claude built-in browser tools (`mcp__remote-devices__Claude_Browser__*`, tab id `seed`) can load the live site.
- Images/fonts therefore: reference them by original path (e.g. `/images/sakshi.JPG`). Provide `scripts/fetch-assets.mjs` that downloads every asset listed in `scripts/asset-manifest.json` from https://yogsakshi.com into `client/public/` (owner runs it on her Mac). Until then, Vite dev server must proxy/fallback missing `/images/*`, `/Edensor-FREE.otf` to `https://yogsakshi.com` (implement as a small Vite middleware plugin that 302-redirects missing public files to the live origin) so the site renders with real images immediately.
- Fonts: Edensor (custom display serif: `/Edensor-FREE.otf`, class `font-family-edensor`), Lato (300/400/700, Google Fonts), Inter, Open Sans. Edensor stack is exactly `"Edensor", serif` (as live); the font file is served via the live-asset fallback until fetch-assets runs.

## Live tech (observed)
Vite React SPA, Tailwind (arbitrary-value classes everywhere), framer-motion, lucide icons. Lazy route chunks: Home, About, ContactUs, Classes, Blog, BlogDetail, Faqs, Checkout, Terms, AdminLogin, AdminLayout, AdminTestimonials, AdminClassSchedule, AdminPricingOffers, AdminCoupons, AdminPages, AdminFaqs, AdminBlog, AdminPopupBanner, AdminEnquiries, AdminGuide, ContentHistoryPanel. Shared components: Testimonials, ContactSection, InstagramSection, OfferStrip, RenderMarks, usePricingPlans, coupons, shareLinks, clientMedia, imageSizeWarnings, blogImageUpload.
API base: `/api` (env-overridable). Mongo `_id`s. Blog images on Cloudinary. Emails via Brevo.

## Design tokens (observed)
- Cream bg `#F5F3EE`, alt cream `#F6F4EF`, border/beige `#E8E4DC`, dark olive `#3E4939` (primary, buttons, footer), olive hover `#536149`, body text `#5A6655`, gold `#B8A47E`, light gold `#D4C5A0`, sage `#7A8B6E`, warm grey block `#D3CEC6`-ish.
- Gradients: gold `from-[#B8A47E] via-[#D4C5A0] to-[#B8A47E]`; `linear-gradient(#B8A47E → #7A8B6E)`; `to right bottom #3E4939 → #7A8B6E`.
- Primary button: `min-h-11 px-4 py-3 bg-[#3E4939] text-white font-lato text-[13px] font-bold tracking-[0.05em] uppercase rounded-[15px_0_15px_0] hover:bg-[#536149]` (leaf-shaped corners).
- Header: fixed, `h-14 md:h-20 bg-[#F5F3EE]` with bg image `/images/header-background-4e5982.png` (100% 100%). Logo `/images/header_logo2.png` (`w-28 h-12 md:w-[160px] md:h-[55px]`). Nav links Lato 13px bold uppercase #3E4939 tracking .05em with an underline that grows on hover. Each nav item (except Home) has a hover mega-card: 300px white card, rounded-2xl, 3px gold gradient top bar, Edensor 20px title, 13px #5A6655 description, 3 bullet chips (gold dots, 12px uppercase semibold), "Explore →" link 11px gold. Hamburger (2 lines) under lg → side drawer that uses `/images/imgi_33_Side-area-bacg-img-2.jpg` + `/images/sidebar_logo.png`.
- Footer: dark olive with `/images/footer-background.png`; columns QUESTIONS? (Send us a message → /contact-us#enquiry) / STUDIO (Online Group Yoga, Class Timings (IST), Pricing Plans → /classes; About Sakshi → /about) / CONNECT (Instagram, Facebook, YouTube, LinkedIn) / CONTACT (+91 78937 51525, yogsakshi26@gmail.com) ; bottom "© 2026 Yog Sakshi, All Rights Reserved" + social icons. `/images/newsletter-arrow.svg` used.
- Decorative images: `/images/flower-bg-1.png`, `/images/flower-bg-2.png`.

## Contact / socials
Phone +91 78937 51525 (tel:+917893751525), WhatsApp https://wa.me/917893751525, email yogsakshi26@gmail.com, Instagram https://www.instagram.com/yog_sakshi/ (@yog_sakshi), Facebook https://www.facebook.com/Yogwithsakshi/, YouTube https://www.youtube.com/@yogsakshi, LinkedIn https://www.linkedin.com/company/fitnesswavestudio/, IG feedback highlight https://www.instagram.com/stories/highlights/18088147622626547/

## Routes
Public: `/`, `/about`, `/classes` (anchor `#pricing-plans`), `/blog`, `/blog/:id`, `/contact-us` (anchor `#enquiry`), `/faqs`, `/checkout` (anchor `#your-details`, query `?plan=1-month|3-month|6-month&batch=6:00 AM`), `/pay-agreed-amount`, `/terms`, 404.
Admin: `/admin` (login/dashboard), `/admin/testimonials`, `/admin/schedule`, `/admin/pricing`, `/admin/coupons`, `/admin/pages`, `/admin/pages/home`, `/admin/pages/:page`, `/admin/hero-images`, `/admin/instagram`, `/admin/faqs`, `/admin/video-gallery`, `/admin/blog`, `/admin/popup-banner`, `/admin/enquiries`, `/admin/guide`. ADD: `/admin/bookings` (new; list paid bookings, filters, CSV export).

## Page titles (document.title)
- `/` "Online Group Yoga Classes Live on Zoom | Yog Sakshi" — meta description: live online group yoga led by Sakshi Dubey, certified trainer 14+ yrs experience; small batches, posture corrections, morning & evening slots. OG image `/images/share-default.jpg` 1200×630, twitter summary_large_image, og:site_name "Yog Sakshi Studio".
- `/about` "About Sakshi Dubey, Holistic Wellness Coach | Yog Sakshi"
- `/classes` "Online Yoga Classes: Timings and Plans | Yog Sakshi"
- `/blog` "Yoga Blog: Practice, Breath and Wellness | Yog Sakshi"
- `/contact-us` "Contact Yog Sakshi Studio | Online Yoga Classes"
- `/faqs` "Online Yoga Class FAQs | Yog Sakshi"
- `/checkout`, `/pay-agreed-amount` "Book Your Online Yoga Class | Yog Sakshi" — checkout meta: "Choose a plan, pick your batch and book your live online group yoga classes with Yog Sakshi Studio. Secure payment by Razorpay."
- `/terms` "Terms and Conditions | Yog Sakshi"

## Mega menu copy (header)
- About Us — "Meet Sakshi, an internationally certified yoga trainer with 14+ years of experience guiding 10,000+ students globally." chips: CERTIFIED YOGA TRAINER / 14+ YEARS EXPERIENCE / HOLISTIC WELLNESS COACH
- Classes — "Join our interactive Online Group Yoga sessions live on Zoom with live posture corrections and flexible batch slots." chips: LIVE ON ZOOM / 4 DAILY BATCH SLOTS / PERSONALIZED CORRECTIONS
- Pricing (/classes#pricing-plans) — "Compare our one, three and six month online group yoga plans and choose the right plan for your practice." chips: 20 CLASSES A MONTH / LIVE ON ZOOM / 3 AND 6 MONTH BONUSES
- Blog — "Dive into insightful articles on yoga practices, wellness tips, and the science behind mindful living." chips: YOGA TIPS & TECHNIQUES / WELLNESS INSIGHTS / MINDFUL LIVING GUIDES
- Contact Us — "Have questions? Reach out to us via WhatsApp, email, or Instagram. We'd love to hear from you!" chips: WHATSAPP SUPPORT / QUICK RESPONSE TIME / DM ON INSTAGRAM
- FAQs — "Find answers to commonly asked questions about our classes, pricing, schedules, and policies." chips: CLASS SCHEDULES / PRICING & PLANS / BOOKING PROCESS
- CTA: BOOK YOUR CLASS → /checkout

## HOME `/` (sections in order)
1. Hero (bg #F5F3EE, pt-20): big Edensor "YOG SAKSHI" / "STUDIO", gold small-caps "BY SAKSHI DUBEY"; right side warm-grey block with hero image `/images/yoga-hero-white.png` (yoga pose cut-out), floating white pill badges: "100k+ Followers across countries" (icon) and "14+ Years Of Experience" (star icon). flower-bg decorations.
2. Practice cards (4, each links /classes; images `/images/hatha.png`, `/images/ashtanga-icon.svg`, `/images/prenatal.png`, `/images/sound-healing-icon.svg` / `/images/yoga-class-image-1.png`, `-2.png`): ASANA & STRENGTH — "Core stability, posture, and full-body stamina." / PRANAYAMA & BREATH — "Conscious breathwork to energize and calm." / MOBILITY & FLEXIBILITY — "Gentle joint mobility to ease stiffness & tension." / GUIDED RELAXATION — "Mindful stillness and nervous system recovery."
3. Founder (bg white): MEET THE FOUNDER / SAKSHI DUBEY / HOLISTIC WELLNESS COACH; image `/images/sakshi.JPG`; social icons; text: "My journey with yoga didn't begin as a career—it began as a way to come back to myself. Through seasons of stress, hormonal imbalance, emotional overwhelm, and constant striving, yoga became my anchor." / "Today, I hold space for others through thoughtfully designed online group yoga classes, mindful movement, and breathwork." / quote "Yoga, to me, is not about perfection. It's about creating a life that feels aligned, resilient, and deeply your own." / READ FULL STORY → /about
4. Stats band (bg #3E4939): 200k+ SATISFIED CLIENTS / 10k+ ACTIVE MEMBERS / 10+ CERTIFIED INSTRUCTORS / 14+ YEARS OF EXPERIENCE (count-up).  `/images/b-1.png b-2.png b-3.png` used as decorative/bg.
5. Testimonials slider (shows 3 at a time on desktop, "← PREVIOUS  1 / 8  NEXT →", big “ quote mark, name uppercase + city) + "See more feedback on Instagram" link. Data from `/api/testimonials`.
6. Authentic practice (bg #F6F4EF): AUTHENTIC PRACTICE / “Yoga is the journey of the self, through the self, to the self.” — BHAGAVAD GITA / "At Yog Sakshi Studio, yoga is not approached as exercise alone—it is a complete mind–body–breath practice designed to restore balance, resilience, and inner harmony." / "Through mindful movement, conscious breathing, and meditation, we support deep healing that reflects not just on the mat, but in everyday life." / badge "Resilience" + "MINDFUL HEALING"; image `/images/img.png`.
7. Class schedule: PLAN YOUR PRACTICE / CLASS SCHEDULE; table CLASS | TIME | DAY. MORNING GROUP YOGA (Instructor: Yog Sakshi): 6:00 - 7:00 AM IST Certified Yoga Instructor Mon - Fri; 7:00 - 8:00 AM IST Certified Yoga Instructor; 8:30 - 9:30 AM IST Sakshi (Holistic Wellness Coach). EVENING GROUP YOGA: 6:30 - 7:30 PM IST Sakshi (Holistic Wellness Coach) Mon - Fri. BOOK YOUR CLASS. Images `/images/yog_sakshi.jpg`. Data from `/api/class-schedule/group`.
8. Contact section (shared ContactSection): GET IN TOUCH / "Let's Start Your" / "Yoga Journey" / "Have questions about our online group yoga classes? We'd love to hear from you." / EMAIL US yogsakshi26@gmail.com / CALL US +91 78937 51525 / BOOK YOUR CLASS / badge "Online Classes · WORLDWIDE ACCESS"; image `/images/contatPage.png`.
9. Instagram section (shared): big "INSTA" / "GRAM", FOLLOW OUR JOURNEY @yog_sakshi, 6 posts grid with hover "VIEW POST", button FOLLOW US ON INSTAGRAM. Data `/api/instagram/feed`.
10. Footer.
Also global: popup banner (from `/api/popup-banner`; enabled:false currently) and OfferStrip (shown when a pricing offer is active).

## ABOUT `/about`
ABOUT US / "Meet Sakshi" / "Your Holistic Guide" — paragraphs:
- "Namaste! I’m Sakshi, founder of Yog Sakshi Studio, an internationally certified yoga trainer and holistic wellness coach. My yoga journey began over 14 years ago — not just as a practice, but as a way of life."
- "With a deep-rooted belief in the mind–body–spirit connection, I’ve guided over 10,000+ students globally through group and personal sessions. My teaching style is gentle, mindful, and tailored to every body and every goal."
- "From beginner-friendly foundations to energizing intermediate flows, I bring a wealth of experience that supports wellness at every stage of life. I’ve been featured on leading news channels and continue to share transformational tools through yoga, pranayama, and meditation."
- quote: "At Yog Sakshi Studio, we don’t just stretch and strengthen — we breathe, we grow, we glow. Yoga isn’t about the perfect pose — it’s about presence, progress, and personal connection."
COME FLOW WITH US: Healthy Body — "Building strength, flexibility, and balance for a healthier body." / Calm Mind — "A mindful practice that promotes relaxation, focus, and mental clarity." / Spirituality — "A journey inward that nurtures awareness, presence, and inner harmony." / Relations — "Cultivating awareness and harmony to strengthen personal relationships."
WHY PRACTICE WITH US / THE BENEFITS WE GET FROM PRACTICING YOGA ARE MANIFOLD / "Discover a transformative journey that harmonizes your body, mind, and spirit. Our holistic approach ensures you experience the profound benefits of yoga." List: Improved flexibility & balance; Increased muscle strength; Better posture & alignment; Stress reduction & inner peace; Enhanced focus & concentration; Boosted immune system; Better sleep quality; Increased energy levels.
OUR PHILOSOPHY / TRANSFORM YOUR BODY, CALM YOUR MIND / "We purposefully keep our class sizes small to ensure every student receives individual guidance and adjustments. Yoga is a personal journey, and we are here to support your unique path with care and attention." / "Whether you are a beginner taking your first breath on the mat or an experienced practitioner deepening your practice, our studio offers a sanctuary for growth, connection, and peace." / BOOK YOUR CLASS / badge 14+ YEARS EXPERIENCE.
Then ContactSection. Images: `/images/sakshi.JPG`, `/images/about/sakshi_pranayama.webp`, `/images/client/sakshi-meditation.webp`, `/images/client/sakshi-wheel.webp`, `/images/client/sakshi-side-balance.webp`, `/images/client/sakshi-upper-back-stretch.webp`, `/images/p-11.png`, flower-bg-1/2.

## CLASSES `/classes`
Hero slider (fixed text, 5 background images rotate: `/images/classes/hero/slide_1_meditation.webp`, `slide_2_camel.webp`, `slide_3_alignment.webp`, `slide_4_balance.webp`, `slide_5_flexibility.webp`; alts: "Sakshi seated in meditation outdoors", "Sakshi practising camel pose outdoors", "Sakshi practising a standing side stretch outdoors", "Sakshi practising an arm balance outdoors", "Sakshi practising a supported inversion outdoors"):
CLASSES / LIVE ONLINE YOGA · ZOOM / "Led by Certified instructor, 14+ years" / ONLINE GROUP YOGA · MON TO FRI / H1 "Your Daily Yoga Practice, Guided Live" / "Small-batch live classes from the comfort of your home, with real-time posture corrections and personal guidance. Beginner and intermediate friendly." / BOOK YOUR CLASS + "View pricing plans" / "Small batches · Live posture corrections" / facts: 60-minute sessions · 4 batches a day · 20 classes a month · Diet plan on 3 and 6 month plans.
"How classes work": What you get — Online group yoga, live on Zoom / Small batches, so every client gets attention / Live posture corrections during practice / Personal guidance whenever you need it. "Pick your time" All times IST · 60 minutes each — MORNING 6:00 – 7:00 AM Certified instructor; 7:00 – 8:00 AM Certified instructor; 8:30 – 9:30 AM With Sakshi; EVENING 6:30 – 7:30 PM With Sakshi. "At a glance": DAYS Monday to Friday · 20 classes a month; LEVEL Beginner & Intermediate; FORMAT Live on Zoom. "Included in 3 and 6 month plans": Complimentary Diet Plan / Flexible Time Slot Option / Ongoing guidance and doubt support. BOOK YOUR CLASS.
WEEKLY CLASS SCHEDULE / "Online Group Yoga · Live on Zoom · 60 minutes · All times IST" / caption "4 online group yoga batches, Monday to Friday, Indian Standard Time". Table: Time (IST) × Monday..Sunday; Mon–Fri cells "GROUP YOGA / Live on Zoom / <instructor> / BOOK YOUR CLASS" (link /checkout?batch=<time>); Sat/Sun "No regular batch". Note "On smaller screens, swipe across the schedule to see all days."
PRICING PLANS (id `pricing-plans`) / "Practice yoga from the comfort of your home" / "Certified instructor · 14+ years experience" / DURATION 60-minute live sessions · SCHEDULE Mon to Fri · 20 classes a month · LEVEL Beginner and intermediate friendly · FORMAT Live on Zoom with real-time posture corrections.
Cards: 1 MONTH PLAN ₹3,999 "20 live classes" BOOK YOUR CLASS; 3 MONTH PLAN ₹9,999 "₹3,333/month" "Save 17%" "Diet plan + flexible slots"; BEST VALUE 6 MONTH PLAN ₹17,999 "₹2,999/month" "Save 25%" "Diet plan + flexible slots". BONUSES / INCLUDED IN 3 AND 6 MONTH PLANS: Complimentary Diet Plan / Flexible Time Slot Option / Ongoing guidance and doubt support. Footnote: "Monthly equivalents are rounded down. Full plan total is paid upfront; savings compare with ₹3,999 paid monthly."
Then Testimonials. (Buttons link `/checkout?plan=<planId>#your-details`.)
Offers: when an admin pricing offer is active, cards show old price struck through (`oldPricePaise`), "+N months free" (`extraMonths`), and an OfferStrip banner (`strip` text).

## BLOG `/blog`, `/blog/:id`
Heading "Yog Sakshi Blog"; cards: date badge (MAY / 8), "By Sakshi Dubey / Meditation", title uppercase, excerpt, READ MORE, share FB / LI / PI. Bottom quote: "YOGA, TO ME, IS NOT ABOUT PERFECTION. IT'S ABOUT CREATING A LIFE THAT FEELS ALIGNED, RESILIENT, AND DEEPLY YOUR OWN." — Sakshi Dubey · Yog Sakshi. Detail page renders `content` paragraphs (split on blank lines), image, back to /blog, share links.

## CONTACT `/contact-us`
CONTACT US / GET IN TOUCH banner. Form section id `enquiry`: SEND A MESSAGE / ASK US ANYTHING / "Questions about classes, timings or plans? Write to us here and the studio will get back to you." Fields: NAME* (name), hint "Give us a phone number, an email, or both, so we can reply.", PHONE / WHATSAPP (phone, tel), EMAIL (email), MESSAGE* (textarea, counter 0/1000), hidden honeypot `website`. SEND MESSAGE → POST /api/enquiries.
GET IN TOUCH / NOT SURE WHERE TO START? ASK US / "Wondering which batch or plan suits you? Message us and we’ll help you choose, whether you’re new to yoga or getting back after a break." Cards: Email us — "For detailed questions and booking support" yogsakshi26@gmail.com; Chat on WhatsApp — "The quickest way to get answers and book your class" +91 78937 51525 MESSAGE US (wa.me); Follow on Instagram — "Daily yoga tips and class updates" @yog_sakshi. "We reply on WhatsApp within 2 hours." BOOK YOUR CLASS / View pricing plans. Then Instagram section.

## FAQS `/faqs`
FAQS / YOUR QUESTIONS, ANSWERED; accordion from `/api/faqs` (13 items, see seed JSON in research/seed-data.json).

## TERMS `/terms` (exact)
TERMS & CONDITIONS
"At Yog Sakshi, we prioritize your transformation through discipline and consistency. To ensure fairness, commitment, and smooth operations, we have a strict No Refund, No Plan Hold & No Transfer policy for all our offerings."
"This applies across all online group classes, wellness coaching, and workshops."
❌ No Refunds — "Once you enroll and make a payment, no refund will be issued under any circumstances, including:" Change of mind after purchase; Scheduling conflicts or personal commitments; Illness, travel, or emergencies; Technical issues (internet/device problems on the client's side); Incomplete attendance or missed sessions; Lack of interest/motivation post joining; Due to pregnancy
⏸ No Plan Holds or Extensions — "All plans are time-bound (e.g., 1 month = 20 sessions). No plan can be paused, extended, or carried forward, even for reasons like:" Exams, travel, or vacation; Personal/family emergencies; Health issues during the plan; Festivals or holidays; Busy work schedules or time zone conflicts
🔁 No Transfers — "Plans are non-transferable and meant solely for the individual who purchased them. You cannot transfer your class package to:" A family member or friend; Another existing/new student; A later date or upcoming batch
✉️ Booking emails — "We send booking confirmations by email through Brevo (Sendinblue SAS), an email delivery service. Brevo receives your name, email address and booking details only to send these emails."
⚠️ Please read carefully before you commit — "We recommend joining only when you are ready to show up for yourself, regularly and sincerely. Your health journey deserves your full attention – and we're here to support you 100% when you're all in." / "For any doubts before joining, feel free to DM @yog_sakshi or email yogsakshi26@gmail.com"

## CHECKOUT `/checkout`
Hero: START YOUR JOURNEY / BOOK / A CLASS / "Ready to transform your mind and body? Book your session now and experience the power of authentic yoga practice." / BOOK YOUR CLASS (scrolls to #your-details); hero image `/images/book.png`. Feature row: Live Interactive Sessions · Group Yoga Live Batches · Community Access · Expert Instructors · Flexible Scheduling · Affordable Packages. BACK TO HOME.
Left panel: BEGIN YOUR / journey / "You are just one step away from transforming your mind, body, and soul. Secure your spot in our exclusive sessions today." / link "Already agreed a fee with the studio? Pay agreed amount" → /pay-agreed-amount / "+2k Trusted by Many" / "\"The best decision I made for my wellness journey. Highly recommended!\""
Form (id your-details), sections:
- Your Details: NAME* (name, ph "e.g. Aditi Sharma"), AGE* (number, "e.g. 27"), WEIGHT (KG) (optional, "e.g. 65"), GENDER* radio Female/Male, WHATSAPP NUMBER* (tel "+91 ...."), INSTAGRAM USERNAME* ("@yourusername"), EMAIL* ("name@example.com"), CITY / STATE* ("e.g. Mumbai, Maharashtra")
- Class Preferences: PROGRAM* (yogaType — read-only text "Online Group Yoga"), SELECT PRICING* (plan select: "Select a plan...", "1 Month Plan - ₹3,999", "3 Month Plan - ₹9,999", "6 Month Plan - ₹17,999 (Best Value)"), "Have a coupon code?" (expands input + APPLY; shows discount / error), PREFERRED BATCH TIME (IST)* radio 6:00 AM / 7:00 AM / 8:30 AM / 6:30 PM, "Live online, Monday to Friday.", DATE OF JOINING* (date, min today)
- Yoga Experience: HAVE YOU PRACTICED YOGA BEFORE?* Yes/No; DO YOU KNOW HOW TO PERFORM SURYA NAMASKAR?* Yes/No/Very Little
- Health Information: ANY METABOLIC SYNDROME? checkboxes Diabetes, High/low BP, Heart diseases, Arthritis, No (selecting "No" clears others & vice versa); ANY ENDOCRINE DISORDER? PCOD / PCOS, Endometriosis, Fibroids, Thyroid, No; ANY OTHER HEALTH CONDITION? (otherHealth textarea "Please describe here...")
- Message for Yog Sakshi (message textarea "Feel free to leave a message here...")
- checkbox "I agree to the Terms & Conditions and Privacy Policy" (link /terms) — required
- CONFIRM BOOKING button (shows payable amount) / "Secure & Confidential. We respect your privacy."
Success state: booking confirmed card with amount paid, Razorpay payment id as reference, receipt number; if booking confirmation failed after payment, show retry-confirmation panel ("Keep this page open until confirmation is complete." + payment id).

## PAY AGREED AMOUNT `/pay-agreed-amount`
Link "CHOOSE A REGULAR PLAN" → /checkout. PAY AGREED AMOUNT / "Enter the fee you have agreed with the studio and complete your enrollment details. Your booking is confirmed once your payment is verified." / "Minimum payment: ₹1,999" / "Your class duration and any extras are as agreed with the studio. This payment does not select a 1, 3 or 6 month plan." Same form but plan select replaced by AGREED AMOUNT (₹)* with hint "Minimum ₹1,999. Enter the fee agreed with the studio, in rupees." Button PAY AGREED AMOUNT. No coupon.

## Payment flow (replicate)
1. Client loads `https://checkout.razorpay.com/v1/checkout.js` dynamically (alert "Razorpay SDK failed to load. Are you online?" on failure).
2. POST `/api/payment/create-order` body `{plan, expectedAmountPaise, couponCode?, expectedExtraMonths?}` (agreed: POST `/api/payment/create-agreed-order` `{amountPaise}`); server computes amount from DB pricing + active offer + coupon, rejects if mismatch with expected (price changed → ask user to refresh), creates Razorpay order (receipt id), stores a PendingBooking/order record, returns `{id, amount, currency, keyId}`.
3. Razorpay options: key, amount, currency INR, name "Yog Sakshi Studio", description plan title, order_id, prefill {name,email,contact:whatsapp}, theme color `#3E4939`, modal.ondismiss → stop loading; `payment.failed` → alert description.
4. handler → POST `/api/bookings` (or `/api/bookings/agreed`) with `{...intakeFields, razorpay_order_id, razorpay_payment_id, razorpay_signature}`; server verifies HMAC-SHA256(order_id|payment_id, KEY_SECRET), idempotent on payment id, saves Booking, sends confirmation email (Brevo; console stub when no BREVO_API_KEY), returns `{success, receipt}`.
5. POST `/api/payment/webhook` verifies `X-Razorpay-Signature` with webhook secret, marks order paid on `payment.captured` / `order.paid` (safety net when browser closes).
6. Coupons: POST `/api/payment/check-coupon` `{code, plan}` → `{valid, message?, discountPaise, finalPaise, code}`. Coupon model: code (uppercase), type percent|flat, value, appliesTo plan ids, active, startsAt/expiresAt, maxUses, usedCount.
7. DEV MODE: if Razorpay keys are placeholders, server exposes `mock` mode: create-order returns `{mock:true}` and client shows a "Test payment (dev mode)" confirm dialog which calls bookings with a fake signed payment so the full flow is testable without keys. Clearly labeled; disabled when real keys are present.

## Public API (observed shapes)
- GET `/api/site-content` → `{ pricing:{bestValueLabel, plans:[{planId:"1-month",title:"1 Month Plan",months:1,amountPaise:399900,highlight:false,now:"₹3,999"}, {planId:"3-month",...,months:3,amountPaise:999900,now:"₹9,999"}, {planId:"6-month",...,months:6,amountPaise:1799900,highlight:true,now:"₹17,999"}], bonuses:{items:["Complimentary Diet Plan","Flexible Time Slot Option","Ongoing guidance and doubt support"], planIds:["3-month","6-month"], cardLine:"Diet plan + flexible slots", heroFact:"Diet plan on 3 and 6 month plans"}}, pages:{home|about|classes|checkout|contact|faq|blog|terms:{images:{},galleries:{},text:{}}}, site:{images,galleries,text,contact:{phone,email,socials:{instagram,facebook,youtube,linkedin}}}, heroes:{homeHero:{image,alt,custom}, checkoutHero:{image:"/images/book.png",...}, classesSlides:[...5]}, offers?: {active, strip, plans:[{planId, extraMonths, oldPricePaise}], agreedExtraMonths} }` — page `text` overrides let admin edit any copy key (fallback to hard-coded defaults).
- GET `/api/pricing` → `[{title:"1 Month Plan", now:"₹3,999", highlight:false}, ...]`
- GET `/api/class-schedule/group` → `{days:["Monday",...,"Friday"], batches:[{time:"6:00 AM", info:"Certified Yoga Instructor", slot:"6:00 - 7:00 AM"}, {time:"7:00 AM",...,slot:"7:00 - 8:00 AM"}, {time:"8:30 AM", info:"Sakshi (Holistic Wellness Coach)", slot:"8:30 - 9:30 AM"}, {time:"6:30 PM", info:"Sakshi (Holistic Wellness Coach)", slot:"6:30 - 7:30 PM"}]}`
- GET `/api/testimonials` → `[{_id, author, city, text, image, removedAt}]` (8 items)
- GET `/api/faqs` → `[{_id, question, answer, order}]`
- GET `/api/blog` → `[{_id,title,author,category,excerpt,content,image,imagePublicId,createdAt}]`, GET `/api/blog/:id`
- GET `/api/instagram/feed` → `[{_id,url,image,alt,order}]`
- GET `/api/popup-banner` → `{enabled:false, showWith:"always", desktopImage:"", mobileImage:"", altText:"", linkUrl:"/checkout#your-details", buttonText:"Book your class"}`
- POST `/api/enquiries` `{name, phone, email, message, website(honeypot)}`
- Admin (JWT bearer; 401 `{"error":"Admin authentication required"}`): POST `/api/auth/login`, GET `/api/auth/me`, CRUD `/api/testimonials`, `/api/faqs`, `/api/blog`, `/api/coupons`, `/api/enquiries`, PUT `/api/class-schedule/group`, GET/PUT `/api/pricing-offers`, GET/PUT `/api/page-content/:page`, PUT `/api/popup-banner`, CRUD `/api/instagram`, GET `/api/content-history`, GET `/api/bookings` (+ CSV), image upload endpoint (local `server/uploads` in dev; Cloudinary when env set).

Full seed data (testimonials, FAQs, blog, instagram, schedule, pricing) is in `research/seed-data.json`.
