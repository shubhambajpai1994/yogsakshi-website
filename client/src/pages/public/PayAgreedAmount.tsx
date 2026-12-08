/**
 * `/pay-agreed-amount` — docs/_spec/09-pay-agreed.md. Same component as /checkout in 'agreed' mode
 * (no hero / offer strip / coupon; amount input with ₹1,999 minimum).
 * OWNER: Frontend Dev 4 (checkout).
 */
import BookingForm from '@/components/checkout/BookingForm';

export default function PayAgreedAmount() {
  return <BookingForm paymentMode="agreed" />;
}
