/** Formatting helpers shared by public + admin UI. */

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** 399900 -> "₹3,999" (paise in, whole rupees out, rounded down). */
export function formatPaise(paise: number): string {
  return `₹${inr.format(Math.floor(paise / 100))}`;
}

/** Rupees (user input) -> paise (integer). */
export const rupeesToPaise = (rupees: number): number => Math.round(rupees * 100);

/** ISO -> "8 May 2026" */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** ISO -> "8 May 2026, 6:05 pm" (IST) */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

/** Today in IST as YYYY-MM-DD (checkout date min). */
export function todayIST(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}
