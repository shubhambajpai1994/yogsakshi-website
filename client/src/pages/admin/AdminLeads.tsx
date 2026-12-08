/**
 * Leads from the Meta-ads offer page (offer.yogsakshi.com): call-back requests, people who
 * started or finished a payment there. Follow up here and mark each lead as Qualified or
 * Joined: that sends the result back to Meta (Conversions API) so ads find more people
 * like the ones who actually join.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Filter, MessageCircle, Phone, RefreshCw, Search, Send, Trash2 } from 'lucide-react';
import { adminApi, type Lead, type LeadSignal } from '@/lib/adminApi';
import { errorMessage } from '@/lib/api';
import { formatPaise } from '@/lib/format';
import { useApi } from '@/hooks/useApi';
import { AdminPage, EmptyState, ErrorState, LoadingCards, Notice, Pagination, Pill, Spinner } from '@/components/admin/ui';
import { useConfirm, useToast, useUnsavedChanges } from '@/components/admin/AdminProviders';
import { btnPrimary, btnSecondary, cx, iconBtnDanger, inputCls, type PillTone } from '@/components/admin/styles';
import { formatIST } from '@/components/admin/ContentHistoryPanel';
import { parseRupees, paiseToInput, telHref, whatsappNumber } from '@/components/admin/adminFormat';

const LIMIT = 25;

const STATUS: Record<string, { label: string; tone: PillTone; hint: string }> = {
  new: { label: 'New', tone: 'green', hint: 'Asked for a call back' },
  checkout: { label: 'Started payment', tone: 'amber', hint: 'Opened the payment but has not paid yet' },
  paid: { label: 'Paid on page', tone: 'blue', hint: 'Paid on the offer page' },
  contacted: { label: 'Contacted', tone: 'grey', hint: 'You have called or messaged them' },
  qualified: { label: 'Qualified', tone: 'blue', hint: 'A good lead: interested and a fit' },
  converted: { label: 'Joined', tone: 'green', hint: 'Joined (paid on WhatsApp, UPI or another way)' },
  lost: { label: 'Not interested', tone: 'grey', hint: 'Not joining' },
};
const ORDER = ['new', 'checkout', 'contacted', 'qualified', 'converted', 'paid', 'lost'];
const SIGNAL_LABEL: Record<string, string> = { Lead: 'Lead', InitiateCheckout: 'Started payment', QualifiedLead: 'Qualified', Purchase: 'Purchase' };

export default function AdminLeads() {
  const [status, setStatus] = useState<string>('all');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const list = useApi((signal) => adminApi.leads.list({ status: status === 'all' ? undefined : status, q: search || undefined, page, limit: LIMIT }, signal), [status, search, page]);

  useEffect(() => setPage(1), [status, search]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearch(q.trim());
  };

  const counts = list.data?.counts ?? {};
  const filters = [{ value: 'all', label: 'All' }, ...ORDER.map((s) => ({ value: s, label: STATUS[s].label }))];
  const items = list.data?.items ?? [];
  const replaceItem = (next: Lead) => list.setData((d) => (d ? { ...d, items: d.items.map((x) => (x._id === next._id ? next : x)) } : d));
  const removeItem = (id: string) => list.setData((d) => (d ? { ...d, items: d.items.filter((x) => x._id !== id), total: Math.max(0, d.total - 1) } : d));

  return (
    <AdminPage
      title="Leads"
      subtitle="People who came from your Meta ads to the offer page. Mark who is a good lead and who joined: Meta learns from it and shows your ads to more people like them."
      actions={
        <button type="button" className={btnSecondary} onClick={() => void list.reload()} disabled={list.loading}>
          <RefreshCw size={15} aria-hidden="true" className={list.loading ? 'animate-spin' : ''} /> Refresh
        </button>
      }
    >
      {list.data && !list.data.meta.connected && (
        <Notice tone="amber" className="mb-5">
          Meta is not connected yet, so results are saved here but not sent to your ads. Add <strong>META_PIXEL_ID</strong> and <strong>META_CAPI_TOKEN</strong> in Apps Script → Project Settings → Script Properties (see the setup guide). Signals you mark now can be re-sent later.
        </Notice>
      )}
      {list.data?.meta.connected && list.data.meta.testMode && (
        <Notice tone="blue" className="mb-5">
          Meta test mode is on (META_TEST_EVENT_CODE): signals show in Events Manager → Test events only. Remove it when you are done testing.
        </Notice>
      )}

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Show leads" className="ys-segs flex-wrap">
          {filters.map((f) => (
            <button key={f.value} type="button" aria-pressed={status === f.value} onClick={() => setStatus(f.value)} className="ys-seg">
              {f.label}
              {f.value !== 'all' && counts[f.value] ? <span className="ml-1 opacity-70">{counts[f.value]}</span> : null}
              {f.value === 'all' && counts.all ? <span className="ml-1 opacity-70">{counts.all}</span> : null}
            </button>
          ))}
        </div>
        <form onSubmit={onSearch} role="search" className="flex gap-2">
          <label htmlFor="lead-search" className="sr-only">
            Search leads
          </label>
          <input id="lead-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone, note or campaign" className={cx(inputCls, 'lg:w-72')} />
          <button type="submit" className={btnSecondary} aria-label="Search">
            <Search size={15} aria-hidden="true" />
          </button>
        </form>
      </div>

      {list.loading && !list.data && <LoadingCards label="Loading leads" />}
      {list.error && <ErrorState title="Unable to load leads." message={list.error} onRetry={list.reload} />}
      {list.data && items.length === 0 && (
        <EmptyState
          title={search ? 'No leads match your search.' : status === 'all' ? 'No leads yet. They appear here as soon as someone uses the offer page.' : `No leads marked "${STATUS[status]?.label ?? status}".`}
          icon={<Filter size={22} aria-hidden="true" />}
        />
      )}
      {items.length > 0 && (
        <div className={cx('space-y-4', list.loading && 'opacity-60')}>
          {items.map((l) => (
            <LeadCard key={l._id} lead={l} metaConnected={!!list.data?.meta.connected} onUpdated={replaceItem} onRemoved={removeItem} />
          ))}
        </div>
      )}
      {list.data && <Pagination page={page} limit={list.data.limit || LIMIT} total={list.data.total} onPage={setPage} label="leads" />}
    </AdminPage>
  );
}

function SignalChip({ name, s }: { name: string; s: LeadSignal }) {
  const tone: PillTone = s.status === 'sent' ? 'green' : s.status === 'error' ? 'red' : 'grey';
  const word = s.status === 'sent' ? 'sent to Meta' : s.status === 'error' ? 'not sent (error)' : 'saved, Meta not connected';
  return (
    <span title={s.error || formatIST(s.at)}>
      <Pill tone={tone}>
        {SIGNAL_LABEL[name] ?? name}: {word}
      </Pill>
    </span>
  );
}

function LeadCard({ lead: l, metaConnected, onUpdated, onRemoved }: { lead: Lead; metaConnected: boolean; onUpdated: (x: Lead) => void; onRemoved: (id: string) => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState<string | null>(null);
  const [notes, setNotes] = useState(l.notes);
  const notesDirty = notes !== l.notes;
  useUnsavedChanges(notesDirty);
  const meta = STATUS[l.status] ?? { label: l.status, tone: 'grey' as const, hint: '' };
  const wa = whatsappNumber(l.phone);
  const camp = [l.utm.campaign, l.utm.content].filter(Boolean).join(' · ');

  async function patch(body: { status?: string; notes?: string; valuePaise?: number }, done: string, key: string) {
    setBusy(key);
    try {
      const next = await adminApi.leads.update(l._id, body);
      onUpdated(next);
      if (body.notes !== undefined) setNotes(next.notes);
      toast.success(done);
      return next;
    } catch (err) {
      toast.error(errorMessage(err, `Could not update the lead from ${l.name}. Please try again.`));
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function markJoined() {
    let value = l.valuePaise ?? 0;
    let input = value ? paiseToInput(value) : '';
    const ok = await confirm({
      title: `Mark ${l.name} as joined?`,
      message: (
        <div className="space-y-3">
          <p>Use this when they joined by paying on WhatsApp, UPI or another way. Meta gets a Purchase signal, once.</p>
          <label className="block text-sm">
            Amount paid (₹)
            <input
              type="text"
              inputMode="decimal"
              defaultValue={input}
              onChange={(e) => {
                input = e.target.value;
              }}
              className={cx(inputCls, 'mt-1')}
              placeholder="e.g. 3,999"
            />
          </label>
        </div>
      ),
      confirmLabel: 'Mark as joined',
    });
    if (!ok) return;
    const parsed = input.trim() ? parseRupees(input) : null;
    if (input.trim() && parsed === null) {
      toast.error('Please enter the amount in rupees, like 3,999.');
      return;
    }
    value = parsed ?? value;
    const next = await patch(value ? { status: 'converted', valuePaise: value } : { status: 'converted' }, `${l.name} marked as joined.`, 'converted');
    if (next && metaConnected && next.signals.Purchase?.status === 'error') toast.error('Saved, but Meta did not accept the signal. Use "Send again" in a minute.');
  }

  async function markQualified() {
    const next = await patch({ status: 'qualified' }, `${l.name} marked as qualified.`, 'qualified');
    if (next && metaConnected && next.signals.QualifiedLead?.status === 'error') toast.error('Saved, but Meta did not accept the signal. Use "Send again" in a minute.');
  }

  async function resend(event: 'Lead' | 'QualifiedLead' | 'Purchase') {
    setBusy('resend');
    try {
      const next = await adminApi.leads.resend(l._id, event);
      onUpdated(next);
      toast.success('Sent to Meta.');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not send it to Meta. Please try again.'));
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    const ok = await confirm({
      title: 'Delete this lead?',
      message: (
        <p>
          <strong>{l.name}</strong> will be removed from this list and the Leads tab of your Sheet. Signals already sent to Meta stay there. This cannot be undone.
        </p>
      ),
      confirmLabel: 'Delete lead',
      tone: 'danger',
    });
    if (!ok) return;
    setBusy('delete');
    try {
      await adminApi.leads.remove(l._id);
      onRemoved(l._id);
      toast.success('Lead deleted.');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not delete the lead. Please try again.'));
      setBusy(null);
    }
  }

  const failed = (['Lead', 'QualifiedLead', 'Purchase'] as const).filter((k) => l.signals[k]?.status === 'error' || (metaConnected && l.signals[k]?.status === 'off'));
  const canQualify = ['new', 'checkout', 'contacted', 'lost'].includes(l.status);
  const canJoin = l.status !== 'paid' && l.status !== 'converted';

  return (
    <article aria-label={`Lead ${l.name}`} className="rounded-xl border border-(--admin-line)/40 bg-(--admin-raised) p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-(--admin-fg)">{l.name || '(no name)'}</h2>
          <p className="text-xs text-(--admin-subtle)">
            {formatIST(l.createdAt)}
            {l.visits > 1 ? ` · came back ${l.visits - 1}×` : ''}
            {l.fromMetaAd ? ' · from a Meta ad' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span title={meta.hint}>
            <Pill tone={meta.tone}>{meta.label}</Pill>
          </span>
          <button type="button" className={iconBtnDanger} onClick={() => void remove()} disabled={busy !== null} aria-label={`Delete lead ${l.name}`} title="Delete">
            {busy === 'delete' ? <Spinner size={15} /> : <Trash2 size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <a href={telHref('+91' + l.phone)} className={cx(btnSecondary, 'py-1.5')}>
          <Phone size={14} aria-hidden="true" /> +91 {l.phone}
        </a>
        {wa && (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className={cx(btnSecondary, 'py-1.5')}>
            <MessageCircle size={14} aria-hidden="true" /> WhatsApp
          </a>
        )}
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {l.planTitle && (
          <div className="flex gap-2">
            <dt className="text-(--admin-muted)">Plan</dt>
            <dd>{l.planTitle}</dd>
          </div>
        )}
        {l.batch && (
          <div className="flex gap-2">
            <dt className="text-(--admin-muted)">Class time</dt>
            <dd>{l.batch}</dd>
          </div>
        )}
        {l.valuePaise ? (
          <div className="flex gap-2">
            <dt className="text-(--admin-muted)">{l.status === 'paid' || l.status === 'converted' ? 'Paid' : 'Value'}</dt>
            <dd>{formatPaise(l.valuePaise)}</dd>
          </div>
        ) : null}
        {l.email && (
          <div className="flex gap-2">
            <dt className="text-(--admin-muted)">Email</dt>
            <dd className="break-all">{l.email}</dd>
          </div>
        )}
        {camp && (
          <div className="flex gap-2 sm:col-span-2">
            <dt className="text-(--admin-muted)">Ad</dt>
            <dd className="break-all">{camp}</dd>
          </div>
        )}
      </dl>

      {Object.keys(l.signals).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.entries(l.signals).map(([k, s]) => (s ? <SignalChip key={k} name={k} s={s} /> : null))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-(--admin-line)/40 pt-4">
        {canQualify && (
          <button type="button" className={cx(btnSecondary, 'py-2')} disabled={busy !== null} onClick={() => void markQualified()}>
            {busy === 'qualified' ? <Spinner size={14} /> : <CheckCircle2 size={14} aria-hidden="true" />} Good lead (qualified)
          </button>
        )}
        {canJoin && (
          <button type="button" className={cx(btnPrimary, 'py-2')} disabled={busy !== null} onClick={() => void markJoined()}>
            {busy === 'converted' ? <Spinner size={14} /> : <CheckCircle2 size={14} aria-hidden="true" />} Joined
          </button>
        )}
        {(l.status === 'new' || l.status === 'checkout') && (
          <button type="button" className={cx(btnSecondary, 'py-2')} disabled={busy !== null} onClick={() => void patch({ status: 'contacted' }, 'Marked contacted.', 'contacted')}>
            Contacted
          </button>
        )}
        {l.status !== 'lost' && l.status !== 'paid' && l.status !== 'converted' && (
          <button type="button" className={cx(btnSecondary, 'py-2')} disabled={busy !== null} onClick={() => void patch({ status: 'lost' }, 'Marked not interested.', 'lost')}>
            Not interested
          </button>
        )}
        {failed.map((k) => (
          <button key={k} type="button" className={cx(btnSecondary, 'py-2')} disabled={busy !== null} onClick={() => void resend(k)}>
            {busy === 'resend' ? <Spinner size={14} /> : <Send size={14} aria-hidden="true" />} Send {SIGNAL_LABEL[k]} again
          </button>
        ))}
      </div>

      <div className="mt-4">
        <label htmlFor={`notes-${l._id}`} className="block text-xs text-(--admin-muted) mb-1">
          Notes (only you see this)
        </label>
        <textarea id={`notes-${l._id}`} rows={2} value={notes} maxLength={2000} onChange={(ev) => setNotes(ev.target.value)} className={cx(inputCls, 'resize-y')} placeholder="e.g. Called on Monday, wants the 6:30 PM batch" />
        {notesDirty && (
          <div className="mt-2 flex gap-2">
            <button type="button" className={cx(btnPrimary, 'py-1.5')} onClick={() => void patch({ notes: notes.trim() }, 'Note saved.', 'notes')} disabled={busy !== null}>
              {busy === 'notes' && <Spinner size={14} />} Save note
            </button>
            <button type="button" className={cx(btnSecondary, 'py-1.5')} onClick={() => setNotes(l.notes)}>
              Cancel
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
