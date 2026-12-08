/**
 * Paid bookings: search, filters (dates IST, plan, batch, coupon, test
 * payments), totals, pagination, detail drawer and CSV export of the filter.
 */
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, Eye, Filter, MessageCircle, RefreshCw, Search, Wallet, X } from 'lucide-react';
import { PLAN_IDS, type BookingFilters } from '@shared/types';
import { adminApi, type BookingX } from '@/lib/adminApi';
import { errorMessage, type QueryValue } from '@/lib/api';
import { useApi } from '@/hooks/useApi';
import { formatINR } from '@/hooks/usePricingPlans';
import { AdminPage, Checkbox, DetailRow, Drawer, EmptyState, ErrorState, Notice, Pagination, Pill, Skeleton, Spinner, StatCard } from '@/components/admin/ui';
import { useToast } from '@/components/admin/AdminProviders';
import { btnPrimary, btnSecondary, cx, inputCls } from '@/components/admin/styles';
import { formatIST } from '@/components/admin/ContentHistoryPanel';
import { formatDateIST, isoDateIST, telHref, whatsappNumber } from '@/components/admin/adminFormat';

const LIMIT = 50;
const PLAN_LABEL: Record<string, string> = { '1-month': '1 Month Plan', '3-month': '3 Month Plan', '6-month': '6 Month Plan', agreed: 'Agreed amount' };

type Filters = BookingFilters & { coupon?: string };

const PRESETS: Array<{ label: string; from: () => string; to: () => string }> = [
  { label: 'Today', from: () => isoDateIST(0), to: () => isoDateIST(0) },
  { label: 'Last 7 days', from: () => isoDateIST(-6), to: () => isoDateIST(0) },
  { label: 'Last 30 days', from: () => isoDateIST(-29), to: () => isoDateIST(0) },
];

export default function AdminBookings() {
  const toast = useToast();
  const [draft, setDraft] = useState<Filters>({});
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<BookingX | null>(null);
  const [exporting, setExporting] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const schedule = useApi((signal) => adminApi.schedule.get(signal), []);
  const list = useApi(
    (signal) => adminApi.bookings.list({ ...(filters as Record<string, QueryValue>), page, limit: LIMIT }, signal),
    [JSON.stringify(filters), page],
  );

  useEffect(() => setPage(1), [filters]);

  const dateError = draft.from && draft.to && draft.from > draft.to ? 'The start date is after the end date.' : null;
  const apply = (e?: FormEvent) => {
    e?.preventDefault();
    if (dateError) return;
    const clean: Filters = {};
    for (const [k, v] of Object.entries(draft) as Array<[keyof Filters, unknown]>) {
      if (v === undefined || v === '' || v === false) continue;
      (clean as Record<string, unknown>)[k] = typeof v === 'string' ? v.trim() : v;
    }
    if (clean.coupon) clean.coupon = clean.coupon.toUpperCase();
    setFilters(clean);
  };
  const reset = () => {
    setDraft({});
    setFilters({});
  };
  const activeCount = Object.keys(filters).filter((k) => k !== 'q').length;

  async function exportCsv() {
    setExporting(true);
    try {
      await adminApi.bookings.exportCsv(filters as Filters & Record<string, QueryValue>);
      toast.success('CSV downloaded.');
    } catch (e) {
      toast.error(errorMessage(e, 'The CSV could not be created. Please try again.'));
    } finally {
      setExporting(false);
    }
  }

  const batches = useMemo(() => schedule.data?.batches?.map((b) => b.time) ?? [], [schedule.data]);
  const stats = list.data?.stats;
  const items = list.data?.items ?? [];
  // Older backends ignore the coupon filter: detect it instead of showing misleading totals.
  const couponIgnored = Boolean(filters.coupon) && items.some((b) => (b.couponCode ?? '').toUpperCase() !== filters.coupon);

  return (
    <AdminPage
      wide
      title="Bookings"
      subtitle="Paid bookings from Checkout and the agreed-amount link. Times are India time (IST)."
      actions={
        <>
          <button type="button" className={btnSecondary} onClick={() => void list.reload()} disabled={list.loading}>
            <RefreshCw size={15} aria-hidden="true" className={list.loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button type="button" className={btnPrimary} onClick={() => void exportCsv()} disabled={exporting || !list.data?.total}>
            {exporting ? <Spinner size={15} /> : <Download size={15} aria-hidden="true" />} Export CSV
          </button>
        </>
      }
    >
      <form onSubmit={apply} className="mb-5 rounded-xl border border-(--admin-line)/40 bg-(--admin-raised) p-4" role="search" aria-label="Filter bookings">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <label htmlFor="booking-q" className="sr-only">
              Search bookings
            </label>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-(--admin-subtle)" aria-hidden="true" />
            <input
              id="booking-q"
              type="search"
              value={draft.q ?? ''}
              onChange={(e) => setDraft({ ...draft, q: e.target.value })}
              placeholder="Name, email, WhatsApp, receipt or payment id"
              className={cx(inputCls, 'pl-9')}
            />
          </div>
          <div className="flex gap-2">
            <button type="button" className={cx(btnSecondary, 'md:hidden')} onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} aria-controls="booking-filters">
              <Filter size={15} aria-hidden="true" /> Filters{activeCount ? ` (${activeCount})` : ''}
            </button>
            <button type="submit" className={btnPrimary} disabled={Boolean(dateError)}>
              Apply
            </button>
            {(activeCount > 0 || filters.q) && (
              <button type="button" className={btnSecondary} onClick={reset}>
                <X size={15} aria-hidden="true" /> Clear
              </button>
            )}
          </div>
        </div>

        <div id="booking-filters" className={cx('mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6', !showFilters && 'hidden md:grid')}>
          <div>
            <label htmlFor="booking-from" className="block text-xs text-(--admin-muted) mb-1">
              From (IST)
            </label>
            <input id="booking-from" type="date" value={draft.from ?? ''} max={draft.to || undefined} onChange={(e) => setDraft({ ...draft, from: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label htmlFor="booking-to" className="block text-xs text-(--admin-muted) mb-1">
              To (IST)
            </label>
            <input id="booking-to" type="date" value={draft.to ?? ''} min={draft.from || undefined} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className={inputCls} aria-invalid={dateError ? true : undefined} />
          </div>
          <div>
            <label htmlFor="booking-plan" className="block text-xs text-(--admin-muted) mb-1">
              Plan
            </label>
            <select id="booking-plan" value={draft.plan ?? ''} onChange={(e) => setDraft({ ...draft, plan: (e.target.value || undefined) as Filters['plan'] })} className={cx(inputCls, 'cursor-pointer')}>
              <option value="">All plans</option>
              {[...PLAN_IDS, 'agreed'].map((p) => (
                <option key={p} value={p}>
                  {PLAN_LABEL[p]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="booking-batch" className="block text-xs text-(--admin-muted) mb-1">
              Batch
            </label>
            <select id="booking-batch" value={draft.batch ?? ''} onChange={(e) => setDraft({ ...draft, batch: e.target.value || undefined })} className={cx(inputCls, 'cursor-pointer')}>
              <option value="">All batches</option>
              {batches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              {draft.batch && !batches.includes(draft.batch) && <option value={draft.batch}>{draft.batch}</option>}
            </select>
          </div>
          <div>
            <label htmlFor="booking-coupon" className="block text-xs text-(--admin-muted) mb-1">
              Coupon code
            </label>
            <input id="booking-coupon" value={draft.coupon ?? ''} onChange={(e) => setDraft({ ...draft, coupon: e.target.value })} placeholder="e.g. SAVE10" className={cx(inputCls, 'uppercase placeholder:normal-case')} />
          </div>
          <div className="flex items-end pb-2">
            <Checkbox checked={Boolean(draft.includeMock)} onChange={(v) => setDraft({ ...draft, includeMock: v || undefined })} label="Include test payments" />
          </div>
          <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-(--admin-subtle)">Quick dates:</span>
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="rounded-full border border-(--admin-line) px-3 py-1 text-(--admin-muted) hover:text-(--admin-fg) hover:bg-(--admin-hover) cursor-pointer"
                onClick={() => {
                  const next = { ...draft, from: p.from(), to: p.to() };
                  setDraft(next);
                }}
              >
                {p.label}
              </button>
            ))}
            {dateError && <span className="text-(--admin-danger)">{dateError}</span>}
          </div>
        </div>
      </form>

      {couponIgnored && (
        <Notice tone="amber" className="mb-5">
          The backend does not support the coupon filter yet, so the list and totals below include every coupon. Search the CSV export for {filters.coupon} instead.
        </Notice>
      )}
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Bookings (this filter)" value={stats ? stats.count.toLocaleString('en-IN') : '—'} icon={<Wallet size={20} aria-hidden="true" />} />
        <StatCard label="Amount paid (this filter)" value={stats ? formatINR(stats.totalPaise) : '—'} tone="green" icon={<Wallet size={20} aria-hidden="true" />} />
        <StatCard
          label="Average booking"
          value={stats && stats.count ? formatINR(Math.round(stats.totalPaise / stats.count)) : '—'}
          hint={filters.includeMock ? 'Includes test payments' : 'Test payments excluded'}
          tone="blue"
          icon={<Wallet size={20} aria-hidden="true" />}
        />
      </div>

      {list.loading && !list.data && <TableSkeleton />}
      {list.error && <ErrorState title="Unable to load bookings." message={list.error} onRetry={list.reload} />}
      {list.data && items.length === 0 && (
        <EmptyState
          title={Object.keys(filters).length ? 'No bookings match these filters.' : 'No bookings yet'}
          text={`${Object.keys(filters).length ? 'Change or clear the filters to see more.' : 'Paid bookings appear here as soon as customers pay.'}${filters.includeMock ? '' : ' Test-mode bookings are hidden: tick “Include test payments” to see them.'}`}
          icon={<Wallet size={22} aria-hidden="true" />}
        />
      )}
      {items.length > 0 && (
        <>
          {/* Desktop table */}
          <div className={cx('hidden md:block overflow-x-auto rounded-xl border border-(--admin-line)/40', list.loading && 'opacity-60')}>
            <table className="w-full min-w-[56rem] text-left text-sm">
              <caption className="sr-only">Bookings</caption>
              <thead className="bg-(--admin-surface) text-xs uppercase tracking-wide text-(--admin-subtle)">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Paid (IST)</th>
                  <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                  <th scope="col" className="px-4 py-3 font-medium">Plan</th>
                  <th scope="col" className="px-4 py-3 font-medium">Batch</th>
                  <th scope="col" className="px-4 py-3 font-medium">Joining</th>
                  <th scope="col" className="px-4 py-3 font-medium text-right">Paid</th>
                  <th scope="col" className="px-4 py-3 font-medium">Receipt</th>
                  <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Details</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--admin-line)/40 bg-(--admin-raised)">
                {items.map((b) => (
                  <tr key={b._id} className="hover:bg-(--admin-hover)/60 cursor-pointer" onClick={() => setSelected(b)}>
                    <td className="px-4 py-3 whitespace-nowrap text-(--admin-muted)">{formatIST(b.createdAt).replace(' IST', '')}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-(--admin-fg)">
                        {b.name} {b.mock && <Pill tone="amber">TEST</Pill>} {b.status === 'cancelled' && <Pill tone="red">Cancelled</Pill>}
                      </p>
                      <p className="text-xs text-(--admin-subtle)">{b.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      {b.planTitle || PLAN_LABEL[b.plan ?? 'agreed']}
                      {b.extraMonths > 0 && <span className="block text-xs text-(--admin-accent)">+{b.extraMonths} free month{b.extraMonths === 1 ? '' : 's'}</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{b.batch}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDateIST(b.joiningDate)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className="font-semibold text-(--admin-fg)">{formatINR(b.amountPaise)}</span>
                      {b.couponCode && <span className="block text-xs text-(--admin-subtle)">{b.couponCode}</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-(--admin-muted)">{b.receipt}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        className={cx(btnSecondary, 'py-1.5 px-3')}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setSelected(b);
                        }}
                        aria-label={`View booking details for ${b.name}`}
                      >
                        <Eye size={14} aria-hidden="true" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Mobile cards */}
          <ul className="md:hidden space-y-3">
            {items.map((b) => (
              <li key={b._id}>
                <button type="button" onClick={() => setSelected(b)} className="w-full text-left rounded-xl border border-(--admin-line)/40 bg-(--admin-raised) p-4 cursor-pointer">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium text-(--admin-fg)">
                      {b.name} {b.mock && <Pill tone="amber">TEST</Pill>}
                    </p>
                    <p className="font-semibold tabular-nums text-(--admin-accent)">{formatINR(b.amountPaise)}</p>
                  </div>
                  <p className="mt-1 text-xs text-(--admin-subtle)">
                    {b.planTitle || PLAN_LABEL[b.plan ?? 'agreed']} · {b.batch} · joins {formatDateIST(b.joiningDate)}
                  </p>
                  <p className="text-xs text-(--admin-subtle)">{formatIST(b.createdAt)}</p>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {list.data && <Pagination page={page} limit={list.data.limit || LIMIT} total={list.data.total} onPage={setPage} label="bookings" />}

      <BookingDrawer booking={selected} onClose={() => setSelected(null)} />
    </AdminPage>
  );
}

function BookingDrawer({ booking, onClose }: { booking: BookingX | null; onClose: () => void }) {
  // Refresh the full record (list rows may be trimmed by the backend).
  const full = useApi(() => (booking ? adminApi.bookings.get(booking._id).catch(() => booking) : Promise.resolve(null)), [booking?._id], { enabled: Boolean(booking) });
  const b = (full.data as BookingX | null | undefined) ?? booking;
  if (!booking || !b) return null;
  const wa = whatsappNumber(b.whatsapp);
  const listOr = (xs: string[] | undefined) => (Array.isArray(xs) && xs.length ? xs.join(', ') : '—');
  return (
    <Drawer open={Boolean(booking)} onClose={onClose} title={`Booking ${b.receipt || ''}`.trim()}>
      {b.mock && (
        <Notice tone="amber" className="mb-4">
          TEST booking made in test-payment mode. No money was received.
        </Notice>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        {wa && (
          <a className={cx(btnSecondary, 'py-1.5')} href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={14} aria-hidden="true" /> WhatsApp
          </a>
        )}
        {b.whatsapp && (
          <a className={cx(btnSecondary, 'py-1.5')} href={telHref(b.whatsapp)}>
            Call
          </a>
        )}
        {b.email && (
          <a className={cx(btnSecondary, 'py-1.5')} href={`mailto:${b.email}`}>
            Email
          </a>
        )}
      </div>

      <Section title="Payment">
        <DetailRow label="Amount paid">
          <strong>{formatINR(b.amountPaise)}</strong> {b.currency && b.currency !== 'INR' ? b.currency : ''}
        </DetailRow>
        <DetailRow label="Plan">{b.planTitle || PLAN_LABEL[b.plan ?? 'agreed']}</DetailRow>
        {b.months !== null && b.months !== undefined && <DetailRow label="Months paid">{b.months}</DetailRow>}
        <DetailRow label="Free months (offer)">{b.extraMonths || 0}</DetailRow>
        <DetailRow label="Price before coupon">{formatINR(b.basePaise ?? b.amountPaise)}</DetailRow>
        <DetailRow label="Coupon">{b.couponCode ? `${b.couponCode} (−${formatINR(b.discountPaise ?? 0)})` : '—'}</DetailRow>
        <DetailRow label="Receipt">
          <span className="font-mono">{b.receipt}</span>
        </DetailRow>
        <DetailRow label="Razorpay payment id">
          <span className="font-mono break-all">{b.razorpayPaymentId || '—'}</span>
        </DetailRow>
        <DetailRow label="Razorpay order id">
          <span className="font-mono break-all">{b.razorpayOrderId || '—'}</span>
        </DetailRow>
        <DetailRow label="Paid at">{formatIST(b.createdAt)}</DetailRow>
        <DetailRow label="Status">{b.status === 'cancelled' ? <Pill tone="red">Cancelled</Pill> : <Pill tone="green">Confirmed</Pill>}</DetailRow>
        <DetailRow label="Confirmation email">{b.emailStatus ?? '—'}</DetailRow>
        {b.source && <DetailRow label="Source">{b.source === 'reconcile' ? 'Created automatically from a Razorpay payment' : b.source}</DetailRow>}
      </Section>

      <Section title="Customer">
        <DetailRow label="Name">{b.name}</DetailRow>
        <DetailRow label="Age">{b.age ?? '—'}</DetailRow>
        <DetailRow label="Weight">{b.weightKg ? `${b.weightKg} kg` : '—'}</DetailRow>
        <DetailRow label="Gender">{b.gender || '—'}</DetailRow>
        <DetailRow label="WhatsApp">{b.whatsapp || '—'}</DetailRow>
        <DetailRow label="Email">{b.email || '—'}</DetailRow>
        <DetailRow label="Instagram">{b.instagram || '—'}</DetailRow>
        <DetailRow label="City, state">{b.cityState || '—'}</DetailRow>
      </Section>

      <Section title="Class">
        <DetailRow label="Yoga type">{b.yogaType || '—'}</DetailRow>
        <DetailRow label="Batch">{b.batch || '—'}</DetailRow>
        <DetailRow label="Joining date">{formatDateIST(b.joiningDate) || '—'}</DetailRow>
        <DetailRow label="Practised yoga before">{b.practicedBefore || '—'}</DetailRow>
        <DetailRow label="Surya Namaskar">{b.suryaNamaskar || '—'}</DetailRow>
      </Section>

      <Section title="Health information (private)">
        <DetailRow label="Metabolic">{listOr(b.metabolic)}</DetailRow>
        <DetailRow label="Endocrine">{listOr(b.endocrine)}</DetailRow>
        <DetailRow label="Other health">{b.otherHealth ? <span className="whitespace-pre-wrap">{b.otherHealth}</span> : '—'}</DetailRow>
        <DetailRow label="Message">{b.message ? <span className="whitespace-pre-wrap">{b.message}</span> : '—'}</DetailRow>
        <DetailRow label="Agreed to terms">{b.agreeTerms ? 'Yes' : 'No'}</DetailRow>
      </Section>
      {full.loading && <p className="mt-2 text-xs text-(--admin-subtle)">Refreshing…</p>}
    </Drawer>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-(--admin-subtle)">{title}</h3>
      <dl>{children}</dl>
    </section>
  );
}

function TableSkeleton() {
  return (
    <div className="rounded-xl border border-(--admin-line)/40 bg-(--admin-raised) p-4 space-y-3" role="status" aria-label="Loading bookings">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-8 w-full" />
      ))}
    </div>
  );
}
