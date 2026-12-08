/**
 * Typed admin API. OWNER: Admin-frontend dev.
 *
 * Every function goes through `apiFetch` from ./api, which owns the transport
 * (REST in dev, Google Apps Script POST envelope with the token in the body in
 * production — see docs/backend-gas.md). `auth: true` attaches the admin token;
 * a 401 clears it and fires ADMIN_UNAUTHORIZED_EVENT so the layout shows login.
 *
 * Admin reads of public collections (FAQs, blog, schedule, popup…) also pass
 * `auth: true` so they bypass the public read cache and always show fresh data.
 */
import type {
  AdminSummary,
  BlogPost,
  BlogPostInput,
  Booking,
  BookingFilters,
  BookingListResponse,
  ClassSchedule,
  ContentHistoryEntry,
  ContentHistoryQuery,
  ContentPageKey,
  Coupon,
  CouponInput,
  Enquiry,
  EnquiryStatus,
  Faq,
  FaqInput,
  HealthResponse,
  Heroes,
  InstagramPost,
  InstagramPostInput,
  LoginRequest,
  LoginResponse,
  MeResponse,
  OkResponse,
  PageContent,
  PageContentInput,
  Paginated,
  PopupBanner,
  PricingConfig,
  PricingConfigInput,
  PricingOffer,
  SiteSection,
  Testimonial,
  TestimonialInput,
} from '@shared/types';
import { adminToken, apiDownload, apiFetch, apiUpload, type QueryValue } from './api';

const auth = { auth: true } as const;

/* ------------------------------------------------------------------------ */
/* Extended wire shapes (backend may add these optional fields)              */
/* ------------------------------------------------------------------------ */

/** AdminSummary plus optional extras the Apps Script backend may return. */
export type AdminSummaryX = AdminSummary & {
  bookings: AdminSummary['bookings'] & {
    today?: number;
    last7Days?: number;
    revenuePaiseToday?: number;
    revenuePaise7Days?: number;
    revenuePaiseTotal?: number;
  };
  coupons?: { active: number; total?: number };
  offer?: { active: boolean; live?: boolean; name?: string; endsAt?: string | null } | null;
  recentBookings?: Booking[];
  recentEnquiries?: Enquiry[];
  /** MailApp emails left today (Apps Script) */
  emailQuotaRemaining?: number | null;
  version?: string;
};

/** Enquiry with optional admin note (if the backend stores one). */
export type EnquiryX = Enquiry & { note?: string; status: EnquiryStatus | string; source?: string };

/** Lead from the offer landing page (offer.yogsakshi.com). */
export type LeadStatus = 'new' | 'checkout' | 'paid' | 'contacted' | 'qualified' | 'converted' | 'lost';
export type LeadSignal = { status: 'sent' | 'off' | 'error' | string; at: string; error: string };
export type Lead = {
  _id: string;
  status: LeadStatus;
  source: 'callback' | 'plan' | 'demo' | string;
  name: string;
  phone: string;
  email: string;
  plan: string;
  planTitle: string;
  batch: string;
  valuePaise: number | null;
  orderId: string;
  paymentId: string;
  bookingId: string;
  paidAt: string;
  utm: { source: string; medium: string; campaign: string; content: string; term: string };
  fromMetaAd: boolean;
  signals: Partial<Record<'Lead' | 'InitiateCheckout' | 'Purchase' | 'QualifiedLead', LeadSignal>>;
  notes: string;
  visits: number;
  createdAt: string;
  updatedAt: string;
};
export type LeadList = Paginated<Lead> & { counts: Record<string, number>; meta: { connected: boolean; testMode: boolean } };

/** Booking with optional fields the Apps Script backend may add. */
export type BookingX = Booking & {
  source?: string;
  paymentMethod?: string;
  couponDiscountPaise?: number;
  totalMonths?: number;
  notes?: string;
};

/** Coupon with optional admin note. */
export type CouponX = Coupon & { note?: string };

export interface UploadResult {
  url: string;
  /** Drive file id (Apps Script) or Cloudinary/local public id */
  fileId: string;
  width?: number;
  height?: number;
  bytes?: number;
}

/* ------------------------------------------------------------------------ */
/* Files (platform helpers in api.ts)                                        */
/* ------------------------------------------------------------------------ */

/** Upload one image (api.ts apiUpload: downsizes, base64 JSON → POST /uploads → Drive). */
async function uploadImage(file: File): Promise<UploadResult> {
  const r = await apiUpload(file);
  if (!r?.url) throw new Error('The upload finished without an image link. Please try again.');
  return { url: r.url, fileId: r.fileId || r.publicId || '', width: r.width, height: r.height, bytes: r.bytes };
}

/** Download the bookings CSV for the given filters (api.ts apiDownload saves the file). */
async function exportBookingsCsv(filters: BookingFilters & Record<string, QueryValue>): Promise<string> {
  const query: Record<string, QueryValue> = { ...filters };
  delete query.page;
  delete query.limit;
  return apiDownload('/bookings/export.csv', query);
}

/* ------------------------------------------------------------------------ */
/* Generic CRUD                                                              */
/* ------------------------------------------------------------------------ */

function crud<T, TInput>(base: string) {
  return {
    list: (query?: Record<string, QueryValue>, signal?: AbortSignal) => apiFetch<T[]>(base, { ...auth, query, signal }),
    create: (body: TInput) => apiFetch<T>(base, { ...auth, method: 'POST', body }),
    update: (id: string, body: Partial<TInput>) => apiFetch<T>(`${base}/${encodeURIComponent(id)}`, { ...auth, method: 'PUT', body }),
    remove: (id: string) => apiFetch<OkResponse>(`${base}/${encodeURIComponent(id)}`, { ...auth, method: 'DELETE' }),
    /** ids in display order (order = index) */
    reorder: (ids: string[]) => apiFetch<OkResponse>(`${base}/reorder`, { ...auth, method: 'PUT', body: { ids } }),
  };
}

const unwrapList = <T,>(raw: unknown): T[] => {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)) return (raw as { items: T[] }).items;
  return [];
};

/* ------------------------------------------------------------------------ */
/* API                                                                       */
/* ------------------------------------------------------------------------ */

export const adminApi = {
  // auth
  async login(body: LoginRequest): Promise<LoginResponse> {
    const res = await apiFetch<LoginResponse>('/auth/login', { method: 'POST', body });
    adminToken.set(res.token);
    return res;
  },
  /** Ends the server session (best effort) and forgets the token. */
  async logout(): Promise<void> {
    try {
      if (adminToken.get()) await apiFetch<OkResponse>('/auth/logout', { ...auth, method: 'POST' });
    } catch {
      /* the token is dropped anyway */
    } finally {
      adminToken.clear();
    }
  },
  me: (signal?: AbortSignal) => apiFetch<MeResponse>('/auth/me', { ...auth, signal }),
  summary: (signal?: AbortSignal) => apiFetch<AdminSummaryX>('/admin/summary', { ...auth, signal }),
  health: (signal?: AbortSignal) => apiFetch<HealthResponse>('/health', { signal }),
  /** Clears the server read cache (Apps Script). Optional on the backend. */
  refreshCache: () => apiFetch<OkResponse>('/admin/refresh-cache', { ...auth, method: 'POST' }),

  testimonials: {
    ...crud<Testimonial, TestimonialInput>('/testimonials'),
    /** includes soft-deleted (removedAt != null) */
    listAll: (signal?: AbortSignal) =>
      apiFetch<Testimonial[]>('/testimonials', { ...auth, query: { includeRemoved: true }, signal }).then(unwrapList<Testimonial>),
    restore: (id: string) => apiFetch<Testimonial>(`/testimonials/${encodeURIComponent(id)}/restore`, { ...auth, method: 'POST' }),
  },
  faqs: crud<Faq, FaqInput>('/faqs'),
  blog: crud<BlogPost, BlogPostInput>('/blog'),
  instagram: crud<InstagramPost, InstagramPostInput>('/instagram'),
  coupons: crud<CouponX, CouponInput & { note?: string }>('/coupons'),

  enquiries: {
    list: (query: { status?: string; q?: string; page?: number; limit?: number } = {}, signal?: AbortSignal) =>
      apiFetch<Paginated<EnquiryX>>('/enquiries', { ...auth, query, signal }),
    update: (id: string, body: { status?: string; note?: string }) =>
      apiFetch<EnquiryX>(`/enquiries/${encodeURIComponent(id)}`, { ...auth, method: 'PATCH', body }),
    remove: (id: string) => apiFetch<OkResponse>(`/enquiries/${encodeURIComponent(id)}`, { ...auth, method: 'DELETE' }),
  },

  leads: {
    list: (query: { status?: string; q?: string; page?: number; limit?: number } = {}, signal?: AbortSignal) =>
      apiFetch<LeadList>('/leads', { ...auth, query, signal }),
    update: (id: string, body: { status?: string; notes?: string; valuePaise?: number }) =>
      apiFetch<Lead>(`/leads/${encodeURIComponent(id)}`, { ...auth, method: 'PATCH', body }),
    resend: (id: string, event: 'Lead' | 'QualifiedLead' | 'Purchase') =>
      apiFetch<Lead>(`/leads/${encodeURIComponent(id)}/signal`, { ...auth, method: 'POST', body: { event } }),
    remove: (id: string) => apiFetch<OkResponse>(`/leads/${encodeURIComponent(id)}`, { ...auth, method: 'DELETE' }),
  },

  schedule: {
    get: (signal?: AbortSignal) => apiFetch<ClassSchedule>('/class-schedule/group', { ...auth, signal }),
    update: (body: ClassSchedule) => apiFetch<ClassSchedule>('/class-schedule/group', { ...auth, method: 'PUT', body }),
  },

  pricing: {
    get: (signal?: AbortSignal) => apiFetch<PricingConfig>('/pricing/config', { ...auth, signal }),
    update: (body: PricingConfigInput) => apiFetch<PricingConfig>('/pricing', { ...auth, method: 'PUT', body }),
  },
  pricingOffers: {
    get: (signal?: AbortSignal) => apiFetch<PricingOffer>('/pricing-offers', { ...auth, signal }),
    update: (body: PricingOffer) => apiFetch<PricingOffer>('/pricing-offers', { ...auth, method: 'PUT', body }),
  },

  pageContent: {
    get: (page: ContentPageKey, signal?: AbortSignal) =>
      apiFetch<PageContent | SiteSection>(`/page-content/${page}`, { ...auth, signal }),
    update: (page: ContentPageKey, body: PageContentInput) =>
      apiFetch<PageContent | SiteSection>(`/page-content/${page}`, { ...auth, method: 'PUT', body }),
  },
  heroes: {
    get: (signal?: AbortSignal) => apiFetch<Heroes>('/site-content/heroes', { ...auth, signal }),
    update: (body: Heroes) => apiFetch<Heroes>('/site-content/heroes', { ...auth, method: 'PUT', body }),
  },
  popupBanner: {
    get: (signal?: AbortSignal) => apiFetch<PopupBanner>('/popup-banner', { ...auth, signal }),
    update: (body: PopupBanner) => apiFetch<PopupBanner>('/popup-banner', { ...auth, method: 'PUT', body }),
  },

  contentHistory: {
    list: (query: ContentHistoryQuery = {}, signal?: AbortSignal) =>
      apiFetch<Paginated<ContentHistoryEntry>>('/content-history', { ...auth, query: { ...query }, signal }),
    get: (id: string) => apiFetch<ContentHistoryEntry>(`/content-history/${encodeURIComponent(id)}`, auth),
    restore: (id: string) => apiFetch<OkResponse>(`/content-history/${encodeURIComponent(id)}/restore`, { ...auth, method: 'POST' }),
  },

  bookings: {
    list: (filters: BookingFilters & Record<string, QueryValue> = {}, signal?: AbortSignal) =>
      apiFetch<BookingListResponse & { items: BookingX[] }>('/bookings', { ...auth, query: { ...filters }, signal }),
    get: (id: string) => apiFetch<BookingX>(`/bookings/${encodeURIComponent(id)}`, auth),
    exportCsv: exportBookingsCsv,
  },

  uploads: {
    image: uploadImage,
  },
};

/** Trigger a browser download for a Blob (e.g. bookings CSV). */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
