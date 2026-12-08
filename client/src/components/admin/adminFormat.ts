/** Small formatting helpers shared by admin screens. */
import { ENQUIRY_STATUSES } from '@shared/types';
import type { PillTone } from './styles';

export const ENQUIRY_STATUS_META: Record<string, { label: string; tone: PillTone }> = {
  new: { label: 'New', tone: 'green' },
  read: { label: 'Read', tone: 'blue' },
  contacted: { label: 'Contacted', tone: 'blue' },
  replied: { label: 'Replied', tone: 'grey' },
  handled: { label: 'Handled', tone: 'grey' },
  closed: { label: 'Closed', tone: 'grey' },
  archived: { label: 'Archived', tone: 'grey' },
};

/** Statuses offered in the UI (contract order). */
export const ENQUIRY_STATUS_OPTIONS: readonly string[] = ENQUIRY_STATUSES;

/** "+91 98765 43210" / "9876543210" → "919876543210" for wa.me links ('' if unusable). */
export function whatsappNumber(phone: string | null | undefined): string {
  const raw = (phone ?? '').trim();
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (!raw.startsWith('+') && digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
/** ISO or YYYY-MM-DD → "8 Dec 2026" (IST). */
export function formatDateIST(v: string | null | undefined): string {
  if (!v) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00+05:30`) : new Date(v);
  return Number.isNaN(d.getTime()) ? v : dateFmt.format(d);
}

/** Today / n days ago in IST as YYYY-MM-DD. */
export function isoDateIST(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
}

/** "12,345.50" / "₹ 9,999" → paise, or null when invalid. */
export function parseRupees(input: string): number | null {
  const s = input.replace(/[₹,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const paise = Math.round(Number(s) * 100);
  return Number.isSafeInteger(paise) ? paise : null;
}

/** paise → "9,999" (or "9,999.50") for an input box. */
export function paiseToInput(paise: number | null | undefined): string {
  if (typeof paise !== 'number' || !Number.isFinite(paise)) return '';
  const r = Math.trunc(paise / 100);
  const rem = Math.abs(paise % 100);
  return `${r.toLocaleString('en-IN')}${rem ? `.${String(rem).padStart(2, '0')}` : ''}`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Stable deep-ish equality for form dirty checks. */
export const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
