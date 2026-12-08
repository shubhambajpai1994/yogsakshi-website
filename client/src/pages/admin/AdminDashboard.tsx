/**
 * Admin dashboard: summary cards (GET /admin/summary), warnings and the most
 * recent bookings and enquiries.
 */
import { Link } from 'react-router';
import { useState } from 'react';
import { CalendarCheck, DatabaseZap, IndianRupee, Mail, MessageSquareQuote, Newspaper, RefreshCw, Tag, Ticket, Wallet } from 'lucide-react';
import { adminApi, type AdminSummaryX, type BookingX, type EnquiryX } from '@/lib/adminApi';
import { useApi } from '@/hooks/useApi';
import { formatINR } from '@/hooks/usePricingPlans';
import { AdminPage, Card, CardTitle, EmptyState, ErrorState, Notice, Pill, Skeleton, Spinner, StatCard } from '@/components/admin/ui';
import { useToast } from '@/components/admin/AdminProviders';
import { errorMessage } from '@/lib/api';
import { btnLink, btnSecondary } from '@/components/admin/styles';
import { formatIST } from '@/components/admin/ContentHistoryPanel';
import { ENQUIRY_STATUS_META, isoDateIST } from '@/components/admin/adminFormat';

const num = (n: number | undefined | null) => (typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('en-IN') : '—');
const money = (p: number | undefined | null) => (typeof p === 'number' && Number.isFinite(p) ? formatINR(p) : '—');

export default function AdminDashboard() {
  const toast = useToast();
  const [refreshingCache, setRefreshingCache] = useState(false);
  // Summary + figures the backend summary may not include (today / 7 days / coupons), filled from list endpoints.
  const summary = useApi(async (signal) => {
    const s = await adminApi.summary(signal);
    const b = s.bookings ?? ({ total: 0, last30Days: 0, revenuePaise30Days: 0 } as AdminSummaryX['bookings']);
    const [today, week, coupons] = await Promise.all([
      b.today === undefined ? adminApi.bookings.list({ from: isoDateIST(0), to: isoDateIST(0), limit: 1 }, signal).then((r) => r.stats).catch(() => null) : null,
      b.last7Days === undefined ? adminApi.bookings.list({ from: isoDateIST(-6), to: isoDateIST(0), limit: 1 }, signal).then((r) => r.stats).catch(() => null) : null,
      s.coupons === undefined ? adminApi.coupons.list(undefined, signal).catch(() => null) : null,
    ]);
    const now = Date.now();
    return {
      ...s,
      bookings: {
        ...b,
        today: b.today ?? today?.count,
        revenuePaiseToday: b.revenuePaiseToday ?? today?.totalPaise,
        last7Days: b.last7Days ?? week?.count,
        revenuePaise7Days: b.revenuePaise7Days ?? week?.totalPaise,
      },
      coupons:
        s.coupons ??
        (coupons
          ? {
              total: coupons.length,
              active: coupons.filter((c) => c.active && (!c.expiresAt || Date.parse(c.expiresAt) >= now) && (!c.startsAt || Date.parse(c.startsAt) <= now) && (c.maxUses == null || c.usedCount < c.maxUses)).length,
            }
          : undefined),
    } as AdminSummaryX;
  }, []);
  const recent = useApi(
    async (signal) => {
      const s = summary.data;
      const [bookings, enquiries] = await Promise.all([
        s?.recentBookings ? Promise.resolve(s.recentBookings) : adminApi.bookings.list({ page: 1, limit: 5 }, signal).then((r) => r.items ?? []),
        s?.recentEnquiries ? Promise.resolve(s.recentEnquiries) : adminApi.enquiries.list({ page: 1, limit: 5 }, signal).then((r) => r.items ?? []),
      ]);
      return { bookings: bookings.slice(0, 5) as BookingX[], enquiries: enquiries.slice(0, 5) as EnquiryX[] };
    },
    [summary.data],
    { enabled: !summary.loading },
  );

  const s = summary.data;
  const reloadAll = () => {
    void summary.reload();
  };
  async function refreshCache() {
    setRefreshingCache(true);
    try {
      await adminApi.refreshCache();
      toast.success('Website cache cleared. Changes typed directly in the Google Sheet now show on the website.');
    } catch (e) {
      toast.error(errorMessage(e, 'The cache could not be cleared. Please try again.'));
    } finally {
      setRefreshingCache(false);
    }
  }

  return (
    <AdminPage
      title="Dashboard"
      subtitle="Bookings, messages and what's live on the website at a glance."
      actions={
        <>
          <button type="button" className={btnSecondary} onClick={() => void refreshCache()} disabled={refreshingCache} title="Use after editing the Google Sheet by hand">
            {refreshingCache ? <Spinner size={15} /> : <DatabaseZap size={15} aria-hidden="true" />} Refresh website cache
          </button>
          <button type="button" className={btnSecondary} onClick={reloadAll} disabled={summary.loading}>
            <RefreshCw size={15} aria-hidden="true" className={summary.loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </>
      }
    >
      {summary.error && !s && <ErrorState title="Unable to load the dashboard." message={summary.error} onRetry={reloadAll} />}
      {!s && summary.loading && <SummarySkeleton />}
      {s && <SummaryCards s={s} />}

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card labelledBy="recent-bookings-title">
          <CardTitle
            id="recent-bookings-title"
            actions={
              <Link to="/admin/bookings" className={btnLink}>
                All bookings
              </Link>
            }
          >
            Latest bookings
          </CardTitle>
          {recent.loading && !recent.data && <ListSkeleton />}
          {recent.error && <ErrorState message={recent.error} onRetry={recent.reload} />}
          {recent.data && recent.data.bookings.length === 0 && <EmptyState title="No bookings yet" text="Paid bookings appear here as soon as customers pay." />}
          {recent.data && recent.data.bookings.length > 0 && (
            <ul className="divide-y divide-(--admin-line)/40">
              {recent.data.bookings.map((b) => (
                <li key={b._id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-(--admin-fg)">
                      {b.name} {b.mock && <Pill tone="amber">TEST</Pill>}
                    </p>
                    <p className="text-xs text-(--admin-subtle)">
                      {b.planTitle || (b.kind === 'agreed' ? 'Agreed amount' : b.plan)} · {b.batch} · {formatIST(b.createdAt)}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-(--admin-accent)">{formatINR(b.amountPaise)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card labelledBy="recent-enquiries-title">
          <CardTitle
            id="recent-enquiries-title"
            actions={
              <Link to="/admin/enquiries" className={btnLink}>
                All enquiries
              </Link>
            }
          >
            Latest enquiries
          </CardTitle>
          {recent.loading && !recent.data && <ListSkeleton />}
          {recent.data && recent.data.enquiries.length === 0 && <EmptyState title="No enquiries yet" text="Messages from the Contact Us form appear here." />}
          {recent.data && recent.data.enquiries.length > 0 && (
            <ul className="divide-y divide-(--admin-line)/40">
              {recent.data.enquiries.map((e) => {
                const meta = ENQUIRY_STATUS_META[e.status] ?? { label: e.status, tone: 'grey' as const };
                return (
                  <li key={e._id} className="py-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-medium text-(--admin-fg)">{e.name}</p>
                      <Pill tone={meta.tone}>{meta.label}</Pill>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-sm text-(--admin-body)">{e.message}</p>
                    <p className="mt-0.5 text-xs text-(--admin-subtle)">{formatIST(e.createdAt)}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </AdminPage>
  );
}

function SummaryCards({ s }: { s: AdminSummaryX }) {
  const b = s.bookings ?? ({} as AdminSummaryX['bookings']);
  const offerLive = s.offer ? Boolean(s.offer.live ?? s.offer.active) : s.offerActive;
  return (
    <>
      {s.paidWithoutBooking > 0 && (
        <Notice tone="red" role="alert" className="mb-5" title={`${s.paidWithoutBooking} payment${s.paidWithoutBooking === 1 ? '' : 's'} received without booking details`}>
          A customer paid but the booking form was not completed (for example the browser was closed). The backend checks Razorpay every 10 minutes and creates
          the booking from the saved details; if it stays here, check the Orders tab in the Google Sheet and contact the customer.
        </Notice>
      )}
      {s.paymentMode === 'mock' && (
        <Notice tone="amber" className="mb-5" title="Test payments are switched on">
          Razorpay keys are not set, so checkout runs in test mode and no real money is taken. Bookings made now are marked TEST.
        </Notice>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Bookings today"
          value={num(b.today)}
          hint={b.revenuePaiseToday !== undefined ? `${money(b.revenuePaiseToday)} received` : undefined}
          icon={<CalendarCheck size={20} aria-hidden="true" />}
        />
        <StatCard
          label="Bookings, last 7 days"
          value={num(b.last7Days)}
          hint={b.revenuePaise7Days !== undefined ? `${money(b.revenuePaise7Days)} received` : undefined}
          icon={<Wallet size={20} aria-hidden="true" />}
        />
        <StatCard label="Bookings, last 30 days" value={num(b.last30Days)} hint={`${num(b.total)} in total`} icon={<Wallet size={20} aria-hidden="true" />} />
        <StatCard
          label="Revenue, last 30 days"
          value={money(b.revenuePaise30Days)}
          hint={b.revenuePaiseTotal !== undefined ? `${money(b.revenuePaiseTotal)} all time` : 'Amounts actually paid'}
          icon={<IndianRupee size={20} aria-hidden="true" />}
        />
        <StatCard
          label="New enquiries"
          value={num(s.enquiries?.new)}
          hint={`${num(s.enquiries?.total)} in total`}
          tone={s.enquiries?.new ? 'amber' : 'green'}
          icon={<Mail size={20} aria-hidden="true" />}
        />
        <StatCard
          label="Offer"
          value={offerLive ? 'Live' : 'Off'}
          hint={s.offer?.name ? s.offer.name : offerLive ? 'Shown on the website now' : 'No offer on the website'}
          tone={offerLive ? 'green' : 'blue'}
          icon={<Tag size={20} aria-hidden="true" />}
        />
        <StatCard label="Active coupons" value={s.coupons ? num(s.coupons.active) : '—'} hint={s.coupons?.total !== undefined ? `${num(s.coupons.total)} in total` : undefined} tone="blue" icon={<Ticket size={20} aria-hidden="true" />} />
        <StatCard
          label="Website content"
          value={num(s.testimonials)}
          hint={`testimonials · ${num(s.faqs)} FAQs · ${num(s.blogPosts)} blog posts`}
          tone="blue"
          icon={<MessageSquareQuote size={20} aria-hidden="true" />}
        />
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-xs text-(--admin-subtle)">
        <span className="inline-flex items-center gap-1">
          <Newspaper size={13} aria-hidden="true" /> Payments: {s.paymentMode === 'live' ? 'Razorpay live' : s.paymentMode === 'test' ? 'Razorpay test keys' : s.paymentMode === 'mock' ? 'test mode (no Razorpay keys)' : String(s.paymentMode ?? '—')}
        </span>
        {s.paidWithoutBooking === 0 && <span>· No payments are waiting for booking details.</span>}
        {typeof s.emailQuotaRemaining === 'number' && <span>· {s.emailQuotaRemaining} emails left today</span>}
        {s.version && <span>· Backend {s.version}</span>}
      </div>
    </>
  );
}

function SummarySkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading the dashboard">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="rounded-xl border border-(--admin-line)/40 bg-(--admin-raised) p-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-7 w-16" />
        </div>
      ))}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i}>
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="mt-2 h-3 w-64" />
        </div>
      ))}
    </div>
  );
}
