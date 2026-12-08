/**
 * "Undo recent changes" — lists ContentHistory entries for one entity (and
 * optional entity id) and restores the copy from before a save.
 */
import { useState } from 'react';
import { History, RotateCcw } from 'lucide-react';
import type { ContentEntity, ContentHistoryEntry } from '@shared/types';
import { adminApi } from '@/lib/adminApi';
import { errorMessage } from '@/lib/api';
import { useApi } from '@/hooks/useApi';
import { useConfirm, useToast } from './AdminProviders';
import { btnLink, btnSecondary, cx } from './styles';
import { Drawer, EmptyState, ErrorState, LoadingCards, Pill, Spinner } from './ui';

const timeFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
});
export const formatIST = (iso: string | null | undefined): string => {
  if (!iso) return 'an unknown time';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'an unknown time' : `${timeFmt.format(d)} IST`;
};

const ACTION_TONE = { create: 'green', update: 'blue', delete: 'red', restore: 'amber' } as const;

export function HistoryButton({ onClick, label = 'Undo recent changes' }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className={btnLink}>
      <History size={15} aria-hidden="true" /> {label}
    </button>
  );
}

export default function ContentHistoryPanel({
  open,
  onClose,
  entity,
  entityId,
  title = 'Undo recent changes',
  onRestored,
  dirty,
}: {
  open: boolean;
  onClose: () => void;
  entity: ContentEntity | ContentEntity[];
  entityId?: string;
  title?: string;
  onRestored: () => void | Promise<void>;
  /** the screen has unsaved changes that a restore would replace */
  dirty?: boolean;
}) {
  const entities = Array.isArray(entity) ? entity : [entity];
  const confirm = useConfirm();
  const toast = useToast();
  const [restoring, setRestoring] = useState<string | null>(null);
  const { data, loading, error, reload } = useApi(
    async (signal) => {
      const lists = await Promise.all(entities.map((e) => adminApi.contentHistory.list({ entity: e, entityId, limit: 30 }, signal)));
      return lists
        .flatMap((l) => l.items ?? [])
        .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
        .slice(0, 40);
    },
    [entities.join(','), entityId, open],
    { enabled: open },
  );

  async function restore(entry: ContentHistoryEntry) {
    const ok = await confirm({
      title: 'Restore this copy?',
      message: (
        <>
          <p>
            Restoring brings back how this looked <strong>before the save on {formatIST(entry.createdAt)}</strong> and makes it live on the website straight
            away.
          </p>
          <p className="text-(--admin-muted)">That save: {entry.summary || 'no change details recorded'}.</p>
          {dirty && <p className="text-(--admin-warning)">Your unsaved changes on this screen will be replaced.</p>}
          <p className="text-(--admin-muted)">A restore can itself be undone.</p>
        </>
      ),
      confirmLabel: 'Restore',
    });
    if (!ok) return;
    setRestoring(entry._id);
    try {
      await adminApi.contentHistory.restore(entry._id);
      toast.success('The copy was restored and is now live on the website.');
      await onRestored();
      await reload();
    } catch (e) {
      toast.error(errorMessage(e, 'This copy could not be restored. Please try again.'));
    } finally {
      setRestoring(null);
    }
  }

  return (
    <Drawer open={open} onClose={onClose} title={title}>
      <p className="mb-4 text-sm text-(--admin-muted)">
        Copies of this screen taken just before each save. Restoring one brings back everything it covered as it was then, and can itself be undone.
      </p>
      {loading && !data && <LoadingCards label="Loading recent changes" />}
      {error && <ErrorState message={`Unable to load recent changes. ${error}`} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="No saves recorded yet." icon={<History size={22} aria-hidden="true" />} />}
      {data && data.length > 0 && (
        <ol className="space-y-3">
          {data.map((entry) => (
            <li key={entry._id} className="rounded-xl border border-(--admin-line)/50 bg-(--admin-surface) p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone={ACTION_TONE[entry.action] ?? 'grey'}>{entry.action}</Pill>
                <span className="text-sm font-medium text-(--admin-fg)">{formatIST(entry.createdAt)}</span>
              </div>
              <p className="mt-1.5 text-sm text-(--admin-body)">{entry.summary || 'No change details recorded.'}</p>
              {entry.adminEmail && <p className="mt-0.5 text-xs text-(--admin-subtle)">by {entry.adminEmail}</p>}
              {entry.action !== 'create' ? (
                <button
                  type="button"
                  className={cx(btnSecondary, 'mt-3 py-1.5')}
                  onClick={() => void restore(entry)}
                  disabled={restoring !== null}
                  aria-label={`Restore the copy from before the save on ${formatIST(entry.createdAt)}`}
                >
                  {restoring === entry._id ? <Spinner size={14} /> : <RotateCcw size={14} aria-hidden="true" />} Restore this copy
                </button>
              ) : (
                <p className="mt-2 text-xs text-(--admin-subtle)">Nothing to restore for this entry.</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </Drawer>
  );
}
