/**
 * Pure checkout helpers ported from the live bundle (Checkout chunk + index helpers).
 * OWNER: Frontend Dev 4 (checkout).
 */
import type { BookingReceiptSummary } from '@shared/types';
import { formatINR } from '@/hooks/usePricingPlans';

export const AGREED_MIN_PAISE = 199900;

/** Live `xe`: agreed amount string (rupees, ≤ 2 decimals, no commas/₹/spaces) → paise ≥ 199900, else null. */
export function parseAgreedAmount(v: string): number | null {
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(v) || v.length > 20) return null;
  const [r, p = ''] = v.split('.');
  const paise = Number(r + p.padEnd(2, '0'));
  return Number.isSafeInteger(paise) && paise >= AGREED_MIN_PAISE ? paise : null;
}

/** Live `Jr` (formatDays): consecutive weekdays → "Monday to Friday" / short "Mon - Fri", else comma list. */
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export function formatDaysLive(days: string[], short = false): string {
  const n = (d: string) => (short ? d.slice(0, 3) : d);
  return days.length > 1 && WEEK.indexOf(days[days.length - 1]) - WEEK.indexOf(days[0]) === days.length - 1
    ? `${n(days[0])}${short ? ' - ' : ' to '}${n(days[days.length - 1])}`
    : days.map(n).join(', ');
}

/** Live coupon code normaliser / format check (coupons chunk). */
export const normalizeCouponCode = (v: unknown): string => (typeof v === 'string' ? v.trim().toUpperCase() : '');
export const isCouponCodeFormat = (code: string): boolean => /^[A-Z0-9][A-Z0-9-]{2,19}$/.test(code);

/** Live `B`: receipt usable for the success line. */
export function isReceiptSummary(v: unknown): v is BookingReceiptSummary {
  const r = v as BookingReceiptSummary | null;
  return (
    !!r &&
    typeof r === 'object' &&
    Number.isSafeInteger(r.amountPaise) &&
    r.amountPaise > 0 &&
    (r.paidMonths === null || (Number.isInteger(r.paidMonths) && typeof r.plan === 'string'))
  );
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysIn = (y: number, m: number) => (m === 2 ? (leap(y) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31);
function parseISODate(v: unknown): { year: number; month: number; day: number } | null {
  const m = typeof v === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(v) : null;
  if (!m) return null;
  const [year, month, day] = m.slice(1).map(Number);
  return month < 1 || month > 12 || day < 1 || day > daysIn(year, month) ? null : { year, month, day };
}
/** "2026-12-01" → "1 Dec 2026" */
function fmtDate(v: string): string {
  const d = parseISODate(v);
  return d ? `${d.day} ${MONTHS_SHORT[d.month - 1]} ${d.year}` : v;
}
const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;

/** Live `qe` (receiptLine). */
export function receiptLine(r: BookingReceiptSummary): string {
  const extra = Number.isInteger(r.extraMonths) && (r.extraMonths as number) >= 0 ? (r.extraMonths as number) : 0;
  const head = `${formatINR(r.amountPaise)} paid`;
  if (r.paidMonths == null) {
    return extra ? `${head} · +${extra} free month${extra === 1 ? '' : 's'} on top of your agreed plan` : head;
  }
  const total = r.totalMonths ?? r.paidMonths + extra;
  const coupon =
    typeof r.couponCode === 'string' &&
    r.couponCode &&
    Number.isSafeInteger(r.couponDiscountPaise) &&
    (r.couponDiscountPaise as number) > 0
      ? ` · Coupon ${r.couponCode} saved ${formatINR(r.couponDiscountPaise as number)}`
      : '';
  const perMonth =
    Number.isSafeInteger(r.classesPerMonth) && (r.classesPerMonth as number) > 0 ? (r.classesPerMonth as number) : 20;
  const dates =
    parseISODate(r.startDate) && parseISODate(r.endDate)
      ? ` · Classes from ${fmtDate(r.startDate as string)} to ${fmtDate(r.endDate as string)} · ${perMonth} live classes a month`
      : '';
  const body = `${head}${coupon}`;
  return `${
    extra
      ? `${r.plan} · ${body} · ${extra} free month${extra === 1 ? '' : 's'} · ${total} months of classes in total`
      : `${r.plan} · ${body} · ${months(r.paidMonths)} of classes`
  }${dates}`;
}
