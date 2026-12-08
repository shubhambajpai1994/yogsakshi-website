/**
 * Yog Sakshi Studio — shared API contract (client <-> server).
 *
 * OWNERSHIP: Team Lead. Developers MAY APPEND new types at the END of this
 * file (in the "Appended by devs" section) but must NEVER change or remove
 * existing ones — ask the Team Lead instead.
 *
 * Conventions
 *  - Money is ALWAYS integer paise (₹1 = 100 paise). Field names end in `Paise`.
 *  - Dates over the wire are ISO-8601 strings (`createdAt`, `updatedAt`, ...).
 *    Calendar dates without time (e.g. joining date) are `YYYY-MM-DD`.
 *  - Mongo ids are exposed as `_id: string`.
 *  - Errors are always `ApiErrorBody` with a non-2xx status.
 *  - This file may contain small runtime constants (`as const` arrays) that
 *    both sides use for validation; no other runtime code.
 */

/* ------------------------------------------------------------------------ */
/* Generic                                                                   */
/* ------------------------------------------------------------------------ */

export type Id = string;
/** ISO-8601 date-time string */
export type ISODateString = string;

export interface ApiErrorBody {
  error: string;
  /** Machine-readable code, e.g. 'PRICE_CHANGED', 'VALIDATION', 'COUPON_INVALID' */
  code?: ApiErrorCode;
  /** Validation issues ({ path, message }[]) or extra data */
  details?: unknown;
}

export type ApiErrorCode =
  | 'VALIDATION'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'DB_UNAVAILABLE'
  | 'PRICE_CHANGED'
  | 'COUPON_INVALID'
  | 'AMOUNT_TOO_LOW'
  | 'SIGNATURE_INVALID'
  | 'ORDER_NOT_FOUND'
  | 'PAYMENT_PROVIDER_ERROR'
  | 'CONFLICT'
  | 'NOT_IMPLEMENTED'
  | 'INTERNAL';

export interface ValidationIssue {
  path: string;
  message: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface OkResponse {
  ok: true;
}

export interface HealthResponse {
  ok: boolean;
  /** 'connected' | 'connecting' | 'disconnected' | 'unavailable' */
  db: 'connected' | 'connecting' | 'disconnected' | 'unavailable';
  /** 'memory' when using the embedded mongodb-memory-server */
  dbMode: 'memory' | 'uri' | 'none';
  dbError?: string;
  paymentMode: PaymentMode;
  uptimeSec: number;
  version: string;
}

/* ------------------------------------------------------------------------ */
/* Pricing / plans                                                           */
/* ------------------------------------------------------------------------ */

export const PLAN_IDS = ['1-month', '3-month', '6-month'] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export interface Plan {
  planId: PlanId;
  /** "1 Month Plan" */
  title: string;
  months: number;
  /** Price charged for the plan (before any coupon) */
  amountPaise: number;
  /** "BEST VALUE" card */
  highlight: boolean;
  /** Formatted price, e.g. "₹3,999" (derived server-side from amountPaise) */
  now: string;
}

export interface PricingBonuses {
  /** ["Complimentary Diet Plan","Flexible Time Slot Option","Ongoing guidance and doubt support"] */
  items: string[];
  /** Plans that get the bonuses: ["3-month","6-month"] */
  planIds: PlanId[];
  /** "Diet plan + flexible slots" */
  cardLine: string;
  /** "Diet plan on 3 and 6 month plans" */
  heroFact: string;
}

export interface PricingConfig {
  bestValueLabel: string;
  plans: Plan[];
  bonuses: PricingBonuses;
}

/** Admin edit of base plans (PUT /api/pricing). `now` is derived server-side. */
export interface PricingConfigInput {
  bestValueLabel: string;
  plans: Array<Pick<Plan, 'planId' | 'title' | 'months' | 'amountPaise' | 'highlight'>>;
  bonuses: PricingBonuses;
}

/** Legacy GET /api/pricing item */
export interface PricingListItem {
  title: string;
  now: string;
  highlight: boolean;
}

export interface PricingOfferPlan {
  planId: PlanId;
  /** Bonus months added by the offer ("+N months free"); 0 = none */
  extraMonths: number;
  /** Struck-through "was" price shown on the card; null = don't show */
  oldPricePaise: number | null;
}

/** OfferStrip image banner (shown on Home / Classes / Checkout while an offer is live) */
export interface OfferStrip {
  desktopImage: string;
  desktopImagePublicId: string;
  mobileImage: string;
  mobileImagePublicId: string;
  alt: string;
  /** "/path" (internal) or https URL; '' = not clickable */
  linkUrl: string;
}

/**
 * Admin-managed pricing offer (GET/PUT /api/pricing-offers). Shape mirrors the
 * live client normaliser. The price charged is always `PricingConfig.plans[].amountPaise`
 * (edit base prices via PUT /api/pricing); the offer adds bonus months, a
 * struck-through old price, the strip banner and offer-time copy overrides.
 */
export interface PricingOffer {
  active: boolean;
  /** internal name, e.g. "Navratri 2026" */
  name: string;
  /** short badge text, e.g. "Festive offer" */
  label: string;
  /** headline text, e.g. "+1 month free on 3 & 6 month plans" */
  headline: string;
  /** always 3 entries, in 1/3/6 order */
  plans: PricingOfferPlan[];
  /** Bonus months for /pay-agreed-amount bookings while the offer is active */
  agreedExtraMonths: number;
  strip: OfferStrip;
  /** Optional schedule window; offer is only "live" when active and inside it */
  startsAt?: ISODateString | null;
  endsAt?: ISODateString | null;
  updatedAt?: ISODateString;
}

/* ------------------------------------------------------------------------ */
/* Site content / page content (CMS)                                         */
/* ------------------------------------------------------------------------ */

export const PAGE_KEYS = [
  'home',
  'about',
  'classes',
  'checkout',
  'contact',
  'faq',
  'blog',
  'terms',
] as const;
export type PageKey = (typeof PAGE_KEYS)[number];
/** Page keys + the global 'site' bucket (header/footer/shared sections) */
export type ContentPageKey = PageKey | 'site';
export const CONTENT_PAGE_KEYS = [...PAGE_KEYS, 'site'] as const;

export interface GalleryItem {
  /** URL or site path ("/images/..", "/uploads/..", "https://res.cloudinary.com/..") */
  src: string;
  alt?: string;
  caption?: string;
  type?: 'image' | 'video';
  /** Poster image for videos */
  poster?: string;
  /** Cloudinary public id (to delete on replace) */
  publicId?: string;
}

/**
 * Text overrides for one CMS section (see shared/cms.ts + research/cms-schema.json).
 * - 'fields' sections: { [fieldId]: string } — may hold only the overridden fields.
 * - structured sections ('cards' | 'story' | 'facts' | 'list' | 'sections'):
 *   the WHOLE value replaces the default.
 */
export type SectionText =
  | CmsFieldsValue
  | CmsCardsValue
  | CmsStoryValue
  | CmsFactsValue
  | CmsListValue
  | CmsTermsSectionsValue;

export type CmsFieldsValue = Record<string, string>;
export interface CmsCardsValue {
  items: Array<{ title: string; text: string }>;
}
export interface CmsStoryValue {
  greeting?: string;
  paragraphs: string[];
  quote?: string;
}
export interface CmsFactsValue {
  items: Array<{ value: string; label: string }>;
}
export interface CmsListValue {
  heading?: string;
  intro?: string;
  items: string[];
}
export interface CmsTermsSectionsValue {
  items: Array<{ icon: string; heading: string; paragraph: string; points: string[] }>;
}

export interface PageContent {
  /** key -> image URL override, e.g. { "founder": "/uploads/pages/x.webp" } */
  images: Record<string, string>;
  /** key -> list, e.g. { "videos": [...] } */
  galleries: Record<string, GalleryItem[]>;
  /** sectionId -> override (keys/limits defined by research/cms-schema.json) */
  text: Record<string, SectionText>;
  /**
   * sectionId -> fieldId -> text used ONLY while a pricing offer is live,
   * for fields flagged `{ offer: true }` in the CMS schema.
   */
  offerText?: Record<string, Record<string, string>>;
  updatedAt?: ISODateString;
}

export interface SocialLinks {
  instagram: string;
  facebook: string;
  youtube: string;
  linkedin: string;
}

export interface ContactInfo {
  /** "+91 78937 51525" */
  phone: string;
  /** "yogsakshi26@gmail.com" */
  email: string;
  socials: SocialLinks;
  /** Optional extras */
  whatsapp?: string;
  instagramHandle?: string;
}

export interface SiteSection extends PageContent {
  contact: ContactInfo;
}

export interface HeroImage {
  image: string;
  alt: string;
  /** true when uploaded/changed by admin (false = built-in default) */
  custom: boolean;
  publicId?: string;
}

export interface Heroes {
  homeHero: HeroImage;
  checkoutHero: HeroImage;
  /** 5 rotating /classes hero backgrounds */
  classesSlides: HeroImage[];
}

/** Public view of a LIVE offer (omitted from SiteContent when none is live) */
export type SiteContentOffers = Omit<PricingOffer, 'startsAt' | 'endsAt' | 'updatedAt'>;

/** GET /api/site-content */
export interface SiteContent {
  pricing: PricingConfig;
  pages: Record<PageKey, PageContent>;
  site: SiteSection;
  heroes: Heroes;
  /** Present only when an offer is currently live */
  offers?: SiteContentOffers;
}

/** PUT /api/page-content/:page body (full replace of that page bucket) */
export type PageContentInput = Pick<PageContent, 'images' | 'galleries' | 'text' | 'offerText'> & {
  /** only accepted when page === 'site' */
  contact?: ContactInfo;
};

/* ------------------------------------------------------------------------ */
/* Class schedule                                                            */
/* ------------------------------------------------------------------------ */

export interface ClassBatch {
  /** Batch key used in checkout radio + ?batch= query: "6:00 AM" */
  time: string;
  /** "Certified Yoga Instructor" | "Sakshi (Holistic Wellness Coach)" */
  info: string;
  /** "6:00 - 7:00 AM" */
  slot: string;
}

export interface ClassSchedule {
  /** ["Monday","Tuesday","Wednesday","Thursday","Friday"] */
  days: string[];
  batches: ClassBatch[];
  updatedAt?: ISODateString;
}

export const DEFAULT_BATCH_TIMES = ['6:00 AM', '7:00 AM', '8:30 AM', '6:30 PM'] as const;

/* ------------------------------------------------------------------------ */
/* Testimonials / FAQs / Blog / Instagram / Popup                            */
/* ------------------------------------------------------------------------ */

export interface Testimonial {
  _id: Id;
  author: string;
  city: string;
  text: string;
  /** optional avatar URL ('' when none) */
  image: string;
  imagePublicId?: string;
  /** soft-delete marker; public list only returns removedAt === null */
  removedAt: ISODateString | null;
  order?: number;
  createdAt?: ISODateString;
  updatedAt?: ISODateString;
}
export type TestimonialInput = Pick<Testimonial, 'author' | 'city' | 'text'> &
  Partial<Pick<Testimonial, 'image' | 'imagePublicId' | 'order'>>;

export interface Faq {
  _id: Id;
  question: string;
  answer: string;
  order: number;
  createdAt?: ISODateString;
  updatedAt?: ISODateString;
}
export type FaqInput = Pick<Faq, 'question' | 'answer'> & Partial<Pick<Faq, 'order'>>;

export interface BlogPost {
  _id: Id;
  title: string;
  author: string;
  category: string;
  excerpt: string;
  /** Paragraphs separated by blank lines */
  content: string;
  image: string;
  imagePublicId: string;
  createdAt: ISODateString;
  updatedAt?: ISODateString;
}
export type BlogPostInput = Pick<BlogPost, 'title' | 'excerpt' | 'content'> &
  Partial<Pick<BlogPost, 'author' | 'category' | 'image' | 'imagePublicId' | 'createdAt'>>;

export interface InstagramPost {
  _id: Id;
  url: string;
  image: string;
  alt: string;
  order: number;
  createdAt?: ISODateString;
  updatedAt?: ISODateString;
}
export type InstagramPostInput = Pick<InstagramPost, 'url' | 'image'> &
  Partial<Pick<InstagramPost, 'alt' | 'order'>>;

/** 'offer' = only while a pricing offer is live */
export type PopupShowWith = 'always' | 'offer';

export interface PopupBanner {
  enabled: boolean;
  showWith: PopupShowWith;
  desktopImage: string;
  mobileImage: string;
  altText: string;
  linkUrl: string;
  buttonText: string;
  updatedAt?: ISODateString;
}

/* ------------------------------------------------------------------------ */
/* Enquiries                                                                 */
/* ------------------------------------------------------------------------ */

export const ENQUIRY_STATUSES = ['new', 'read', 'replied', 'archived'] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

/** POST /api/enquiries — at least one of phone/email required; message ≤ 1000 chars */
export interface EnquiryRequest {
  name: string;
  phone?: string;
  email?: string;
  message: string;
  /** honeypot — must be empty; if filled the server returns 200 and drops it */
  website?: string;
}

export interface EnquiryResponse {
  success: true;
  message: string;
}

export interface Enquiry {
  _id: Id;
  name: string;
  phone: string;
  email: string;
  message: string;
  status: EnquiryStatus;
  createdAt: ISODateString;
  updatedAt?: ISODateString;
}

export interface EnquiryUpdateRequest {
  status: EnquiryStatus;
}

/* ------------------------------------------------------------------------ */
/* Coupons                                                                   */
/* ------------------------------------------------------------------------ */

export type CouponType = 'percent' | 'flat';

export interface Coupon {
  _id: Id;
  /** stored UPPERCASE, unique */
  code: string;
  type: CouponType;
  /** percent: 1..100 ; flat: discount in PAISE */
  value: number;
  /** empty array = applies to all plans */
  appliesTo: PlanId[];
  active: boolean;
  startsAt: ISODateString | null;
  expiresAt: ISODateString | null;
  /** null = unlimited */
  maxUses: number | null;
  usedCount: number;
  createdAt?: ISODateString;
  updatedAt?: ISODateString;
}
export type CouponInput = Omit<Coupon, '_id' | 'usedCount' | 'createdAt' | 'updatedAt'>;

export interface CheckCouponRequest {
  code: string;
  plan: PlanId;
}

export interface CheckCouponResponse {
  valid: boolean;
  /** Reason when invalid ("Coupon expired") or a success note */
  message?: string;
  discountPaise: number;
  /** Plan price after the coupon discount */
  finalPaise: number;
  /** Normalised (uppercase) code */
  code: string;
}

/* ------------------------------------------------------------------------ */
/* Payment / bookings                                                        */
/* ------------------------------------------------------------------------ */

/** mock = placeholder keys, no Razorpay; test = rzp_test_ keys; live = rzp_live_ keys */
export type PaymentMode = 'mock' | 'test' | 'live';

/** GET /api/payment/config */
export interface PaymentConfigResponse {
  mode: PaymentMode;
  /** Razorpay key id (empty string in mock mode) */
  keyId: string;
  /** ₹1,999 in paise */
  agreedMinPaise: number;
}

export interface CreateOrderRequest {
  plan: PlanId;
  /** What the UI displayed; server rejects with 409 PRICE_CHANGED if different */
  expectedAmountPaise: number;
  couponCode?: string;
  /** Offer bonus months the UI displayed (0/undefined when none) */
  expectedExtraMonths?: number;
}

export interface CreateAgreedOrderRequest {
  /** ≥ 199900 */
  amountPaise: number;
}

/**
 * Response of POST /api/payment/create-order and /create-agreed-order.
 *
 * MOCK MODE (placeholder Razorpay keys): `mock: true`, `id` = "order_mock_<hex>",
 * and the server includes a pre-signed fake payment (`mockPaymentId`,
 * `mockSignature` = HMAC-SHA256(`${id}|${mockPaymentId}`, RAZORPAY_KEY_SECRET)).
 * The client must NOT load Razorpay; it shows a clearly labelled
 * "Test payment (dev mode)" confirm dialog, then posts these values to
 * /api/bookings (or /agreed) as razorpay_order_id/payment_id/signature.
 */
export interface CreateOrderResponse {
  /** Razorpay order id ("order_..." or "order_mock_..." in mock mode) */
  id: string;
  /** paise */
  amount: number;
  currency: 'INR';
  /** Razorpay key id (the placeholder id in mock mode) */
  keyId: string;
  /** Server receipt / booking reference, e.g. "YS-20261126-AB12CD" */
  receipt: string;
  mock: boolean;
  /** Only when mock === true: "pay_mock_<hex>" */
  mockPaymentId?: string;
  /** Only when mock === true */
  mockSignature?: string;
  /** Echo of what the server will book */
  plan?: PlanId;
  planTitle?: string;
  extraMonths?: number;
  basePaise?: number;
  discountPaise?: number;
  couponCode?: string | null;
}

/** 409 PRICE_CHANGED error details */
export interface PriceChangedDetails {
  amountPaise: number;
  extraMonths: number;
}

export const GENDERS = ['Female', 'Male'] as const;
export type Gender = (typeof GENDERS)[number];
export const YES_NO = ['Yes', 'No'] as const;
export type YesNo = (typeof YES_NO)[number];
export const SURYA_NAMASKAR_ANSWERS = ['Yes', 'No', 'Very Little'] as const;
export type SuryaNamaskarAnswer = (typeof SURYA_NAMASKAR_ANSWERS)[number];
export const METABOLIC_OPTIONS = ['Diabetes', 'High/low BP', 'Heart diseases', 'Arthritis', 'No'] as const;
export type MetabolicOption = (typeof METABOLIC_OPTIONS)[number];
export const ENDOCRINE_OPTIONS = ['PCOD / PCOS', 'Endometriosis', 'Fibroids', 'Thyroid', 'No'] as const;
export type EndocrineOption = (typeof ENDOCRINE_OPTIONS)[number];
export const YOGA_TYPE = 'Online Group Yoga';

/** Checkout form fields (both /checkout and /pay-agreed-amount) */
export interface BookingIntake {
  name: string;
  age: number;
  /** optional */
  weightKg?: number | null;
  gender: Gender;
  /** "+91 ..." */
  whatsapp: string;
  /** "@handle" */
  instagram: string;
  email: string;
  /** "Mumbai, Maharashtra" */
  cityState: string;
  /** always "Online Group Yoga" */
  yogaType: string;
  /** a ClassBatch.time, e.g. "6:00 AM" */
  batch: string;
  /** YYYY-MM-DD, today or later */
  joiningDate: string;
  practicedBefore: YesNo;
  suryaNamaskar: SuryaNamaskarAnswer;
  /** ["No"] or any subset of the others */
  metabolic: MetabolicOption[];
  endocrine: EndocrineOption[];
  otherHealth?: string;
  message?: string;
  /** must be true */
  agreeTerms: boolean;
}

export interface RazorpayPaymentFields {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

/** POST /api/bookings */
export interface VerifyBookingRequest extends BookingIntake, RazorpayPaymentFields {
  plan: PlanId;
  couponCode?: string;
}

/** POST /api/bookings/agreed */
export interface VerifyAgreedBookingRequest extends BookingIntake, RazorpayPaymentFields {}

export interface VerifyBookingResponse {
  success: true;
  /** "YS-20261126-ABC123" */
  receipt: string;
  bookingId: Id;
  amountPaise: number;
  paymentId: string;
  /** true when this payment was already booked (idempotent replay) */
  duplicate?: boolean;
}

export type BookingKind = 'plan' | 'agreed';
export type BookingStatus = 'confirmed' | 'cancelled';
export type EmailStatus = 'sent' | 'failed' | 'skipped' | 'console';

export interface Booking extends BookingIntake {
  _id: Id;
  kind: BookingKind;
  /** null for agreed-amount bookings */
  plan: PlanId | null;
  planTitle: string;
  months: number | null;
  extraMonths: number;
  couponCode: string | null;
  /** price before coupon */
  basePaise: number;
  discountPaise: number;
  /** amount actually paid */
  amountPaise: number;
  currency: 'INR';
  receipt: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  status: BookingStatus;
  emailStatus: EmailStatus;
  mock: boolean;
  createdAt: ISODateString;
  updatedAt?: ISODateString;
}

/** GET /api/bookings and /api/bookings/export.csv query */
export interface BookingFilters {
  /** YYYY-MM-DD inclusive (createdAt, IST) */
  from?: string;
  to?: string;
  plan?: PlanId | 'agreed';
  batch?: string;
  /** free text: name / email / whatsapp / receipt / payment id */
  q?: string;
  includeMock?: boolean;
  page?: number;
  /** default 50, max 200 */
  limit?: number;
}

export interface BookingStats {
  count: number;
  totalPaise: number;
}

export type BookingListResponse = Paginated<Booking> & { stats: BookingStats };

/* ------------------------------------------------------------------------ */
/* Admin auth                                                                */
/* ------------------------------------------------------------------------ */

export interface AdminUser {
  _id: Id;
  email: string;
  name: string;
  role: 'admin';
  lastLoginAt?: ISODateString | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  /** ISO time the JWT expires */
  expiresAt: ISODateString;
  admin: AdminUser;
}

export interface MeResponse {
  admin: AdminUser;
}

/* ------------------------------------------------------------------------ */
/* Content history (audit log of admin changes)                              */
/* ------------------------------------------------------------------------ */

export const CONTENT_ENTITIES = [
  'testimonial',
  'faq',
  'blog',
  'coupon',
  'instagram',
  'class-schedule',
  'pricing',
  'pricing-offer',
  'page-content',
  'heroes',
  'popup-banner',
  'enquiry',
] as const;
export type ContentEntity = (typeof CONTENT_ENTITIES)[number];
export type ContentAction = 'create' | 'update' | 'delete' | 'restore';

export interface ContentHistoryEntry {
  _id: Id;
  entity: ContentEntity;
  /** document id, or page key for page-content, or null for singletons */
  entityId: string | null;
  action: ContentAction;
  /** Human readable, e.g. "Updated FAQ “Do I need experience?”" */
  summary: string;
  before?: unknown;
  after?: unknown;
  adminEmail: string;
  createdAt: ISODateString;
}

export interface ContentHistoryQuery {
  entity?: ContentEntity;
  entityId?: string;
  page?: number;
  limit?: number;
}

/* ------------------------------------------------------------------------ */
/* Uploads                                                                   */
/* ------------------------------------------------------------------------ */

export const UPLOAD_FOLDERS = ['blog', 'testimonials', 'instagram', 'heroes', 'popup', 'pages', 'gallery'] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export interface UploadResponse {
  /** Absolute Cloudinary URL or "/uploads/<folder>/<file>" */
  url: string;
  /** Cloudinary public id, or "local:<folder>/<file>" */
  publicId: string;
  width?: number;
  height?: number;
  bytes: number;
  format?: string;
}

export interface DeleteUploadRequest {
  publicId: string;
}

/* ------------------------------------------------------------------------ */
/* Admin dashboard                                                           */
/* ------------------------------------------------------------------------ */

/** GET /api/admin/summary */
export interface AdminSummary {
  bookings: { total: number; last30Days: number; revenuePaise30Days: number };
  enquiries: { new: number; total: number };
  testimonials: number;
  faqs: number;
  blogPosts: number;
  offerActive: boolean;
  paymentMode: PaymentMode;
  /** PaymentOrders marked paid by the webhook but never booked (browser closed) */
  paidWithoutBooking: number;
}

/* ------------------------------------------------------------------------ */
/* Misc request/query shapes                                                 */
/* ------------------------------------------------------------------------ */

/** PUT /api/<resource>/reorder — ids in display order (order = index) */
export interface ReorderRequest {
  ids: Id[];
}

/** GET /api/enquiries (admin) query */
export interface EnquiryListQuery {
  status?: EnquiryStatus;
  /** free text: name / email / phone / message */
  q?: string;
  page?: number;
  /** default 50, max 200 */
  limit?: number;
}

/** PUT /api/site-content/heroes body (full replace; `custom` recomputed server-side) */
export type HeroesInput = Heroes;

/** POST /api/payment/webhook response (always 200 once the signature is valid) */
export interface WebhookResponse {
  ok: true;
  /** what the server did with the event */
  handled: 'paid' | 'ignored' | 'duplicate' | 'unknown-order';
}

/* ======================================================================== */
/* Appended by devs (append-only, newest last; note author role + date)     */
/* ======================================================================== */

/* ---- Frontend Dev 4 (checkout), 2026-11-28 ---------------------------- */

/**
 * Live checkout receipt summary (success screen line, docs/_spec/08-checkout.md §C.7).
 * The server MAY return it as `summary` on POST /api/bookings(/agreed); the client
 * also accepts the live shape in `receipt` and otherwise builds it from what it showed.
 * `paidMonths: null` = agreed-amount booking.
 */
export interface BookingReceiptSummary {
  /** "3 Month Plan" (null for agreed-amount) */
  plan: string | null;
  amountPaise: number;
  paidMonths: number | null;
  extraMonths?: number;
  totalMonths?: number;
  couponCode?: string | null;
  couponDiscountPaise?: number;
  listPricePaise?: number;
  /** YYYY-MM-DD */
  startDate?: string;
  endDate?: string;
  classesPerMonth?: number;
}

/** VerifyBookingResponse plus the optional receipt summary. */
export type VerifyBookingResponseWithSummary = VerifyBookingResponse & { summary?: BookingReceiptSummary };

/**
 * Live check-coupon success fields beyond CheckCouponResponse (spec §C.5): `label` ("10% off")
 * and `pricePaise` (plan price before the coupon; pricePaise === finalPaise + discountPaise).
 */
export type CheckCouponResponseWithLabel = CheckCouponResponse & { label?: string; pricePaise?: number };

/* ---- Backend dev (Apps Script), 2026-12-08 ------------------------------ */

/** GET /admin/summary as returned by the Apps Script backend (superset of AdminSummary). */
export interface AdminSummaryExtended extends Omit<AdminSummary, 'bookings' | 'paymentMode'> {
  /** non-mock, non-cancelled bookings; day windows use IST midnight (today, today−6, today−29) */
  bookings: AdminSummary['bookings'] & {
    today: number;
    revenuePaiseToday: number;
    last7Days: number;
    revenuePaise7Days: number;
  };
  /** live offer (active && inside its window) */
  offer: { active: boolean; name: string; label: string };
  /** coupons that are active, inside their dates and not used up */
  activeCoupons: number;
  /** 'disabled' = no Razorpay keys (online booking off) */
  paymentMode: PaymentMode | 'disabled';
  emailQuotaRemaining: number | null;
  version: string;
}

/** GET /bookings (+ export.csv) query accepted by the Apps Script backend. */
export type BookingFiltersExtended = BookingFilters & {
  /** exact coupon code (case-insensitive) */
  coupon?: string;
};

/* ---- Platform dev (GitHub Pages / Apps Script client), 2026-12-08 ------- */

/** Payment mode incl. 'disabled' (Apps Script backend without Razorpay keys: online booking off). */
export type PaymentModeWithDisabled = PaymentMode | 'disabled';

/** GET /payment/config as returned by the Apps Script backend. */
export interface PaymentConfigResponseExtended extends Omit<PaymentConfigResponse, 'mode'> {
  mode: PaymentModeWithDisabled;
  /** false = payments disabled (no Razorpay keys); checkout shows the WhatsApp notice */
  enabled?: boolean;
}

/**
 * Booking intake sent ALONG WITH create-order / create-agreed-order (optional `intake`), so the backend's
 * 10-minute reconcile job can complete the booking if the browser closes right after payment.
 * Same object later posted to /bookings(/agreed) minus the razorpay_* fields (incl. `plan`/`couponCode`
 * for plan bookings).
 */
export type OrderIntake = BookingIntake & { plan?: PlanId; couponCode?: string };
export type CreateOrderRequestWithIntake = CreateOrderRequest & { intake?: OrderIntake };
export type CreateAgreedOrderRequestWithIntake = CreateAgreedOrderRequest & { intake?: OrderIntake };
