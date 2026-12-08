/**
 * FAQs: add / edit / delete and reorder (drag or arrows; saved straight away).
 */
import { useMemo, useState, type FormEvent } from 'react';
import { ChevronDown, CircleHelp, Edit2, Plus, Trash2 } from 'lucide-react';
import type { Faq } from '@shared/types';
import { adminApi } from '@/lib/adminApi';
import { errorMessage } from '@/lib/api';
import { useApi } from '@/hooks/useApi';
import { AdminPage, EmptyState, ErrorState, LoadingCards, Modal, Spinner, TextArea, TextInput } from '@/components/admin/ui';
import { useConfirm, useToast, useUnsavedChanges } from '@/components/admin/AdminProviders';
import { btnPrimary, btnSecondary, cx, iconBtnAccent, iconBtnDanger } from '@/components/admin/styles';
import { DragHandle, ReorderButtons, moveItem, useDragSort } from '@/components/admin/Reorder';
import ContentHistoryPanel, { HistoryButton } from '@/components/admin/ContentHistoryPanel';
import { sameJson } from '@/components/admin/adminFormat';

const LIMITS = { question: 300, answer: 4000 };

export default function AdminFaqs() {
  const toast = useToast();
  const confirm = useConfirm();
  const list = useApi((signal) => adminApi.faqs.list(undefined, signal), []);
  const [editing, setEditing] = useState<Faq | 'new' | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const faqs = useMemo(() => [...(list.data ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), [list.data]);

  async function move(from: number, to: number) {
    const next = moveItem(faqs, from, to);
    const prev = list.data;
    list.setData(next.map((f, i) => ({ ...f, order: i })));
    setReordering(true);
    try {
      await adminApi.faqs.reorder(next.map((f) => f._id));
    } catch (e) {
      list.setData(prev);
      toast.error(errorMessage(e, 'The new order could not be saved. Please try again.'));
    } finally {
      setReordering(false);
    }
  }
  const drag = useDragSort((f, t) => void move(f, t), !reordering);

  async function remove(f: Faq) {
    const ok = await confirm({
      title: 'Delete this FAQ?',
      message: (
        <p>
          “{f.question}” will be removed from the FAQs page. Deleting is permanent, but you can bring it back from <em>Undo recent changes</em>.
        </p>
      ),
      confirmLabel: 'Delete FAQ',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApi.faqs.remove(f._id);
      list.setData((xs) => xs?.filter((x) => x._id !== f._id));
      toast.success('FAQ deleted.');
    } catch (e) {
      toast.error(errorMessage(e, 'Failed to delete FAQ. Please try again.'));
    }
  }

  return (
    <AdminPage
      title="FAQs Dashboard"
      subtitle="Manage frequently asked questions"
      actions={
        <>
          <HistoryButton onClick={() => setHistoryOpen(true)} />
          <button type="button" className={btnPrimary} onClick={() => setEditing('new')}>
            <Plus size={18} aria-hidden="true" /> Add FAQ
          </button>
        </>
      }
    >
      <div className="mb-6 flex items-center gap-3 rounded-xl border border-(--admin-line)/30 bg-(--admin-raised) p-4 max-w-md">
        <div className="w-10 h-10 bg-(--sage-soft) text-(--sage) rounded-xl flex items-center justify-center">
          <span className="text-(--admin-accent) text-lg font-bold">{faqs.length}</span>
        </div>
        <div>
          <p className="text-sm text-(--admin-muted)">Total FAQs</p>
          <p className="text-xs text-(--admin-subtle)">Shown on the FAQs page in this order</p>
        </div>
      </div>

      {list.loading && !list.data && <LoadingCards label="Loading FAQs" />}
      {list.error && <ErrorState title="Unable to load FAQs." message={list.error} onRetry={list.reload} />}
      {list.data && faqs.length === 0 && (
        <EmptyState
          title="No FAQs yet"
          text="Add your first FAQ to get started. While there are none, the website shows its built-in questions."
          icon={<CircleHelp size={22} aria-hidden="true" />}
          action={
            <button type="button" className={btnPrimary} onClick={() => setEditing('new')}>
              Add FAQ
            </button>
          }
        />
      )}
      {faqs.length > 0 && (
        <>
          <p className="mb-3 text-xs text-(--admin-subtle)">Drag a question, or use the arrow buttons, to change the order. The new order is saved straight away.</p>
          <ol className={cx('space-y-3', reordering && 'opacity-70')}>
            {faqs.map((f, i) => {
              const dp = drag.itemProps(i);
              const isOpen = open === f._id;
              return (
                <li key={f._id} {...dp} className={cx('rounded-xl border border-(--admin-line)/30 bg-(--admin-raised) transition-all', dp.className)}>
                  <div className="flex items-start gap-2 p-3 sm:p-4">
                    <div className="mt-2">
                      <DragHandle />
                    </div>
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left cursor-pointer rounded focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/10"
                      aria-expanded={isOpen}
                      aria-controls={`faq-answer-${f._id}`}
                      onClick={() => setOpen(isOpen ? null : f._id)}
                    >
                      <span className="text-xs text-(--admin-subtle)">#{i + 1}</span>
                      <span className="mt-0.5 flex items-start gap-2 font-medium text-(--admin-fg)">
                        <span className="flex-1">{f.question}</span>
                        <ChevronDown size={16} aria-hidden="true" className={cx('mt-1 shrink-0 transition-transform', isOpen && 'rotate-180')} />
                      </span>
                      {!isOpen && <span className="mt-1 block text-sm text-(--admin-muted) line-clamp-1">{f.answer}</span>}
                    </button>
                    <div className="flex shrink-0 items-center">
                      <ReorderButtons index={i} count={faqs.length} onMove={(a, b) => void move(a, b)} label={`question ${i + 1}`} disabled={reordering} />
                      <button type="button" className={iconBtnAccent} onClick={() => setEditing(f)} aria-label={`Edit FAQ: ${f.question}`} title="Edit">
                        <Edit2 size={15} aria-hidden="true" />
                      </button>
                      <button type="button" className={iconBtnDanger} onClick={() => void remove(f)} aria-label={`Delete FAQ: ${f.question}`} title="Delete">
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {isOpen && (
                    <div id={`faq-answer-${f._id}`} className="border-t border-(--admin-line)/30 px-4 py-3 sm:pl-10 text-sm leading-relaxed text-(--admin-body) whitespace-pre-line">
                      {f.answer}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}

      {editing && (
        <FaqModal
          faq={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await list.reload();
          }}
        />
      )}
      <ContentHistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} entity="faq" title="FAQ changes" onRestored={() => list.reload()} />
    </AdminPage>
  );
}

function FaqModal({ faq, onClose, onSaved }: { faq: Faq | null; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const toast = useToast();
  const confirm = useConfirm();
  const start = { question: faq?.question ?? '', answer: faq?.answer ?? '' };
  const [f, setF] = useState(start);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const dirty = !sameJson(f, start);
  useUnsavedChanges(dirty);

  const close = async () => {
    if (dirty && !(await confirm({ title: 'Discard changes?', message: 'Your changes to this FAQ have not been saved.', confirmLabel: 'Discard', tone: 'danger' }))) return;
    onClose();
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.question.trim()) errs.question = 'Write the question.';
    else if (f.question.trim().length > LIMITS.question) errs.question = `Keep it to ${LIMITS.question} characters.`;
    if (!f.answer.trim()) errs.answer = 'Write the answer.';
    else if (f.answer.trim().length > LIMITS.answer) errs.answer = `Keep it to ${LIMITS.answer} characters.`;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const body = { question: f.question.trim(), answer: f.answer.trim() };
      if (faq) await adminApi.faqs.update(faq._id, body);
      else await adminApi.faqs.create(body);
      toast.success(faq ? 'FAQ updated.' : 'FAQ added at the end of the list.');
      setF(start);
      await onSaved();
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to save FAQ. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={() => void close()} title={faq ? 'Edit FAQ' : 'Add New FAQ'} size="lg">
      <form onSubmit={submit} noValidate className="space-y-5">
        <TextInput id="faq-question" label="Question" required value={f.question} onChange={(v) => setF({ ...f, question: v })} limit={LIMITS.question} error={errors.question} placeholder="e.g. What is yoga?" data-autofocus />
        <TextArea
          id="faq-answer"
          label="Answer"
          required
          rows={8}
          value={f.answer}
          onChange={(v) => setF({ ...f, answer: v })}
          limit={LIMITS.answer}
          error={errors.answer}
          placeholder="The details for the question... Use line breaks to separate paragraphs."
          hint="Press Enter to start a new paragraph."
        />
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-(--admin-subtle)">Preview</p>
          <div className="rounded-xl bg-[#F5F3EE] p-4 text-[#3E4939]">
            <p className="font-semibold">{f.question || 'Your question'}</p>
            <div className="mt-2 space-y-2 text-sm leading-relaxed text-[#5A6655]">
              {(f.answer || 'The answer appears here.').split(/\n+/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className={btnSecondary} onClick={() => void close()}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={saving}>
            {saving && <Spinner size={16} />}
            {saving ? 'Saving...' : faq ? 'Update FAQ' : 'Add FAQ'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
