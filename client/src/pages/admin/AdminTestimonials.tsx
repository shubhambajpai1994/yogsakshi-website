/**
 * Testimonials (CRUD, reorder, remove/restore) + Instagram feed + Video
 * gallery editors on one screen, as on live (/admin/instagram and
 * /admin/video-gallery redirect here).
 */
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router';
import { Edit2, ExternalLink, Instagram, Plus, RotateCcw, Trash2, Video } from 'lucide-react';
import type { GalleryItem, InstagramPost, PageContentInput, SiteSection, Testimonial } from '@shared/types';
import { adminApi } from '@/lib/adminApi';
import { errorMessage } from '@/lib/api';
import { mediaUrl } from '@/lib/asset';
import { useApi } from '@/hooks/useApi';
import { useSiteContent } from '@/hooks/useSiteContent';
import { titleCase } from '@/components/Testimonials';
import { AdminPage, Card, CardTitle, EmptyState, ErrorState, LoadingCards, Modal, Pill, Spinner, TextArea, TextInput } from '@/components/admin/ui';
import { useConfirm, useToast, useUnsavedChanges } from '@/components/admin/AdminProviders';
import { btnPrimary, btnSecondary, cx, iconBtnAccent, iconBtnDanger } from '@/components/admin/styles';
import { DragHandle, ReorderButtons, moveItem, useDragSort } from '@/components/admin/Reorder';
import ImageUploader from '@/components/admin/ImageUploader';
import ContentHistoryPanel, { HistoryButton } from '@/components/admin/ContentHistoryPanel';
import { sameJson } from '@/components/admin/adminFormat';

const LIMITS = { text: 2000, author: 80, city: 80, alt: 200, caption: 120 };
type Tab = 'testimonials' | 'instagram' | 'videos';
const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'testimonials', label: 'Testimonials' },
  { id: 'instagram', label: 'Instagram feed' },
  { id: 'videos', label: 'Video gallery' },
];

export default function AdminTestimonials() {
  const location = useLocation();
  const initial = (location.hash.replace('#', '') as Tab) || 'testimonials';
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.id === initial) ? initial : 'testimonials');
  useEffect(() => {
    window.history.replaceState(window.history.state, '', `${location.pathname}${tab === 'testimonials' ? '' : `#${tab}`}`);
  }, [tab, location.pathname]);

  return (
    <AdminPage title="Testimonials Dashboard" subtitle="Customer reviews, the Instagram feed and the video gallery.">
      <div role="tablist" aria-label="Sections" className="mb-6 flex flex-wrap gap-2 border-b border-(--admin-line)/50">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => {
              const i = TABS.findIndex((x) => x.id === tab);
              if (e.key === 'ArrowRight') setTab(TABS[(i + 1) % TABS.length].id);
              if (e.key === 'ArrowLeft') setTab(TABS[(i + TABS.length - 1) % TABS.length].id);
            }}
            tabIndex={tab === t.id ? 0 : -1}
            className={cx(
              '-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer',
              tab === t.id ? 'border-emerald-500 text-(--admin-accent)' : 'border-transparent text-(--admin-muted) hover:text-(--admin-fg)',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'testimonials' && <TestimonialsPanel />}
        {tab === 'instagram' && <InstagramPanel />}
        {tab === 'videos' && <VideoGalleryPanel />}
      </div>
    </AdminPage>
  );
}

/* ======================================================================== */
/* Testimonials                                                             */
/* ======================================================================== */

type TForm = { text: string; author: string; city: string };
const emptyT: TForm = { text: '', author: '', city: '' };

function validateTestimonial(f: TForm): Partial<Record<keyof TForm, string>> {
  const e: Partial<Record<keyof TForm, string>> = {};
  if (!f.text.trim()) e.text = 'Write what the customer said.';
  else if (f.text.trim().length > LIMITS.text) e.text = `Keep it to ${LIMITS.text} characters.`;
  if (!f.author.trim()) e.author = "Enter the customer's name.";
  else if (f.author.trim().length > LIMITS.author) e.author = `Keep it to ${LIMITS.author} characters.`;
  if (f.city.trim().length > LIMITS.city) e.city = `Keep it to ${LIMITS.city} characters.`;
  return e;
}

function TestimonialsPanel() {
  const toast = useToast();
  const confirm = useConfirm();
  const { refresh: refreshSite } = useSiteContent();
  const list = useApi((signal) => adminApi.testimonials.listAll(signal), []);
  const [view, setView] = useState<'live' | 'removed'>('live');
  const [editing, setEditing] = useState<Testimonial | 'new' | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [reordering, setReordering] = useState(false);

  const all = list.data ?? [];
  const live = useMemo(
    () =>
      all
        .filter((t) => !t.removedAt)
        .sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || (b.createdAt ?? '').localeCompare(a.createdAt ?? '')),
    [all],
  );
  const removed = useMemo(() => all.filter((t) => t.removedAt).sort((a, b) => (b.removedAt ?? '').localeCompare(a.removedAt ?? '')), [all]);

  async function move(from: number, to: number) {
    const next = moveItem(live, from, to);
    const prev = list.data;
    list.setData([...next.map((t, i) => ({ ...t, order: i })), ...removed]);
    setReordering(true);
    try {
      await adminApi.testimonials.reorder(next.map((t) => t._id));
      void refreshSite();
    } catch (e) {
      list.setData(prev);
      toast.error(errorMessage(e, 'The new order could not be saved. Please try again.'));
    } finally {
      setReordering(false);
    }
  }
  const drag = useDragSort((f, t) => void move(f, t), !reordering);

  async function remove(t: Testimonial) {
    const ok = await confirm({
      title: 'Remove this testimonial?',
      message: <p>Remove the review by {t.author} from the website? Its original record is kept and you can restore it from the Removed list.</p>,
      confirmLabel: 'Remove',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApi.testimonials.remove(t._id);
      toast.success('Testimonial removed from the website.');
      await list.reload();
      void refreshSite();
    } catch (e) {
      toast.error(errorMessage(e, 'Failed to remove testimonial. Please try again.'));
    }
  }

  async function restore(t: Testimonial) {
    try {
      await adminApi.testimonials.restore(t._id);
      toast.success(`The review by ${t.author} is back on the website.`);
      await list.reload();
      void refreshSite();
    } catch (e) {
      toast.error(errorMessage(e, 'Failed to restore testimonial. Please try again.'));
    }
  }

  const shown = view === 'live' ? live : removed;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 rounded-xl border border-(--admin-line)/30 bg-(--admin-raised) p-4">
          <div className="w-10 h-10 bg-emerald-600/20 rounded-lg flex items-center justify-center">
            <span className="text-(--admin-accent) text-lg font-bold">{live.length}</span>
          </div>
          <div>
            <p className="text-sm text-(--admin-muted)">Testimonials on the website</p>
            <p className="text-xs text-(--admin-subtle)">Shown on the Home and Classes pages in this order</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <HistoryButton onClick={() => setHistoryOpen(true)} />
          <button type="button" className={btnPrimary} onClick={() => setEditing('new')}>
            <Plus size={18} aria-hidden="true" /> Add Testimonial
          </button>
        </div>
      </div>

      <div role="group" aria-label="Show testimonials" className="mb-4 flex gap-2">
        {(
          [
            ['live', `On the website (${live.length})`],
            ['removed', `Removed (${removed.length})`],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className={cx(
              'px-4 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer',
              view === v ? 'bg-emerald-600/15 text-(--admin-accent) border-emerald-500/40' : 'bg-(--admin-surface) text-(--admin-muted) border-(--admin-line) hover:text-(--admin-fg)',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {list.loading && !list.data && <LoadingCards label="Loading testimonials" />}
      {list.error && <ErrorState title="Unable to load testimonials." message={list.error} onRetry={list.reload} />}
      {list.data && shown.length === 0 && (
        <EmptyState
          title={view === 'live' ? 'No testimonials yet' : 'No removed testimonials'}
          text={view === 'live' ? 'Add your first customer testimonial to get started' : 'Reviews you remove from the website appear here, so you can restore them.'}
          action={
            view === 'live' && (
              <button type="button" className={btnPrimary} onClick={() => setEditing('new')}>
                Add Testimonial
              </button>
            )
          }
        />
      )}
      {shown.length > 0 && (
        <>
          {view === 'live' && <p className="mb-3 text-xs text-(--admin-subtle)">Drag a card, or use the arrow buttons, to change the order. The new order is saved straight away.</p>}
          <ul className={cx('grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4', reordering && 'opacity-70')}>
            {shown.map((t, i) => {
              const dp = view === 'live' ? drag.itemProps(i) : { className: '' };
              return (
                <li key={t._id} {...dp} className={cx('bg-(--admin-raised) rounded-xl border border-(--admin-line)/30 overflow-hidden hover:border-(--admin-line-strong)/50 transition-all flex flex-col', dp.className)}>
                  <div className="p-5 flex-1">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      {view === 'live' ? (
                        <span className="flex items-center gap-2 text-xs text-(--admin-subtle)">
                          <DragHandle /> #{i + 1}
                        </span>
                      ) : (
                        <Pill tone="red">Removed</Pill>
                      )}
                      {view === 'live' && <ReorderButtons index={i} count={shown.length} onMove={(f, to) => void move(f, to)} label={`testimonial by ${t.author}`} disabled={reordering} />}
                    </div>
                    <p className="text-(--admin-body) text-sm leading-relaxed line-clamp-5 whitespace-pre-line">“{t.text}”</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-(--admin-line)/30 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-(--admin-fg) font-medium text-sm truncate">{t.author}</p>
                      {t.city && <p className="text-(--admin-subtle) text-xs truncate">{t.city}</p>}
                    </div>
                    <div className="flex items-center gap-1">
                      {view === 'live' ? (
                        <>
                          <button type="button" onClick={() => setEditing(t)} className={iconBtnAccent} aria-label={`Edit testimonial by ${t.author}`} title="Edit">
                            <Edit2 size={15} aria-hidden="true" />
                          </button>
                          <button type="button" onClick={() => void remove(t)} className={iconBtnDanger} aria-label={`Remove testimonial by ${t.author}`} title="Remove">
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        <button type="button" onClick={() => void restore(t)} className={cx(btnSecondary, 'py-1.5')} aria-label={`Restore testimonial by ${t.author}`}>
                          <RotateCcw size={14} aria-hidden="true" /> Restore
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {editing && (
        <TestimonialModal
          item={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await list.reload();
            void refreshSite();
          }}
        />
      )}
      <ContentHistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} entity="testimonial" title="Testimonial changes" onRestored={() => list.reload()} />
    </>
  );
}

function TestimonialModal({ item, onClose, onSaved }: { item: Testimonial | null; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const toast = useToast();
  const confirm = useConfirm();
  const start: TForm = item ? { text: item.text, author: item.author, city: item.city ?? '' } : emptyT;
  const [form, setForm] = useState<TForm>(start);
  const [errors, setErrors] = useState<Partial<Record<keyof TForm, string>>>({});
  const [saving, setSaving] = useState(false);
  const dirty = !sameJson(form, start);
  useUnsavedChanges(dirty);

  const close = async () => {
    if (dirty && !(await confirm({ title: 'Discard changes?', message: 'Your changes to this testimonial have not been saved.', confirmLabel: 'Discard', tone: 'danger' }))) return;
    onClose();
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs = validateTestimonial(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const body = { text: form.text.trim(), author: form.author.trim(), city: form.city.trim() };
      if (item) await adminApi.testimonials.update(item._id, body);
      else await adminApi.testimonials.create(body);
      toast.success(item ? 'Testimonial updated.' : 'Testimonial added. It is live on the website.');
      setForm(start); // clear dirty before closing
      await onSaved();
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to save testimonial. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={() => void close()} title={item ? 'Edit Testimonial' : 'Add New Testimonial'} size="lg">
      <form onSubmit={submit} noValidate className="grid gap-5 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-5">
          <TextArea id="testimonial-text" label="Testimonial Text" required rows={6} value={form.text} onChange={(v) => setForm({ ...form, text: v })} limit={LIMITS.text} error={errors.text} placeholder="What did the customer say?" data-autofocus />
          <TextInput id="testimonial-author" label="Author Name" required value={form.author} onChange={(v) => setForm({ ...form, author: v })} limit={LIMITS.author} error={errors.author} placeholder="Customer name" />
          <TextInput id="testimonial-city" label="City" optional value={form.city} onChange={(v) => setForm({ ...form, city: v })} limit={LIMITS.city} error={errors.city} placeholder="e.g. Mumbai, Delhi" />
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={btnSecondary} onClick={() => void close()}>
              Cancel
            </button>
            <button type="submit" className={btnPrimary} disabled={saving}>
              {saving && <Spinner size={16} />}
              {saving ? 'Saving...' : item ? 'Update Testimonial' : 'Add Testimonial'}
            </button>
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-(--admin-subtle)">Preview</p>
          <TestimonialPreview text={form.text} author={form.author} city={form.city} />
        </div>
      </form>
    </Modal>
  );
}

/** Same look as the public testimonial card (components/Testimonials.tsx). */
export function TestimonialPreview({ text, author, city }: { text: string; author: string; city: string }) {
  return (
    <figure className="min-w-0 bg-[#F5F3EE] rounded-2xl shadow-md px-6 py-8 flex flex-col">
      <span aria-hidden="true" className="font-family-edensor text-[#B8A47E] text-[64px] leading-[0.6] mb-4">
        “
      </span>
      <blockquote className="flex-1 whitespace-pre-line text-[16px] text-[#3E4939] leading-relaxed mb-6 break-words">
        {text.trim() ? text.replace(/\bsakshi\b/gi, 'Sakshi') : <span className="text-[#7A8B6E]">The review text appears here.</span>}
      </blockquote>
      <figcaption className="border-t border-[#E8E4DC] pt-4">
        <p className="font-bold text-[13px] uppercase tracking-[0.12em] text-[#3E4939]">{titleCase(author) || 'Customer name'}</p>
        {city.trim() && <p className="text-[13px] text-[#7A8B6E] mt-1">{titleCase(city)}</p>}
      </figcaption>
    </figure>
  );
}

/* ======================================================================== */
/* Instagram feed                                                           */
/* ======================================================================== */

const IG_URL = /^https:\/\/www\.instagram\.com\/\S+$/i;

function InstagramPanel() {
  const toast = useToast();
  const confirm = useConfirm();
  const list = useApi((signal) => adminApi.instagram.list(undefined, signal), []);
  const [editing, setEditing] = useState<InstagramPost | 'new' | null>(null);
  const [reordering, setReordering] = useState(false);
  const posts = useMemo(() => [...(list.data ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), [list.data]);

  async function move(from: number, to: number) {
    const next = moveItem(posts, from, to);
    const prev = list.data;
    list.setData(next.map((p, i) => ({ ...p, order: i })));
    setReordering(true);
    try {
      await adminApi.instagram.reorder(next.map((p) => p._id));
    } catch (e) {
      list.setData(prev);
      toast.error(errorMessage(e, 'The new order could not be saved. Please try again.'));
    } finally {
      setReordering(false);
    }
  }
  const drag = useDragSort((f, t) => void move(f, t), !reordering);

  async function remove(p: InstagramPost) {
    const ok = await confirm({ title: 'Delete this Instagram post?', message: 'It will no longer appear in the Instagram section of the website. This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' });
    if (!ok) return;
    try {
      await adminApi.instagram.remove(p._id);
      toast.success('Instagram post deleted.');
      await list.reload();
    } catch (e) {
      toast.error(errorMessage(e, 'Could not delete the post. Please try again.'));
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-(--admin-muted) max-w-2xl">
          Posts shown in the “Follow us on Instagram” section. The website shows the first 6, in this order. Each tile links to the post on Instagram.
        </p>
        <button type="button" className={btnPrimary} onClick={() => setEditing('new')}>
          <Plus size={18} aria-hidden="true" /> Add post
        </button>
      </div>
      {list.loading && !list.data && <LoadingCards label="Loading Instagram posts" />}
      {list.error && <ErrorState title="Unable to load the Instagram feed." message={list.error} onRetry={list.reload} />}
      {list.data && posts.length === 0 && (
        <EmptyState title="No Instagram posts" text="Add posts to show them on the website." icon={<Instagram size={22} aria-hidden="true" />} />
      )}
      {posts.length > 0 && (
        <ul className={cx('grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4', reordering && 'opacity-70')}>
          {posts.map((p, i) => {
            const dp = drag.itemProps(i);
            return (
              <li key={p._id} {...dp} className={cx('rounded-xl border border-(--admin-line)/30 bg-(--admin-raised) overflow-hidden flex flex-col', i >= 6 && 'opacity-60', dp.className)}>
                <div className="relative aspect-square bg-(--admin-hover)">
                  {p.image ? <img src={mediaUrl(p.image, { width: 400 })} alt={p.alt || 'Instagram post'} className="h-full w-full object-cover" loading="lazy" /> : null}
                  <span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-xs text-white">#{i + 1}</span>
                  {i >= 6 && <span className="absolute right-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-xs text-white">Not shown</span>}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <p className="line-clamp-2 text-xs text-(--admin-body)">{p.alt || 'No description'}</p>
                  <div className="mt-auto flex items-center justify-between gap-1">
                    <ReorderButtons index={i} count={posts.length} onMove={(f, t) => void move(f, t)} label={`post ${i + 1}`} disabled={reordering} />
                    <div className="flex">
                      <a href={p.url} target="_blank" rel="noopener noreferrer" className={iconBtnAccent} aria-label={`Open post ${i + 1} on Instagram`} title="Open on Instagram">
                        <ExternalLink size={15} aria-hidden="true" />
                      </a>
                      <button type="button" className={iconBtnAccent} onClick={() => setEditing(p)} aria-label={`Edit post ${i + 1}`} title="Edit">
                        <Edit2 size={15} aria-hidden="true" />
                      </button>
                      <button type="button" className={iconBtnDanger} onClick={() => void remove(p)} aria-label={`Delete post ${i + 1}`} title="Delete">
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && (
        <InstagramModal
          item={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await list.reload();
          }}
        />
      )}
    </>
  );
}

function InstagramModal({ item, onClose, onSaved }: { item: InstagramPost | null; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const toast = useToast();
  const confirm = useConfirm();
  const start = { url: item?.url ?? '', image: item?.image ?? '', alt: item?.alt ?? '' };
  const [form, setForm] = useState(start);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const dirty = !sameJson(form, start);
  useUnsavedChanges(dirty);

  const close = async () => {
    if (dirty && !(await confirm({ title: 'Discard changes?', message: 'Your changes to this post have not been saved.', confirmLabel: 'Discard', tone: 'danger' }))) return;
    onClose();
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!IG_URL.test(form.url.trim())) errs.url = 'Paste the full post link, starting with https://www.instagram.com/';
    if (!form.image) errs.image = 'Upload the post picture.';
    if (form.alt.trim().length > LIMITS.alt) errs.alt = `Keep it to ${LIMITS.alt} characters.`;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const body = { url: form.url.trim(), image: form.image, alt: form.alt.trim() };
      if (item) await adminApi.instagram.update(item._id, body);
      else await adminApi.instagram.create(body);
      toast.success(item ? 'Post updated.' : 'Post added.');
      setForm(start);
      await onSaved();
    } catch (err) {
      toast.error(errorMessage(err, 'Could not save the post. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={() => void close()} title={item ? 'Edit Instagram post' : 'Add Instagram post'}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <TextInput id="ig-url" label="Post link" required type="url" value={form.url} onChange={(v) => setForm({ ...form, url: v })} error={errors.url} placeholder="https://www.instagram.com/p/…" hint="Open the post on Instagram, tap Share → Copy link, and paste it here." />
        <div>
          <ImageUploader label="Post picture" value={form.image} savedValue={item?.image ?? ''} onChange={(url) => setForm({ ...form, image: url })} spec={{ width: 1080, height: 1080, ratio: '1:1', cropped: true }} fit="cover" previewClass="max-h-48 aspect-square" onBusyChange={setUploading} />
          {errors.image && <p className="mt-1 text-xs text-(--admin-danger)">{errors.image}</p>}
        </div>
        <TextArea id="ig-alt" label="Picture description (alt text)" rows={2} value={form.alt} onChange={(v) => setForm({ ...form, alt: v })} limit={LIMITS.alt} error={errors.alt} hint="Describe the picture for people who can't see it." />
        <div className="flex justify-end gap-2">
          <button type="button" className={btnSecondary} onClick={() => void close()}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={saving || uploading}>
            {saving && <Spinner size={16} />} {item ? 'Update post' : 'Add post'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ======================================================================== */
/* Video gallery (site.galleries.videos via PUT /page-content/site)         */
/* ======================================================================== */

type VideoItem = { src: string; poster: string; alt: string; caption: string };

function toVideo(g: GalleryItem): VideoItem {
  return { src: g.src ?? '', poster: g.poster ?? '', alt: g.alt ?? '', caption: g.caption ?? '' };
}

function VideoGalleryPanel() {
  const toast = useToast();
  const site = useApi((signal) => adminApi.pageContent.get('site', signal) as Promise<SiteSection>, []);
  const saved = useMemo(() => (site.data?.galleries?.videos ?? []).filter((g) => g && (g.type === 'video' || !g.type)).map(toVideo), [site.data]);
  const [items, setItems] = useState<VideoItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => setItems(saved), [saved]);
  const dirty = !sameJson(items, saved);
  useUnsavedChanges(dirty);

  const update = (i: number, patch: Partial<VideoItem>) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  async function save() {
    const errs: Record<string, string> = {};
    items.forEach((v, i) => {
      if (!/^(https:\/\/|\/)\S+$/.test(v.src.trim())) errs[`${i}.src`] = 'Enter a video link starting with https:// (for example a YouTube or Google Drive link).';
      if (!v.alt.trim()) errs[`${i}.alt`] = 'Describe the video.';
    });
    setErrors(errs);
    if (Object.keys(errs).length || !site.data) return;
    setSaving(true);
    try {
      const d = site.data;
      const body: PageContentInput = {
        images: d.images ?? {},
        galleries: { ...(d.galleries ?? {}), videos: items.map((v) => ({ type: 'video', src: v.src.trim(), poster: v.poster || undefined, alt: v.alt.trim(), caption: v.caption.trim() || undefined })) },
        text: d.text ?? {},
        offerText: d.offerText ?? {},
        ...(d.contact ? { contact: d.contact } : {}),
      };
      const res = (await adminApi.pageContent.update('site', body)) as SiteSection;
      site.setData(res && typeof res === 'object' && 'galleries' in res ? res : { ...d, galleries: body.galleries });
      toast.success('Video gallery saved.');
    } catch (e) {
      toast.error(errorMessage(e, 'The video gallery could not be saved. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  if (site.loading && !site.data) return <LoadingCards label="Loading the video gallery" />;
  if (site.error && !site.data) return <ErrorState title="Unable to load the video gallery." message={site.error} onRetry={site.reload} />;

  return (
    <Card>
      <CardTitle
        description="Videos for the video gallery (stored with the Site-wide page content). Paste a video link and add a cover picture."
        actions={
          <button type="button" className={btnSecondary} onClick={() => setItems((xs) => [...xs, { src: '', poster: '', alt: '', caption: '' }])} disabled={items.length >= 12}>
            <Plus size={16} aria-hidden="true" /> Add video
          </button>
        }
      >
        Video gallery
      </CardTitle>
      {items.length === 0 && <EmptyState title="No videos yet" text="Add a video to start the gallery." icon={<Video size={22} aria-hidden="true" />} />}
      <ol className="space-y-4">
        {items.map((v, i) => (
          <li key={i} className="rounded-xl border border-(--admin-line)/40 bg-(--admin-surface) p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-(--admin-fg)">Video {i + 1}</p>
              <div className="flex items-center">
                <ReorderButtons index={i} count={items.length} onMove={(f, t) => setItems((xs) => moveItem(xs, f, t))} label={`video ${i + 1}`} />
                <button type="button" className={iconBtnDanger} onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))} aria-label={`Remove video ${i + 1}`}>
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-4">
                <TextInput label="Video link" required value={v.src} onChange={(x) => update(i, { src: x })} error={errors[`${i}.src`]} placeholder="https://…" />
                <TextInput label="Description (alt text)" required value={v.alt} onChange={(x) => update(i, { alt: x })} limit={LIMITS.alt} error={errors[`${i}.alt`]} />
                <TextInput label="Caption" optional value={v.caption} onChange={(x) => update(i, { caption: x })} limit={LIMITS.caption} />
              </div>
              <ImageUploader label="Cover picture (poster)" value={v.poster} onChange={(url) => update(i, { poster: url })} spec={{ width: 1280, height: 720, ratio: '16:9', cropped: true }} removable fit="cover" previewClass="max-h-40" />
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-(--admin-line)/40 pt-4">
        <span className="text-xs text-(--admin-subtle)" role="status">
          {dirty ? 'Unsaved changes' : 'No unsaved changes'}
        </span>
        {dirty && (
          <button type="button" className={btnSecondary} onClick={() => setItems(saved)}>
            Discard
          </button>
        )}
        <button type="button" className={btnPrimary} onClick={() => void save()} disabled={!dirty || saving}>
          {saving && <Spinner size={16} />} Save video gallery
        </button>
      </div>
    </Card>
  );
}
