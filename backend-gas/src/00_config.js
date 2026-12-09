/* ==========================================================================
 * 00_config.js: constants, enums and the Sheet tab schema.
 * Internal names end with "_" so they are hidden from the Apps Script
 * "Run" menu. Only doGet/doPost/setup/checkSetup/reconcilePayments/onEdit/
 * refreshCache are public.
 * ========================================================================== */

const VERSION_ = '__BUILD_VERSION__';

const PLAN_IDS_ = ['1-month', '3-month', '6-month'];
const PAGE_KEYS_ = ['home', 'about', 'classes', 'checkout', 'contact', 'faq', 'blog', 'terms'];
const CONTENT_PAGE_KEYS_ = PAGE_KEYS_.concat(['site']);
const GENDERS_ = ['Female', 'Male'];
const YES_NO_ = ['Yes', 'No'];
const SURYA_ANSWERS_ = ['Yes', 'No', 'Very Little'];
const METABOLIC_OPTIONS_ = ['Diabetes', 'High/low BP', 'Heart diseases', 'Arthritis', 'No'];
const ENDOCRINE_OPTIONS_ = ['PCOD / PCOS', 'Endometriosis', 'Fibroids', 'Thyroid', 'No'];
const YOGA_TYPE_ = 'Online Group Yoga';
const ENQUIRY_STATUSES_ = ['new', 'read', 'replied', 'archived'];
const CONTENT_ENTITIES_ = [
  'testimonial', 'faq', 'blog', 'coupon', 'instagram', 'class-schedule', 'pricing',
  'pricing-offer', 'page-content', 'heroes', 'popup-banner', 'enquiry',
];
const UPLOAD_FOLDERS_ = ['blog', 'testimonials', 'instagram', 'heroes', 'popup', 'pages', 'gallery'];
const WEEKDAYS_ = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const AGREED_MIN_PAISE_ = 199900;
const AGREED_MAX_PAISE_ = 100000000; // ₹10,00,000
const MIN_ORDER_PAISE_ = 100; // ₹1
const CLASSES_PER_MONTH_ = 20;

const LOCK_WAIT_MS_ = 25000;
const CONTENT_TTL_S_ = 600; // public content cache: 10 min (hand edits show up within 10 min)
const TOKEN_TTL_S_ = 21600; // 6 h (CacheService maximum)
const LOGIN_MAX_FAILS_ = 10;
const LOGIN_WINDOW_S_ = 900; // 15 min
/* Single sign-on from the studio team portal (POST /auth/portal). */
const DEFAULT_PORTAL_API_URL_ =
  'https://script.google.com/macros/s/AKfycbytLaUKic1JRqs4Sw4R8Vd6ciq8iYwNNy5yxVjlPpHD4snP9gWZKug4K7XzjSt756p4/exec'; // portal config.js
const PORTAL_SSO_CACHE_S_ = 300; // a checked portal token is trusted for 5 min (no second call to the portal)
const PORTAL_RECHECK_S_ = 300; // a portal-signed-in website session asks the portal again every 5 min (role removed / signed out → access ends)
const PORTAL_MAX_FAILS_ = 10; // per portal token per 15 min
const PORTAL_MAX_FAILS_GLOBAL_ = 60; // all portal tokens together per 15 min
const PORTAL_TIMEOUT_NOTE_ = 'Could not reach the studio portal. Please try again in a minute.';
const ENQUIRY_MAX_PER_CONTACT_ = 5; // per 10 min per phone/email
const ENQUIRY_MAX_GLOBAL_ = 120; // per 10 min, whole site
const ENQUIRY_WINDOW_S_ = 600;
const COUPON_HOLD_MS_ = 30 * 60 * 1000; // a limited coupon is held for an unpaid order for 30 min
const RECONCILE_LOOKBACK_MS_ = 48 * 3600 * 1000;
const RECONCILE_MIN_AGE_MS_ = 2 * 60 * 1000;
const RECONCILE_MAX_ORDERS_ = 40;
const LOG_MAX_ROWS_ = 1000;
const HISTORY_MAX_ROWS_ = 2000;
const CELL_MAX_CHARS_ = 50000; // Google Sheets hard limit per cell
const JSON_CELL_MAX_ = 45000; // our own limit for JSON cells (headroom below the hard limit)
const MAX_BODY_CHARS_ = 10 * 1024 * 1024;
const UPLOAD_MAX_BYTES_ = 7 * 1024 * 1024; // base64 of 7 MB still fits the 10 MB request limit
const UPLOAD_FOLDER_NAME_ = 'Yog Sakshi Website Uploads';
const UPLOAD_MIME_TYPES_ = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif',
};
const DEFAULT_ADMIN_NAME_ = 'Sakshi';
const RAZORPAY_API_ = 'https://api.razorpay.com/v1';
const SHEET_TZ_FALLBACK_ = 'Asia/Kolkata';

/**
 * Column types (how a value is written to / read from a cell):
 *  s string · i integer · n number · b boolean · j JSON · t ISO date-time (UTC)
 *  d calendar day YYYY-MM-DD · h time label "6:00 AM" · l list ("a, b, c")
 * Columns are always found by their header name, never by position. The owner may
 * re-order columns or add her own; those are preserved on every update.
 */
const TABS_ = {
  Bookings: {
    key: 'id',
    cols: [
      ['id', 's'], ['createdAt', 't'], ['receipt', 's'], ['status', 's'], ['name', 's'], ['email', 's'],
      ['whatsapp', 's'], ['instagram', 's'], ['plan', 's'], ['planTitle', 's'], ['kind', 's'], ['months', 'i'],
      ['extraMonths', 'i'], ['batch', 'h'], ['joiningDate', 'd'], ['amountPaise', 'i'], ['basePaise', 'i'],
      ['discountPaise', 'i'], ['couponCode', 's'], ['currency', 's'], ['age', 'i'], ['weightKg', 'n'],
      ['gender', 's'], ['cityState', 's'], ['yogaType', 's'], ['practicedBefore', 's'], ['suryaNamaskar', 's'],
      ['metabolic', 'l'], ['endocrine', 'l'], ['otherHealth', 's'], ['message', 's'], ['agreeTerms', 'b'],
      ['razorpayOrderId', 's'], ['razorpayPaymentId', 's'], ['emailStatus', 's'], ['mock', 'b'], ['source', 's'],
      ['updatedAt', 't'],
    ],
  },
  Orders: {
    key: 'id',
    cols: [
      ['id', 's'], ['createdAt', 't'], ['status', 's'], ['receipt', 's'], ['kind', 's'], ['plan', 's'],
      ['planTitle', 's'], ['months', 'i'], ['extraMonths', 'i'], ['couponCode', 's'], ['basePaise', 'i'],
      ['discountPaise', 'i'], ['amountPaise', 'i'], ['currency', 's'], ['mock', 'b'], ['razorpayPaymentId', 's'],
      ['paidAt', 't'], ['bookingId', 's'], ['couponCounted', 'b'], ['lastCheckedAt', 't'], ['intake', 'j'],
      ['updatedAt', 't'],
    ],
  },
  Enquiries: {
    key: 'id',
    cols: [
      ['id', 's'], ['createdAt', 't'], ['status', 's'], ['name', 's'], ['phone', 's'], ['email', 's'],
      ['message', 's'], ['updatedAt', 't'],
    ],
  },
  Testimonials: {
    key: 'id',
    cols: [
      ['id', 's'], ['order', 'i'], ['author', 's'], ['city', 's'], ['text', 's'], ['image', 's'],
      ['imagePublicId', 's'], ['removedAt', 't'], ['sourceKey', 's'], ['createdAt', 't'], ['updatedAt', 't'],
    ],
  },
  Faqs: {
    key: 'id',
    cols: [['id', 's'], ['order', 'i'], ['question', 's'], ['answer', 's'], ['createdAt', 't'], ['updatedAt', 't']],
  },
  Blog: {
    key: 'id',
    cols: [
      ['id', 's'], ['title', 's'], ['author', 's'], ['category', 's'], ['excerpt', 's'], ['content', 's'],
      ['image', 's'], ['imagePublicId', 's'], ['createdAt', 't'], ['updatedAt', 't'],
    ],
  },
  Instagram: {
    key: 'id',
    cols: [
      ['id', 's'], ['order', 'i'], ['url', 's'], ['image', 's'], ['alt', 's'], ['sourceId', 's'],
      ['createdAt', 't'], ['updatedAt', 't'],
    ],
  },
  Coupons: {
    key: 'id',
    cols: [
      ['id', 's'], ['code', 's'], ['type', 's'], ['value', 'i'], ['appliesTo', 'l'], ['active', 'b'],
      ['startsAt', 't'], ['expiresAt', 't'], ['maxUses', 'i'], ['usedCount', 'i'], ['reservations', 'j'],
      ['createdAt', 't'], ['updatedAt', 't'],
    ],
  },
  Schedule: {
    key: 'id',
    cols: [['id', 's'], ['order', 'i'], ['time', 'h'], ['info', 's'], ['slot', 's'], ['createdAt', 't'], ['updatedAt', 't']],
  },
  Pricing: {
    key: 'id',
    cols: [
      ['id', 's'], ['planId', 's'], ['title', 's'], ['months', 'i'], ['amountPaise', 'i'], ['highlight', 'b'],
      ['createdAt', 't'], ['updatedAt', 't'],
    ],
  },
  Offers: {
    key: 'id',
    cols: [
      ['id', 's'], ['active', 'b'], ['name', 's'], ['label', 's'], ['headline', 's'], ['plans', 'j'],
      ['agreedExtraMonths', 'i'], ['strip', 'j'], ['startsAt', 't'], ['endsAt', 't'], ['createdAt', 't'], ['updatedAt', 't'],
    ],
  },
  PageContent: {
    key: 'id',
    cols: [
      ['id', 's'], ['images', 'j'], ['galleries', 'j'], ['text', 'j'], ['offerText', 'j'], ['createdAt', 't'],
      ['updatedAt', 't'],
    ],
  },
  Settings: {
    key: 'key',
    cols: [['key', 's'], ['value', 'j'], ['updatedAt', 't']],
  },
  ContentHistory: {
    key: 'id',
    cols: [
      ['id', 's'], ['createdAt', 't'], ['entity', 's'], ['entityId', 's'], ['action', 's'], ['summary', 's'],
      ['adminEmail', 's'], ['before', 'j'], ['after', 'j'],
    ],
  },
  Log: {
    key: null,
    cols: [['createdAt', 't'], ['level', 's'], ['kind', 's'], ['message', 's'], ['details', 's']],
  },
};

/** Tabs whose data is public site content (cached, invalidated together). */
const CONTENT_TABS_ = ['Testimonials', 'Faqs', 'Blog', 'Instagram', 'Schedule', 'Pricing', 'Offers', 'PageContent', 'Settings'];
