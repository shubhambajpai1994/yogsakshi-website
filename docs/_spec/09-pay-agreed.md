---

## P. PAY AGREED AMOUNT `/pay-agreed-amount`

Same `Checkout` component as `/checkout` (08-checkout.md) rendered with `paymentMode="agreed"`. Only the differences are listed here; everything else (form card, field classes, radios/checkboxes, "No" exclusion, terms, retry panel, loading state, Razorpay flow) is identical.
Meta title identical: `Book Your Online Yoga Class | Yog Sakshi`.

### P.1 Page-level differences
- **No hero and no OfferStrip**: the `<div class="pt-20">…</div>` block (C.1) is not rendered. The page starts directly with the background layers + `#your-details` container (`pt-32` gives the header offset).
- Left panel:
```html
<div class="lg:col-span-5 pt-8">
 <a href="/checkout" class="flex w-fit items-center gap-2 text-[#7A8B6E] font-lato text-sm font-bold uppercase tracking-wider mb-8 hover:text-[#3E4939] transition-colors"><!-- ArrowRight 16 class="rotate-180" -->Choose a regular plan</a>
 <div class="relative inline-block mb-6"><h1 class="font-family-edensor text-[#3E4939] text-[48px] md:text-[64px] leading-[1] uppercase tracking-wide">Pay agreed amount</h1></div>
 <p class="font-lato text-[#5A6655] text-[16px] leading-relaxed mb-10 max-w-md">Enter the fee you have agreed with the studio and complete your enrollment details. Your booking is confirmed once your payment is verified.</p>
 <div class="border-t border-[#E8E4DC] pt-6 font-lato text-[#3E4939]">
   <p class="font-bold mb-2">Minimum payment: ₹1,999</p>
   <p class="text-[#5A6655] leading-relaxed">Your class duration and any extras are as agreed with the studio. This payment does not select a 1, 3 or 6 month plan.</p></div>
</div>
```
  No "Already agreed a fee…" link and NO trust card (+2k / quote). `Minimum payment: ₹1,999` is hard-coded; heading = `form.agreedHeading`, intro = `form.agreedIntro`, note = `form.durationNote` (hidden if empty).

### P.2 Form differences (Class Preferences section)
- `Select Pricing *` select AND the whole coupon block are replaced by:
```html
<div class="group">
 <label class="{LABEL}" for="agreedAmount">Agreed amount (₹) *</label>
 <div class="relative"><div class="{ICON_WRAP}"><!-- IndianRupee 20 sw1.5 --></div>
  <input id="agreedAmount" name="agreedAmount" type="text" inputmode="decimal" required class="{INPUT}" placeholder="e.g. 1999"
         aria-describedby="agreed-amount-hint[ agreed-amount-error]" aria-invalid={!!error}></div>
 <p id="agreed-amount-hint" class="mt-2 font-lato text-sm text-[#5A6655]">Minimum ₹1,999. Enter the fee agreed with the studio, in rupees.</p>
 {offer.agreedExtraMonths > 0 && <p class="mt-2 font-lato text-sm font-bold text-[#3E4939]">+{n} free month{s} with this payment</p>}
 {error && <p id="agreed-amount-error" role="alert" class="mt-2 font-lato text-sm text-red-700">Enter an amount of at least ₹1,999, with no more than two decimal places.</p>}
</div>
```
  Typing clears the error. No live (on-change) validation — the error appears only on submit.
- Parse/validation (`parseAgreed`, returns paise or null):
```ts
if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(v) || v.length > 20) return null;
const [r, p = ''] = v.split('.'); const paise = Number(r + p.padEnd(2, '0'));
return Number.isSafeInteger(paise) && paise >= 199900 ? paise : null;
```
  (no commas, no ₹, no spaces accepted). On null: set error, focus `#agreedAmount`, stop.
- Form state `plan` is fixed to `"agreed-amount"`; intake sent = `{...form, agreedAmount: "<raw string>"}` (no `expectedAmountPaise`); `expectedExtraMonths = offer.agreedExtraMonths ?? 0` when offer context is ready.
- Endpoints: POST `/api/payment/create-agreed-order` (body = intake [+ expectedExtraMonths]; server must parse `agreedAmount` the same way and return `amount === parsed paise`), then POST `/api/bookings/agreed`. 409 without message → alert `This offer has changed. Please reload to review it before paying.`
- Submit button idle label: `Pay agreed amount` (uppercase via CSS → "PAY AGREED AMOUNT") + ArrowRight 18. Disabled rule omits the plan conditions (still needs terms ticked + schedule loaded).
- Razorpay `description: "Agreed-fee booking payment"` (rest of options identical).

### P.3 Success differences
- Heading hard-coded `Agreed-fee booking confirmed` (text paragraph still `success.text`).
- Extra `<dl>` with `Amount paid` (`text-2xl font-bold`, formatted ₹) and `Payment reference` (Razorpay payment id, `break-all`) — markup in C.7.
- Receipt line for agreed bookings (`paidMonths: null`): `₹2,500 paid` or `₹2,500 paid · +1 free month on top of your agreed plan`.
