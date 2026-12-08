/**
 * `/checkout` — docs/_spec/08-checkout.md. Hero + intake form + Razorpay (plan mode).
 * OWNER: Frontend Dev 4 (checkout).
 */
import BookingForm from '@/components/checkout/BookingForm';

export default function Checkout() {
  return <BookingForm paymentMode="plan" />;
}
