/**
 * Enquiries from the Contact Us form: status filter, search, status changes,
 * optional admin note, quick reply links and delete.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { Mail, MessageCircle, Phone, RefreshCw, Search, Trash2 } from 'lucide-react';
import { adminApi, type EnquiryX } from '@/lib/adminApi';
import { errorMessage } from '@/lib/api';
import { useApi } from '@/hooks/useApi';
import { AdminPage, EmptyState, ErrorState, LoadingCards, Pagination, Pill, Spinner } from '@/components/admin/ui';
import { useConfirm, useToast, useUnsavedChanges } from '@/components/admin/AdminProviders';
import { btnPrimary, btnSecondary, cx, iconBtnDanger, inputCls } from '@/components/admin/styles';
import { formatIST } from '@/components/admin/ContentHistoryPanel';
import { ENQUIRY_STATUS_META, ENQUIRY_STATUS_OPTIONS, telHref, whatsappNumber } from '@/components/admin/adminFormat';

const LIMIT = 25;

export default function AdminEnquiries() {
  const [status, setStatus] = useState<string>('new');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const list = useApi((signal) => adminApi.enquiries.list({ status: status === 'all' ? undefined : status, q: search || undefined, page, limit: LIMIT }, signal), [status, search, page]);

  useEffect(() => setPage(1), [status, search]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearch(q.trim());
  };

  const filters = [{ value: 'all', label: 'All' }, ...ENQUIRY_STATUS_OPTIONS.map((s) => ({ value: s, label: ENQUIRY_STATUS_META[s]?.label ?? s }))];
  const items = list.data?.items ?? [];

  const replaceItem = (next: EnquiryX) =>
    list.setData((d) => (d ? { ...d, items: d.items.map((x) => (x._id === next._id ? { ...x, ...next } : x)) } : d));
  const removeItem = (id: string) => list.setData((d) => (d ? { ...d, items: d.items.filter((x) => x._id !== id), total: Math.max(0, d.total - 1) } : d));

  return (
    <AdminPage
      title="Enquiries"
      subtitle="Messages sent from the Contact Us form, newest first."
      actions={
        <button type="button" className={btnSecondary} onClick={() => void list.reload()} disabled={list.loading}>
          <RefreshCw size={15} aria-hidden="true" className={list.loading ? 'animate-spin' : ''} /> Refresh
        </button>
      }
    >
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Show enquiries" className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={status === f.value}
              onClick={() => setStatus(f.value)}
              className={cx(
                'px-4 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer',
                status === f.value ? 'bg-emerald-600/15 text-(--admin-accent) border-emerald-500/40' : 'bg-(--admin-surface) text-(--admin-muted) border-(--admin-line) hover:text-(--admin-fg)',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <form onSubmit={onSearch} role="search" className="flex gap-2">
          <label htmlFor="enquiry-search" className="sr-only">
            Search enquiries
          </label>
          <input id="enquiry-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email, phone or message" className={cx(inputCls, 'lg:w-72')} />
          <button type="submit" className={btnSecondary} aria-label="Search">
            <Search size={15} aria-hidden="true" />
          </button>
        </form>
      </div>

      {list.loading && !list.data && <LoadingCards label="Loading enquiries" />}
      {list.error && <ErrorState title="Unable to load enquiries." message={list.error} onRetry={list.reload} />}
      {list.data && items.length === 0 && (
        <EmptyState
          title={search ? 'No enquiries match your search.' : status === 'new' ? 'No new enquiries.' : status === 'all' ? 'No enquiries yet.' : `No ${(ENQUIRY_STATUS_META[status]?.label ?? status).toLowerCase()} enquiries.`}
          icon={<Mail size={22} aria-hidden="true" />}
        />
      )}
      {items.length > 0 && (
        <div className={cx('space-y-4', list.loading && 'opacity-60')}>
          {items.map((e) => (
            <EnquiryCard key={e._id} enquiry={e} onUpdated={replaceItem} onRemoved={removeItem} />
          ))}
        </div>
      )}
      {list.data && <Pagination page={page} limit={list.data.limit || LIMIT} total={list.data.total} onPage={setPage} label="enquiries" />}
    </AdminPage>
  );
}

function EnquiryCard({ enquiry: e, onUpdated, onRemoved }: { enquiry: EnquiryX; onUpdated: (x: EnquiryX) => void; onRemoved: (id: string) => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState<'status' | 'note' | 'delete' | null>(null);
  const supportsNote = typeof e.note === 'string';
  const [note, setNote] = useState(e.note ?? '');
  const noteDirty = supportsNote && note !== (e.note ?? '');
  useUnsavedChanges(noteDirty);
  const meta = ENQUIRY_STATUS_META[e.status] ?? { label: e.status, tone: 'grey' as const };
  const wa = whatsappNumber(e.phone);

  async function setStatus(status: string) {
    setBusy('status');
    try {
      const next = await adminApi.enquiries.update(e._id, { status });
      onUpdated({ ...e, ...next, status: next?.status ?? status });
      toast.success(`Marked ${ENQUIRY_STATUS_META[status]?.label.toLowerCase() ?? status}.`);
    } catch (err) {
      toast.error(errorMessage(err, `Could not update the enquiry from ${e.name}. Please try again.`));
    } finally {
      setBusy(null);
    }
  }

  async function saveNote() {
    setBusy('note');
    try {
      const next = await adminApi.enquiries.update(e._id, { note: note.trim() });
      onUpdated({ ...e, ...next, note: next?.note ?? note.trim() });
      toast.success('Note saved.');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not save the note. Please try again.'));
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    const ok = await confirm({
      title: 'Delete this enquiry?',
      message: (
        <p>
          The message from <strong>{e.name}</strong> will be removed from the admin panel. This cannot be undone.
        </p>
      ),
      confirmLabel: 'Delete enquiry',
      tone: 'danger',
    });
    if (!ok) return;
    setBusy('delete');
    try {
      await adminApi.enquiries.remove(e._id);
      onRemoved(e._id);
      toast.success('Enquiry deleted.');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not delete the enquiry. Please try again.'));
      setBusy(null);
    }
  }

  return (
    <article aria-label={`Enquiry from ${e.name}`} className="rounded-xl border border-(--admin-line)/40 bg-(--admin-raised) p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-(--admin-fg)">{e.name}</h2>
          <p className="text-xs text-(--admin-subtle)">{formatIST(e.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Pill tone={meta.tone}>{meta.label}</Pill>
          <button type="button" className={iconBtnDanger} onClick={() => void remove()} disabled={busy !== null} aria-label={`Delete enquiry from ${e.name}`} title="Delete">
            {busy === 'delete' ? <Spinner size={15} /> : <Trash2 size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        {e.phone && (
          <a href={telHref(e.phone)} className={cx(btnSecondary, 'py-1.5')}>
            <Phone size={14} aria-hidden="true" /> {e.phone}
          </a>
        )}
        {wa && (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className={cx(btnSecondary, 'py-1.5')}>
            <MessageCircle size={14} aria-hidden="true" /> WhatsApp
          </a>
        )}
        {e.email && (
          <a href={`mailto:${e.email}?subject=${encodeURIComponent('Your enquiry to Yog Sakshi Studio')}`} className={cx(btnSecondary, 'py-1.5')}>
            <Mail size={14} aria-hidden="true" /> {e.email}
          </a>
        )}
      </div>

      <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-(--admin-body)">{e.message}</p>

      <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-(--admin-line)/40 pt-4">
        <div>
          <label htmlFor={`status-${e._id}`} className="block text-xs text-(--admin-muted) mb-1">
            Status
          </label>
          <select
            id={`status-${e._id}`}
            value={e.status}
            disabled={busy !== null}
            onChange={(ev) => void setStatus(ev.target.value)}
            className={cx(inputCls, 'w-44 py-2 cursor-pointer')}
          >
            {!ENQUIRY_STATUS_OPTIONS.includes(e.status) && <option value={e.status}>{meta.label}</option>}
            {ENQUIRY_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {ENQUIRY_STATUS_META[s]?.label ?? s}
              </option>
            ))}
          </select>
        </div>
        {(e.status === 'new' || e.status === 'read') && ENQUIRY_STATUS_OPTIONS.includes('replied') && (
          <button type="button" className={cx(btnSecondary, 'py-2')} disabled={busy !== null} onClick={() => void setStatus('replied')}>
            {busy === 'status' && <Spinner size={14} />} Mark replied
          </button>
        )}
        {e.status !== 'archived' && ENQUIRY_STATUS_OPTIONS.includes('archived') && (
          <button type="button" className={cx(btnSecondary, 'py-2')} disabled={busy !== null} onClick={() => void setStatus('archived')}>
            Archive
          </button>
        )}
      </div>

      {supportsNote && (
        <div className="mt-4">
          <label htmlFor={`note-${e._id}`} className="block text-xs text-(--admin-muted) mb-1">
            Admin note (only you see this)
          </label>
          <textarea id={`note-${e._id}`} rows={2} value={note} maxLength={1000} onChange={(ev) => setNote(ev.target.value)} className={cx(inputCls, 'resize-y')} placeholder="e.g. Called on Monday, wants the 7 AM batch" />
          {noteDirty && (
            <div className="mt-2 flex gap-2">
              <button type="button" className={cx(btnPrimary, 'py-1.5')} onClick={() => void saveNote()} disabled={busy !== null}>
                {busy === 'note' && <Spinner size={14} />} Save note
              </button>
              <button type="button" className={cx(btnSecondary, 'py-1.5')} onClick={() => setNote(e.note ?? '')}>
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
