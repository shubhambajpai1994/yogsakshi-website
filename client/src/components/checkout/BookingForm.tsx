/**
 * Booking page body shared by `/checkout` (paymentMode 'plan') and `/pay-agreed-amount` ('agreed').
 * Port of the live `Checkout` component (docs/_spec/08-checkout.md, 09-pay-agreed.md):
 * background layers, left panel, form card (intake form / success screen), coupon UI,
 * retry-confirmation panel and the Razorpay flow (C.9).
 *
 * Wire format follows shared/types.ts (BookingIntake / CreateOrderRequest / VerifyBookingRequest).
 * DEV MOCK MODE (architecture §7.1): when create-order answers `mock: true` the Razorpay SDK is
 * not loaded; a "Test payment (dev mode)" dialog posts the server's pre-signed fake payment instead.
 *
 * OWNER: Frontend Dev 4 (checkout).
 */
import {
  Activity,
  ArrowRight,
  Calendar,
  CircleCheckBig,
  Clock,
  Heart,
  IndianRupee,
  Instagram,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Sparkles,
  Ticket,
  User,
  Weight,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  ENDOCRINE_OPTIONS,
  METABOLIC_OPTIONS,
  PLAN_IDS,
  type BookingIntake,
  type BookingReceiptSummary,
  type CheckCouponResponseWithLabel,
  type CmsFieldsValue,
  type CreateOrderResponse,
  type EndocrineOption,
  type Gender,
  type MetabolicOption,
  type PlanId,
  type RazorpayPaymentFields,
  type SuryaNamaskarAnswer,
  type VerifyBookingResponseWithSummary,
  type YesNo,
} from '@shared/types';
import OfferStrip from '@/components/OfferStrip';
import CheckoutHero from '@/components/checkout/CheckoutHero';
import MockPaymentDialog from '@/components/checkout/MockPaymentDialog';
import {
  formatDaysLive,
  isCouponCodeFormat,
  isReceiptSummary,
  normalizeCouponCode,
  parseAgreedAmount,
  receiptLine,
} from '@/components/checkout/checkoutUtils';
import { useClassSchedule } from '@/hooks/useClassSchedule';
import { formatINR, usePricingPlans, type PricingPlanView } from '@/hooks/usePricingPlans';
import { useHoldStyle, useSection, useSiteContent } from '@/hooks/useSiteContent';
import { config, isApiConfigured, whatsappDisplay, whatsappHref } from '@/config';
import { api, ApiError, apiFetch, isBookingUnavailable } from '@/lib/api';
import { asset } from '@/lib/asset';
import { loadRazorpayScript, type RazorpayOptions } from '@/lib/razorpay';

export type PaymentMode = 'plan' | 'agreed';

/* ------------------------------------------------------------------------ */
/* Live class constants (verbatim)                                           */
/* ------------------------------------------------------------------------ */

const LABEL =
  'block font-lato text-[#7A8B6E] font-bold text-xs uppercase tracking-widest mb-2 group-focus-within:text-[#3E4939] transition-colors';
const INPUT =
  'w-full bg-[#FAFAF9] border-b-2 border-[#E8E4DC] rounded-t-lg py-4 pl-12 pr-4 text-[#3E4939] placeholder-[#D4CFC4] focus:outline-none focus:border-[#3E4939] focus:bg-white transition-all';
const SELECT =
  'w-full bg-[#FAFAF9] border-b-2 border-[#E8E4DC] rounded-t-lg py-4 pl-12 pr-10 text-[#3E4939] focus:outline-none focus:border-[#3E4939] focus:bg-white transition-all appearance-none cursor-pointer';
const ICON_WRAP =
  'absolute left-0 bottom-0 top-0 w-12 flex items-center justify-center text-[#B8A47E] group-focus-within:text-[#3E4939] transition-colors';
const SECTION_H4 = 'font-family-edensor text-[#3E4939] text-xl mb-4 flex items-center gap-2';
const RADIO_PILL =
  'flex items-center gap-2 cursor-pointer px-4 py-2.5 rounded-xl border border-[#E8E4DC] hover:border-[#B8A47E] transition-all text-sm font-lato text-[#3E4939] has-[:checked]:bg-[#3E4939] has-[:checked]:text-white has-[:checked]:border-[#3E4939]';
const CHECK_PILL =
  'flex items-center gap-2 cursor-pointer px-3 py-2 rounded-lg border border-[#E8E4DC] hover:border-[#B8A47E] transition-all text-sm font-lato text-[#3E4939] has-[:checked]:bg-[#3E4939]/10 has-[:checked]:border-[#3E4939]';
const TEXTAREA =
  'w-full bg-[#FAFAF9] border-b-2 border-[#E8E4DC] rounded-t-lg py-3 px-4 text-[#3E4939] placeholder-[#D4CFC4] focus:outline-none focus:border-[#3E4939] focus:bg-white transition-all resize-none';
const CHECKBOX = 'w-4 h-4 rounded border-[#E8E4DC] text-[#3E4939] focus:ring-[#3E4939]';
const TERMS_LINK =
  'text-[#3E4939] font-semibold underline underline-offset-2 hover:text-[#B8A47E] transition-colors';

/* ------------------------------------------------------------------------ */
/* Live copy constants                                                       */
/* ------------------------------------------------------------------------ */

const PRICE_CHANGED = "This plan's price or offer has changed. Please reload to review it before paying.";
const OFFER_CHANGED = 'This offer has changed. Please reload to review it before paying.';
const COUPON_CHECK_FAILED = "Couldn't check the code. Please try again.";
const COUPON_INVALID = 'This coupon code is not valid.';
const COUPON_PLAN_CHANGED = 'Your coupon was removed because the plan changed. Apply it again for this plan.';
const AGREED_ERROR = 'Enter an amount of at least ₹1,999, with no more than two decimal places.';
const freeMonths = (n: number) => `+${n} free month${n === 1 ? '' : 's'}`;

/* ------------------------------------------------------------------------ */
/* Types                                                                     */
/* ------------------------------------------------------------------------ */

type ArrayField = 'metabolicSyndrome' | 'endocrineDisorder';

interface FormState {
  name: string;
  age: string;
  weight: string;
  gender: string;
  whatsapp: string;
  instagram: string;
  email: string;
  city: string;
  yogaType: string;
  plan: string;
  batchTime: string;
  joiningDate: string;
  practicedBefore: string;
  suryaNamaskar: string;
  metabolicSyndrome: string[];
  endocrineDisorder: string[];
  otherHealth: string;
  message: string;
}

interface AppliedCoupon {
  code: string;
  label: string;
  plan: string;
  pricePaise: number;
  discountPaise: number;
  finalPaise: number;
}

/** Everything needed to (re-)confirm a captured payment. */
interface PendingBooking {
  /** request body without the Razorpay fields (intake + plan + couponCode) */
  intake: Record<string, unknown>;
  payment: RazorpayPaymentFields;
  amountPaise: number;
  /** receipt summary built from what the page displayed (used when the server sends none) */
  fallbackSummary: BookingReceiptSummary;
}

interface SuccessState {
  amountPaise: number;
  reference: string;
  receipt: BookingReceiptSummary | null;
}

interface MockPaymentState {
  order: CreateOrderResponse;
  planLabel: string;
  onConfirm: () => void;
}

/* ------------------------------------------------------------------------ */
/* Helpers                                                                   */
/* ------------------------------------------------------------------------ */

/** Server-provided message of an ApiError (null when the body had none). */
function serverMessage(e: unknown): string | null {
  if (!(e instanceof ApiError)) return null;
  return e.message && e.message !== `Request failed (${e.status})` ? e.message : null;
}

/** Live `L`: validate a successful check-coupon response. */
function toAppliedCoupon(d: CheckCouponResponseWithLabel | null, plan: string): AppliedCoupon | null {
  if (!d || typeof d !== 'object' || d.valid !== true || typeof d.code !== 'string') return null;
  const { discountPaise, finalPaise } = d;
  const pricePaise = d.pricePaise ?? finalPaise + discountPaise;
  if (
    typeof pricePaise !== 'number' ||
    typeof discountPaise !== 'number' ||
    typeof finalPaise !== 'number' ||
    ![pricePaise, discountPaise, finalPaise].every(Number.isSafeInteger) ||
    finalPaise <= 0 ||
    discountPaise < 0 ||
    pricePaise !== finalPaise + discountPaise
  ) {
    return null;
  }
  const label = typeof d.label === 'string' && d.label ? d.label : `${formatINR(discountPaise)} off`;
  return { code: d.code, label, plan, pricePaise, discountPaise, finalPaise };
}

/** Live `z`: plan <option> label. */
function planOptionLabel(p: PricingPlanView, offerLive: boolean, bestValueLabel: string): string {
  const best = p.highlight ? ` (${bestValueLabel})` : '';
  if (!offerLive) return `${p.title} - ${p.now}${best}`;
  const { oldPricePaise, extraMonths, totalMonths } = p.display;
  const was = oldPricePaise === null ? '' : ` (was ${formatINR(oldPricePaise)})`;
  const practise = extraMonths > 0 ? ` · practise ${totalMonths} months` : '';
  return `${p.title} – ${p.now}${was}${practise}${best}`;
}

/** Form state → BookingIntake (shared/types wire format). */
function toIntake(f: FormState): BookingIntake {
  const weight = f.weight.trim() === '' ? null : Number(f.weight);
  return {
    name: f.name.trim(),
    age: Number(f.age),
    weightKg: weight !== null && Number.isFinite(weight) ? weight : null,
    gender: f.gender as Gender,
    whatsapp: f.whatsapp.trim(),
    instagram: f.instagram.trim(),
    email: f.email.trim(),
    cityState: f.city.trim(),
    yogaType: f.yogaType,
    batch: f.batchTime,
    joiningDate: f.joiningDate,
    practicedBefore: f.practicedBefore as YesNo,
    suryaNamaskar: f.suryaNamaskar as SuryaNamaskarAnswer,
    metabolic: f.metabolicSyndrome as MetabolicOption[],
    endocrine: f.endocrineDisorder as EndocrineOption[],
    otherHealth: f.otherHealth,
    message: f.message,
    agreeTerms: true,
  };
}

const initialForm = (isAgreed: boolean): FormState => ({
  name: '',
  age: '',
  weight: '',
  gender: '',
  whatsapp: '',
  instagram: '',
  email: '',
  city: '',
  yogaType: 'Online Group Yoga',
  plan: isAgreed ? 'agreed-amount' : '',
  batchTime: '',
  joiningDate: '',
  practicedBefore: '',
  suryaNamaskar: '',
  metabolicSyndrome: [],
  endocrineDisorder: [],
  otherHealth: '',
  message: '',
});

/* ------------------------------------------------------------------------ */
/* Component                                                                 */
/* ------------------------------------------------------------------------ */

export default function BookingForm({ paymentMode = 'plan' }: { paymentMode?: PaymentMode }) {
  const isAgreed = paymentMode === 'agreed';
  const { schedule, loading: schedLoading, error: schedError } = useClassSchedule();
  const batches = schedule.batches;
  const [searchParams] = useSearchParams();
  const { content } = useSiteContent();
  const pricing = usePricingPlans();
  // live `usePricingPlans(!isAgreed)`: the agreed page doesn't need plans
  const plans = isAgreed ? [] : pricing.plans;
  const plansLoading = isAgreed ? false : pricing.loading;
  const plansError = isAgreed ? '' : (pricing.error ?? '');
  const offer = pricing.offer;
  const bestValueLabel = pricing.bestValueLabel;
  const offerContextReady = !!content;
  const agreedExtraMonths = offer?.agreedExtraMonths ?? 0;

  const hold = useHoldStyle();
  const formText = useSection<CmsFieldsValue>('checkout', 'form') ?? {};
  const trust = useSection<CmsFieldsValue>('checkout', 'trust') ?? {};
  const success = useSection<CmsFieldsValue>('checkout', 'success') ?? {};
  const buttons = useSection<CmsFieldsValue>('site', 'buttons') ?? {};

  const [form, setForm] = useState<FormState>(() => initialForm(isAgreed));
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [agreedAmount, setAgreedAmount] = useState('');
  const [agreedError, setAgreedError] = useState('');
  const [successData, setSuccessData] = useState<SuccessState | null>(null);
  const [retryBooking, setRetryBooking] = useState<PendingBooking | null>(null);
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponNotice, setCouponNotice] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [applied, setApplied] = useState<AppliedCoupon | null>(null);
  const [mockPayment, setMockPayment] = useState<MockPaymentState | null>(null);
  // Platform: backend not configured / unreachable / payments not set up → WhatsApp notice (no raw alert).
  const [bookingUnavailable, setBookingUnavailable] = useState(() => !isApiConfigured());
  // GET /payment/config → mode 'disabled' / enabled:false (no Razorpay keys): never start a payment.
  const [paymentsDisabled, setPaymentsDisabled] = useState(false);
  const unavailableRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isApiConfigured()) return;
    const controller = new AbortController();
    api
      .getPaymentConfig({ signal: controller.signal })
      .then((c) => {
        if (c && (c.enabled === false || c.mode === 'disabled')) {
          setPaymentsDisabled(true);
          setBookingUnavailable(true);
        }
      })
      .catch(() => undefined); // unreachable: create-order on submit decides
    return () => controller.abort();
  }, []);
  const showUnavailable = () => {
    setBookingUnavailable(true);
    setIsLoading(false);
    window.setTimeout(() => unavailableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
  };
  const couponRequest = useRef(0);
  const couponInputRef = useRef<HTMLInputElement>(null);
  const removeRef = useRef<HTMLButtonElement>(null);
  const focusNext = useRef<'input' | 'remove' | null>(null);

  useLayoutEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === 'input') couponInputRef.current?.focus();
    else if (target === 'remove') removeRef.current?.focus();
  }, [couponOpen, applied]);

  // ?batch=<time> preselects a current batch
  useEffect(() => {
    const b = searchParams.get('batch');
    if (b && batches.some((x) => x.time === b)) setForm((f) => ({ ...f, batchTime: b }));
  }, [searchParams, batches]);

  // ?plan=1-month|3-month|6-month preselects the plan
  useEffect(() => {
    const p = searchParams.get('plan');
    if (!isAgreed && p && (PLAN_IDS as readonly string[]).includes(p)) setForm((f) => ({ ...f, plan: p }));
  }, [searchParams, isAgreed]);

  const clearCoupon = (notice = '') => {
    couponRequest.current += 1;
    setApplied(null);
    setCheckingCoupon(false);
    setCouponError('');
    setCouponNotice(notice);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'plan' && value !== form.plan) {
      if (applied) setCouponInput(applied.code);
      clearCoupon(applied ? COUPON_PLAN_CHANGED : '');
    }
    setForm((f) => ({ ...f, [name]: value }));
  };

  const applyCoupon = async () => {
    const code = normalizeCouponCode(couponInput);
    setCouponNotice('');
    if (!code) {
      setCouponError('Enter a coupon code.');
      return;
    }
    if (!form.plan) {
      setCouponError('Choose a plan first, then apply your code.');
      return;
    }
    if (!isCouponCodeFormat(code)) {
      setCouponError(COUPON_INVALID);
      return;
    }
    const req = ++couponRequest.current;
    const plan = form.plan;
    setCouponError('');
    setCheckingCoupon(true);
    let error = COUPON_CHECK_FAILED;
    let result: AppliedCoupon | null = null;
    try {
      const d = await apiFetch<CheckCouponResponseWithLabel>('/payment/check-coupon', {
        method: 'POST',
        body: { code, plan: plan as PlanId },
      });
      if (d?.valid === false) error = (typeof d.message === 'string' && d.message) || COUPON_INVALID;
      else result = toAppliedCoupon(d, plan);
    } catch (e) {
      if (e instanceof ApiError && (e.status === 400 || e.status === 429 || e.code === 'BUSY')) error = serverMessage(e) ?? COUPON_CHECK_FAILED;
    }
    if (req !== couponRequest.current) return; // stale response
    setCheckingCoupon(false);
    if (result) {
      focusNext.current = 'remove';
      setApplied(result);
      setCouponInput('');
    } else {
      setCouponError(error);
    }
  };

  const removeCoupon = () => {
    clearCoupon();
    setCouponInput('');
    setCouponOpen(true);
    focusNext.current = 'input';
  };

  const toggleArray = (field: ArrayField, v: string) => {
    setForm((f) => {
      const cur = f[field];
      if (v === 'No') return { ...f, [field]: cur.includes('No') ? [] : ['No'] };
      const rest = cur.filter((x) => x !== 'No');
      return { ...f, [field]: rest.includes(v) ? rest.filter((x) => x !== v) : [...rest, v] };
    });
  };

  const confirmBooking = async (p: PendingBooking) => {
    setIsLoading(true);
    try {
      const data = await apiFetch<VerifyBookingResponseWithSummary>(isAgreed ? '/bookings/agreed' : '/bookings', {
        method: 'POST',
        body: { ...p.intake, ...p.payment },
      });
      if (data && data.success) {
        const fromServer = isReceiptSummary(data.summary)
          ? data.summary
          : isReceiptSummary(data.receipt)
            ? (data.receipt as unknown as BookingReceiptSummary)
            : null;
        setSuccessData({
          amountPaise: p.amountPaise,
          reference: p.payment.razorpay_payment_id,
          receipt: fromServer ?? (isReceiptSummary(p.fallbackSummary) ? p.fallbackSummary : null),
        });
        setRetryBooking(null);
        setIsSuccess(true);
      } else {
        window.alert('Booking is not confirmed. Retry confirmation before paying again.');
      }
    } catch (e) {
      if (e instanceof ApiError) {
        window.alert(serverMessage(e) || 'Booking is not confirmed. Retry confirmation before paying again.');
      } else {
        window.alert('We could not confirm your booking. Retry confirmation below before paying again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (retryBooking) {
      await confirmBooking(retryBooking);
      return;
    }
    if (!isApiConfigured() || paymentsDisabled) {
      showUnavailable();
      return;
    }
    if (!form.plan) {
      window.alert('Please select a pricing plan.');
      return;
    }
    const plan = plans.find((x) => x.planId === form.plan);
    if (schedLoading || schedError || !batches.some((b) => b.time === form.batchTime)) {
      window.alert(schedError || 'Please choose a current batch before paying.');
      return;
    }
    if (!isAgreed && (plansLoading || plansError || !plan)) {
      window.alert('Please wait for the current pricing plans or reload before paying.');
      return;
    }
    const coupon = !isAgreed && applied?.plan === form.plan ? applied : null;
    const expected = isAgreed ? parseAgreedAmount(agreedAmount) : coupon ? coupon.finalPaise : plan!.amountPaise;
    if (isAgreed && expected === null) {
      setAgreedError(AGREED_ERROR);
      document.getElementById('agreedAmount')?.focus();
      return;
    }
    setAgreedError('');
    const expectedPaise = expected as number;
    const extra = offerContextReady ? (isAgreed ? agreedExtraMonths : plan!.display.extraMonths) : undefined;

    const intakeBase = toIntake(form);
    const intake: Record<string, unknown> = isAgreed
      ? { ...intakeBase }
      : { ...intakeBase, plan: form.plan, ...(coupon ? { couponCode: coupon.code } : {}) };
    const orderBody: Record<string, unknown> = isAgreed
      ? { amountPaise: expectedPaise }
      : { plan: form.plan, expectedAmountPaise: expectedPaise, ...(coupon ? { couponCode: coupon.code } : {}) };
    if (extra !== undefined) orderBody.expectedExtraMonths = extra;
    // Same intake as the later /bookings call (minus razorpay_*): lets the backend's reconcile job finish
    // the booking if the browser closes right after payment.
    orderBody.intake = intake;

    const fallbackSummary: BookingReceiptSummary = isAgreed
      ? { plan: null, amountPaise: expectedPaise, paidMonths: null, extraMonths: agreedExtraMonths }
      : {
          plan: plan!.title,
          amountPaise: expectedPaise,
          paidMonths: plan!.display.months,
          extraMonths: plan!.display.extraMonths,
          totalMonths: plan!.display.totalMonths,
          ...(coupon ? { couponCode: coupon.code, couponDiscountPaise: coupon.discountPaise, listPricePaise: coupon.pricePaise } : {}),
        };

    setIsLoading(true);
    try {
      let order: CreateOrderResponse;
      try {
        order = await apiFetch<CreateOrderResponse>(`/payment/${isAgreed ? 'create-agreed-order' : 'create-order'}`, {
          method: 'POST',
          body: orderBody,
        });
      } catch (err) {
        if (isBookingUnavailable(err)) {
          showUnavailable();
          return;
        }
        if (!(err instanceof ApiError)) throw err;
        if (err.code === 'BUSY' || err.code === 'PAYLOAD_TOO_LARGE') {
          window.alert(err.message);
          setIsLoading(false);
          return;
        }
        const msg = serverMessage(err);
        window.alert(
          (err.status === 400 || err.status === 409) && msg
            ? msg
            : err.status === 409
              ? isAgreed
                ? OFFER_CHANGED
                : PRICE_CHANGED
              : 'Failed to create payment order. Please try again.',
        );
        if (coupon && err.status === 409) {
          clearCoupon();
          setCouponInput(coupon.code);
          setCouponOpen(true);
        }
        setIsLoading(false);
        return;
      }
      if (
        !order?.id ||
        !order.keyId ||
        !Number.isSafeInteger(order.amount) ||
        order.amount <= 0 ||
        order.currency !== 'INR' ||
        order.amount !== expectedPaise
      ) {
        window.alert('Failed to create payment order. Please try again.');
        setIsLoading(false);
        return;
      }

      const onPaid = async (payment: RazorpayPaymentFields) => {
        const pending: PendingBooking = {
          intake,
          payment: {
            razorpay_payment_id: payment.razorpay_payment_id,
            razorpay_order_id: payment.razorpay_order_id,
            razorpay_signature: payment.razorpay_signature,
          },
          amountPaise: order.amount,
          fallbackSummary: { ...fallbackSummary, amountPaise: order.amount },
        };
        setRetryBooking(pending);
        await confirmBooking(pending);
      };

      // ---- dev mock mode: no Razorpay, clearly labelled test dialog ----
      if (order.mock) {
        if (!order.mockPaymentId || !order.mockSignature) {
          window.alert('Failed to create payment order. Please try again.');
          setIsLoading(false);
          return;
        }
        setMockPayment({
          order,
          planLabel: isAgreed ? 'Agreed amount' : `${plan!.title}${coupon ? ` (coupon ${coupon.code})` : ''}`,
          onConfirm: () => {
            setMockPayment(null);
            void onPaid({
              razorpay_order_id: order.id,
              razorpay_payment_id: order.mockPaymentId!,
              razorpay_signature: order.mockSignature!,
            });
          },
        });
        return;
      }

      if (!(await loadRazorpayScript()) || !window.Razorpay) {
        window.alert('Razorpay SDK failed to load. Are you online?');
        setIsLoading(false);
        return;
      }
      const options: RazorpayOptions = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Yog Sakshi Studio',
        description: isAgreed ? 'Agreed-fee booking payment' : 'Booking Payment',
        order_id: order.id,
        handler: async function (response) {
          await onPaid(response);
        },
        prefill: { name: form.name, email: form.email, contact: form.whatsapp },
        theme: { color: '#3E4939' },
        modal: {
          ondismiss: function () {
            setIsLoading(false);
          },
        },
      };
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (r) {
        window.alert(r.error.description);
        setIsLoading(false);
      });
      rzp.open();
    } catch (err) {
      if (isBookingUnavailable(err)) {
        showUnavailable();
        return;
      }
      console.error('Booking submission error:', err);
      window.alert('Failed to submit booking. Please check your connection and try again.');
      setIsLoading(false);
    }
  };

  const submitDisabled =
    isLoading ||
    checkingCoupon ||
    !agreedTerms ||
    (!retryBooking && (schedLoading || !!schedError)) ||
    (!isAgreed && !retryBooking && (plansLoading || !!plansError || !plans.some((p) => p.planId === form.plan)));

  const textField = (
    id: keyof FormState,
    label: string,
    Icon: typeof User,
    type: string,
    placeholder: string | undefined,
    extra: { required?: boolean; min?: string; max?: string } = { required: true },
  ) => (
    <div className="group">
      <label className={LABEL} htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <div className={ICON_WRAP}>
          <Icon size={20} strokeWidth={1.5} />
        </div>
        <input
          type={type}
          id={id}
          name={id}
          required={extra.required}
          min={extra.min}
          max={extra.max}
          value={form[id] as string}
          onChange={handleChange}
          className={INPUT}
          placeholder={placeholder}
        />
      </div>
    </div>
  );

  const radioGroup = (name: keyof FormState, options: readonly string[], wrap: string) => (
    <div className={wrap}>
      {options.map((v, i) => (
        <label key={v} className={RADIO_PILL}>
          <input
            type="radio"
            name={name}
            value={v}
            required={i === 0 || name !== 'gender' ? true : undefined}
            checked={form[name] === v}
            onChange={handleChange}
            className="sr-only"
          />
          {v}
        </label>
      ))}
    </div>
  );

  const checkGroup = (field: ArrayField, options: readonly string[]) => (
    <div className="flex flex-wrap gap-2 mt-1">
      {options.map((v) => (
        <label key={v} className={CHECK_PILL}>
          <input type="checkbox" checked={form[field].includes(v)} onChange={() => toggleArray(field, v)} className={CHECKBOX} />
          {v}
        </label>
      ))}
    </div>
  );

  return (
    <div className="w-full bg-[#FAFAF9] min-h-screen relative overflow-hidden">
      {!isAgreed && (
        <div className="pt-20">
          <OfferStrip className="relative z-10" />
          <div className="relative z-10 bg-[#F5F3EE]">
            <CheckoutHero />
          </div>
        </div>
      )}
      <div className="absolute top-0 left-0 w-full h-[750px] bg-[#F5F3EE] rounded-b-[60px] md:rounded-b-[100px] shadow-sm z-0" />
      <div className="absolute top-0 right-0 w-[200px] md:w-[500px] opacity-15 pointer-events-none z-0 animate-pulse-slow">
        <img src={asset('/images/flower-bg-2.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute bottom-0 left-0 w-[200px] md:w-[400px] opacity-15 pointer-events-none z-0 rotate-180">
        <img src={asset('/images/flower-bg-1.webp')} alt="" className="w-full h-auto" />
      </div>
      <div className="absolute top-40 left-10 w-64 h-64 bg-[#B8A47E]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-40 right-10 w-80 h-80 bg-[#7A8B6E]/10 rounded-full blur-3xl pointer-events-none" />

      <div id="your-details" className="max-w-6xl mx-auto px-4 md:px-8 relative z-10 pt-32 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* ---------------- Left panel ---------------- */}
          <div className="lg:col-span-5 pt-8">
            <Link
              to={isAgreed ? '/checkout' : '/'}
              className="flex w-fit items-center gap-2 text-[#7A8B6E] font-lato text-sm font-bold uppercase tracking-wider mb-8 hover:text-[#3E4939] transition-colors"
            >
              <ArrowRight className="rotate-180" size={16} />
              {isAgreed ? 'Choose a regular plan' : 'Back to Home'}
            </Link>
            <div className="relative inline-block mb-6">
              <h1
                className="font-family-edensor text-[#3E4939] text-[48px] md:text-[64px] leading-[1] uppercase tracking-wide"
                style={hold}
              >
                {isAgreed ? (
                  formText.agreedHeading
                ) : (
                  <>
                    {formText.line1} <br />
                    <span className="text-[#B8A47E] italic lowercase transform -translate-y-2 inline-block">
                      {formText.line2}
                    </span>
                  </>
                )}
              </h1>
            </div>
            <p className="font-lato text-[#5A6655] text-[16px] leading-relaxed mb-10 max-w-md" style={hold}>
              {isAgreed ? formText.agreedIntro : formText.intro}
            </p>
            {isAgreed ? (
              <div className="border-t border-[#E8E4DC] pt-6 font-lato text-[#3E4939]">
                <p className="font-bold mb-2">Minimum payment: ₹1,999</p>
                {formText.durationNote && (
                  <p className="text-[#5A6655] leading-relaxed" style={hold}>
                    {formText.durationNote}
                  </p>
                )}
              </div>
            ) : (
              <p className="font-lato text-[#5A6655] mb-8" style={hold}>
                {formText.agreedPrompt}{' '}
                <Link to="/pay-agreed-amount" className="text-[#3E4939] font-bold underline underline-offset-4">
                  {formText.agreedLink}
                </Link>
              </p>
            )}
            {!isAgreed && (
              <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-6 border border-[#E8E4DC] shadow-sm">
                <div className="flex items-center gap-4 mb-3">
                  <div className="flex -space-x-3">
                    <div className="w-10 h-10 rounded-full bg-[#D4CFC4] border-2 border-white" />
                    <div className="w-10 h-10 rounded-full bg-[#B8A47E] border-2 border-white" />
                    <div
                      className="w-10 h-10 rounded-full bg-[#3E4939] border-2 border-white flex items-center justify-center text-white text-xs font-bold"
                      style={hold}
                    >
                      {trust.value}
                    </div>
                  </div>
                  <div>
                    <p className="font-family-edensor text-[#3E4939] text-xl" style={hold}>
                      {trust.label}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-[#7A8B6E] italic" style={hold}>
                  "{trust.quote}"
                </p>
              </div>
            )}
          </div>

          {/* ---------------- Form card ---------------- */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-[32px] p-8 md:p-12 shadow-[0_20px_50px_rgba(62,73,57,0.08)] border border-[#E8E4DC]/80 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-[#B8A47E]/10 to-transparent rounded-bl-[100px] pointer-events-none" />
              {isSuccess ? (
                <div className="text-center py-10 animate-fade-in" data-testid="booking-success">
                  <div className="w-24 h-24 bg-[#3E4939]/5 rounded-full flex items-center justify-center mx-auto mb-6 relative">
                    <div className="absolute inset-0 border border-[#3E4939]/20 rounded-full animate-ping" />
                    <CircleCheckBig size={48} className="text-[#3E4939]" strokeWidth={1.5} />
                  </div>
                  <h2 className="font-family-edensor text-[#3E4939] text-4xl mb-4" style={isAgreed ? undefined : hold}>
                    {isAgreed ? 'Agreed-fee booking confirmed' : success.heading}
                  </h2>
                  <p className="font-lato text-[#5A6655] mb-8 max-w-sm mx-auto" style={hold}>
                    {success.text}
                  </p>
                  {successData?.receipt && (
                    <p className="font-lato font-bold text-[#3E4939] mb-8 max-w-sm mx-auto">
                      {receiptLine(successData.receipt)}
                    </p>
                  )}
                  {isAgreed && successData && (
                    <dl className="font-lato text-[#3E4939] mb-8 space-y-2">
                      <div>
                        <dt className="text-sm text-[#5A6655]">Amount paid</dt>
                        <dd className="text-2xl font-bold">{formatINR(successData.amountPaise)}</dd>
                      </div>
                      <div>
                        <dt className="text-sm text-[#5A6655]">Payment reference</dt>
                        <dd className="break-all">{successData.reference}</dd>
                      </div>
                    </dl>
                  )}
                  <button
                    onClick={() => setIsSuccess(false)}
                    className="inline-flex items-center gap-2 text-[#3E4939] font-bold uppercase tracking-wider text-sm hover:text-[#B8A47E] transition-colors"
                    style={hold}
                  >
                    <ArrowRight className="rotate-180" size={16} />
                    {buttons.book}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="relative z-10 space-y-10">
                  {retryBooking && (
                    <p role="status" className="rounded-xl bg-[#F5F3EE] p-4 font-lato text-sm text-[#3E4939]">
                      Your booking is awaiting confirmation. Retry below before making another payment. Your original
                      booking details will be used. If this continues, contact the studio with your payment ID:{' '}
                      {retryBooking.payment.razorpay_payment_id}. Keep this page open until confirmation is complete.
                    </p>
                  )}
                  <fieldset disabled={isLoading || !!retryBooking} className="min-w-0 space-y-10">
                    {/* Your Details */}
                    <div>
                      <div className="flex items-center gap-3 mb-6">
                        <Sparkles className="text-[#B8A47E]" size={24} />
                        <h3 className="font-family-edensor text-[#3E4939] text-3xl">Your Details</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {textField('name', 'Name *', User, 'text', 'e.g. Aditi Sharma')}
                        {textField('age', 'Age *', Calendar, 'number', 'e.g. 27', { required: true, min: '5', max: '100' })}
                        {textField('weight', 'Weight (kg)', Weight, 'number', 'e.g. 65', {})}
                        <div>
                          <label className={LABEL}>Gender *</label>
                          {radioGroup('gender', ['Female', 'Male'], 'flex gap-3 mt-1')}
                        </div>
                        {textField('whatsapp', 'WhatsApp Number *', Phone, 'tel', '+91 ....')}
                        {textField('instagram', 'Instagram Username *', Instagram, 'text', '@yourusername')}
                        {textField('email', 'Email *', Mail, 'email', 'name@example.com')}
                        {textField('city', 'City / State *', MapPin, 'text', 'e.g. Mumbai, Maharashtra')}
                      </div>
                    </div>

                    <div className="border-t border-[#E8E4DC]" />

                    {/* Class Preferences */}
                    <div>
                      <h4 className={SECTION_H4}>
                        <Clock className="text-[#B8A47E]" size={20} />
                        Class Preferences
                      </h4>
                      <div className="space-y-6">
                        <div className="group">
                          <label className={LABEL} htmlFor="yogaType">
                            Program *
                          </label>
                          <div className="relative">
                            <div className={ICON_WRAP}>
                              <Activity size={20} strokeWidth={1.5} />
                            </div>
                            <input
                              type="text"
                              id="yogaType"
                              name="yogaType"
                              readOnly
                              value={`Online Group Yoga (Live on Zoom · ${formatDaysLive(schedule.days, true)})`}
                              className={`${INPUT} bg-[#F0EDE6]/60 text-[#3E4939] font-medium cursor-default select-none`}
                            />
                          </div>
                        </div>

                        {isAgreed ? (
                          <div className="group">
                            <label className={LABEL} htmlFor="agreedAmount">
                              Agreed amount (₹) *
                            </label>
                            <div className="relative">
                              <div className={ICON_WRAP}>
                                <IndianRupee size={20} strokeWidth={1.5} />
                              </div>
                              <input
                                id="agreedAmount"
                                name="agreedAmount"
                                type="text"
                                inputMode="decimal"
                                required
                                value={agreedAmount}
                                onChange={(e) => {
                                  setAgreedAmount(e.target.value);
                                  setAgreedError('');
                                }}
                                aria-describedby={agreedError ? 'agreed-amount-hint agreed-amount-error' : 'agreed-amount-hint'}
                                aria-invalid={!!agreedError}
                                className={INPUT}
                                placeholder="e.g. 1999"
                              />
                            </div>
                            <p id="agreed-amount-hint" className="mt-2 font-lato text-sm text-[#5A6655]">
                              Minimum ₹1,999. Enter the fee agreed with the studio, in rupees.
                            </p>
                            {agreedExtraMonths > 0 && (
                              <p className="mt-2 font-lato text-sm font-bold text-[#3E4939]">
                                {freeMonths(agreedExtraMonths)} with this payment
                              </p>
                            )}
                            {agreedError && (
                              <p id="agreed-amount-error" role="alert" className="mt-2 font-lato text-sm text-red-700">
                                {agreedError}
                              </p>
                            )}
                          </div>
                        ) : (
                          <>
                            <div className="group">
                              <label className={LABEL} htmlFor="plan">
                                Select Pricing *
                              </label>
                              <div className="relative">
                                <div className={ICON_WRAP}>
                                  <Calendar size={20} strokeWidth={1.5} />
                                </div>
                                <select
                                  id="plan"
                                  name="plan"
                                  required
                                  disabled={plansLoading || !!plansError}
                                  value={form.plan}
                                  onChange={handleChange}
                                  className={SELECT}
                                >
                                  <option value="" disabled>
                                    {plansLoading ? 'Loading pricing plans…' : 'Select a plan...'}
                                  </option>
                                  {plans.map((p) => (
                                    <option key={p.planId} value={p.planId}>
                                      {planOptionLabel(p, offer !== null, bestValueLabel)}
                                    </option>
                                  ))}
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#7A8B6E]">
                                  <svg width="12" height="8" viewBox="0 0 12 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path
                                      d="M1 1.5L6 6.5L11 1.5"
                                      stroke="currentColor"
                                      strokeWidth="1.5"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </svg>
                                </div>
                              </div>
                              {plansError && (
                                <p role="alert" className="mt-2 font-lato text-sm text-red-700">
                                  {plansError}
                                </p>
                              )}
                            </div>

                            {/* Coupon */}
                            <div className="space-y-2">
                              {!applied &&
                                (couponOpen ? (
                                  <div className="group">
                                    <label className={LABEL} htmlFor="couponCode">
                                      Coupon code
                                    </label>
                                    <div className="flex gap-3">
                                      <div className="relative flex-1">
                                        <div className={ICON_WRAP}>
                                          <Ticket size={20} strokeWidth={1.5} />
                                        </div>
                                        <input
                                          ref={couponInputRef}
                                          id="couponCode"
                                          type="text"
                                          autoComplete="off"
                                          autoCapitalize="characters"
                                          spellCheck={false}
                                          maxLength={40}
                                          value={couponInput}
                                          onChange={(e) => {
                                            setCouponInput(e.target.value);
                                            setCouponError('');
                                          }}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              e.preventDefault();
                                              if (!checkingCoupon) void applyCoupon();
                                            }
                                          }}
                                          aria-invalid={!!couponError}
                                          aria-describedby={couponError ? 'coupon-error' : undefined}
                                          className={`${INPUT} uppercase placeholder:normal-case`}
                                          placeholder="e.g. SAVE10"
                                        />
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => void applyCoupon()}
                                        disabled={checkingCoupon}
                                        className="shrink-0 px-6 rounded-xl border border-[#3E4939] font-lato font-bold text-xs uppercase tracking-widest text-[#3E4939] hover:bg-[#3E4939] hover:text-white transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                                      >
                                        {checkingCoupon ? 'Checking…' : 'Apply'}
                                      </button>
                                    </div>
                                    {couponError && (
                                      <p id="coupon-error" role="alert" className="mt-2 font-lato text-sm text-red-700">
                                        {couponError}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      focusNext.current = 'input';
                                      setCouponOpen(true);
                                    }}
                                    className="font-lato text-sm font-bold text-[#3E4939] underline underline-offset-4 hover:text-[#B8A47E] transition-colors"
                                  >
                                    Have a coupon code?
                                  </button>
                                ))}
                              <div
                                className={
                                  applied
                                    ? 'flex items-start justify-between gap-4 rounded-xl border border-[#E8E4DC] bg-[#FAFAF9] p-4'
                                    : undefined
                                }
                              >
                                <div aria-live="polite" className="font-lato text-sm text-[#5A6655]">
                                  {applied ? (
                                    <>
                                      <p className="flex items-center gap-2 font-bold text-[#3E4939]">
                                        <Ticket className="text-[#B8A47E]" size={16} strokeWidth={1.5} aria-hidden="true" />
                                        Coupon {applied.code} applied · {applied.label}
                                      </p>
                                      <p className="mt-1">You save {formatINR(applied.discountPaise)}</p>
                                      <p className="mt-1 text-[#3E4939]">
                                        Total: <s className="text-[#5A6655]">{formatINR(applied.pricePaise)}</s>{' '}
                                        <span className="text-lg font-bold">{formatINR(applied.finalPaise)}</span>
                                      </p>
                                    </>
                                  ) : (
                                    couponNotice && <p>{couponNotice}</p>
                                  )}
                                </div>
                                {applied && (
                                  <button
                                    ref={removeRef}
                                    type="button"
                                    onClick={removeCoupon}
                                    aria-label={`Remove coupon ${applied.code}`}
                                    className="shrink-0 font-lato text-xs font-bold uppercase tracking-widest text-[#3E4939] underline underline-offset-4 hover:text-[#B8A47E] transition-colors"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            </div>
                          </>
                        )}

                        <div>
                          <label className={LABEL}>Preferred Batch Time (IST) *</label>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {batches.map(({ time }) => (
                              <label key={time} className={RADIO_PILL}>
                                <input
                                  type="radio"
                                  disabled={schedLoading || !!schedError}
                                  name="batchTime"
                                  value={time}
                                  required
                                  checked={form.batchTime === time}
                                  onChange={handleChange}
                                  className="sr-only"
                                />
                                {time}
                              </label>
                            ))}
                          </div>
                          {schedLoading && (
                            <p role="status" className="mt-2 text-sm text-[#7A8B6E]">
                              Loading current batches…
                            </p>
                          )}
                          {schedError && (
                            <p role="alert" className="mt-2 text-sm text-red-700">
                              {schedError}
                            </p>
                          )}
                          <p className="mt-2 text-sm text-[#7A8B6E]">Live online, {formatDaysLive(schedule.days)}.</p>
                        </div>

                        {textField('joiningDate', 'Date of Joining *', Calendar, 'date', undefined)}
                      </div>
                    </div>

                    <div className="border-t border-[#E8E4DC]" />

                    {/* Yoga Experience */}
                    <div>
                      <h4 className={SECTION_H4}>
                        <Activity className="text-[#B8A47E]" size={20} />
                        Yoga Experience
                      </h4>
                      <div className="space-y-6">
                        <div>
                          <label className={LABEL}>Have you practiced yoga before? *</label>
                          {radioGroup('practicedBefore', ['Yes', 'No'], 'flex gap-3 mt-1')}
                        </div>
                        <div>
                          <label className={LABEL}>Do you know how to perform Surya Namaskar? *</label>
                          {radioGroup('suryaNamaskar', ['Yes', 'No', 'Very Little'], 'flex flex-wrap gap-3 mt-1')}
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-[#E8E4DC]" />

                    {/* Health Information */}
                    <div>
                      <h4 className={SECTION_H4}>
                        <Heart className="text-[#B8A47E]" size={20} />
                        Health Information
                      </h4>
                      <div className="space-y-6">
                        <div>
                          <label className={LABEL}>Any Metabolic Syndrome?</label>
                          {checkGroup('metabolicSyndrome', METABOLIC_OPTIONS)}
                        </div>
                        <div>
                          <label className={LABEL}>Any Endocrine Disorder?</label>
                          {checkGroup('endocrineDisorder', ENDOCRINE_OPTIONS)}
                        </div>
                        <div className="group">
                          <label className={LABEL} htmlFor="otherHealth">
                            Any other health condition?
                          </label>
                          <textarea
                            id="otherHealth"
                            name="otherHealth"
                            value={form.otherHealth}
                            onChange={handleChange}
                            rows={2}
                            className={TEXTAREA}
                            placeholder="Please describe here..."
                          />
                        </div>
                      </div>
                    </div>

                    {/* Message */}
                    <div>
                      <h4 className={SECTION_H4}>
                        <MessageSquare className="text-[#B8A47E]" size={20} />
                        Message for Yog Sakshi
                      </h4>
                      <textarea
                        id="message"
                        name="message"
                        value={form.message}
                        onChange={handleChange}
                        rows={3}
                        className={TEXTAREA}
                        placeholder="Feel free to leave a message here..."
                      />
                    </div>

                    {/* Terms */}
                    <div className="pt-2">
                      <label className="flex items-start gap-3 cursor-pointer group">
                        <div className="relative mt-0.5">
                          <input
                            type="checkbox"
                            checked={agreedTerms}
                            onChange={(e) => setAgreedTerms(e.target.checked)}
                            className="w-5 h-5 rounded border-2 border-[#E8E4DC] text-[#3E4939] focus:ring-[#3E4939] focus:ring-offset-0 cursor-pointer transition-colors"
                          />
                        </div>
                        <span className="text-[14px] text-[#5A6655] leading-relaxed font-lato">
                          {'I agree to the'}{' '}
                          <Link to="/terms" target="_blank" className={TERMS_LINK}>
                            Terms &amp; Conditions
                          </Link>{' '}
                          {'and'}{' '}
                          <Link to="/terms" target="_blank" className={TERMS_LINK}>
                            Privacy Policy
                          </Link>
                        </span>
                      </label>
                    </div>
                  </fieldset>

                  <div className="pt-4">
                    {bookingUnavailable && !retryBooking && (
                      <div
                        ref={unavailableRef}
                        role="status"
                        className="mb-5 rounded-xl border border-[#E8E4DC] bg-[#F5F3EE] p-4 font-lato text-sm leading-relaxed text-[#3E4939]"
                      >
                        Online booking is temporarily unavailable. Please message us on WhatsApp at{' '}
                        <a
                          href={whatsappHref('Hi, I would like to book a yoga class.', config.whatsapp)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold underline underline-offset-2 hover:opacity-80"
                        >
                          {whatsappDisplay()}
                        </a>{' '}
                        to book.
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={submitDisabled}
                      className="w-full bg-[#3E4939] text-white font-lato font-bold text-[14px] uppercase tracking-[0.15em] py-5 rounded-[20px_0_20px_0] hover:bg-[#2c3329] hover:shadow-[0_10px_30px_rgba(62,73,57,0.25)] hover:-translate-y-1 transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3 relative overflow-hidden group/btn"
                    >
                      <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700 ease-out" />
                      {isLoading ? (
                        <>
                          <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          {retryBooking ? 'Retry Booking Confirmation' : isAgreed ? 'Pay agreed amount' : 'Confirm Booking'}
                          <ArrowRight size={18} />
                        </>
                      )}
                    </button>
                    {success.privacyNote && (
                      <p className="text-center text-[#7A8B6E] text-[11px] mt-4 font-lato" style={hold}>
                        {success.privacyNote}
                      </p>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {mockPayment && (
        <MockPaymentDialog
          amountPaise={mockPayment.order.amount}
          planLabel={mockPayment.planLabel}
          orderId={mockPayment.order.id}
          onConfirm={mockPayment.onConfirm}
          onCancel={() => {
            setMockPayment(null);
            setIsLoading(false);
          }}
        />
      )}
    </div>
  );
}
