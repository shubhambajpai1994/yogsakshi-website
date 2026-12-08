/**
 * Blog posts: list, create / edit (cover upload, category, excerpt, plain
 * paragraph content, optional date), preview like the public post, delete.
 */
import { useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, Edit2, ExternalLink, Newspaper, Plus, Trash2 } from 'lucide-react';
import type { BlogPost, BlogPostInput } from '@shared/types';
import { adminApi } from '@/lib/adminApi';
import { withBase } from '@/config';
import { errorMessage } from '@/lib/api';
import { mediaUrl } from '@/lib/asset';
import { useApi } from '@/hooks/useApi';
import { AdminPage, EmptyState, ErrorState, LoadingCards, Modal, Spinner, TextArea, TextInput } from '@/components/admin/ui';
import { useConfirm, useToast, useUnsavedChanges } from '@/components/admin/AdminProviders';
import { btnPrimary, btnSecondary, cx, iconBtnAccent, iconBtnDanger } from '@/components/admin/styles';
import ImageUploader from '@/components/admin/ImageUploader';
import ContentHistoryPanel, { HistoryButton } from '@/components/admin/ContentHistoryPanel';
import { formatDateIST, sameJson } from '@/components/admin/adminFormat';

const LIMITS = { title: 200, author: 80, category: 60, excerpt: 600, content: 40000 };
const CATEGORY_SUGGESTIONS = ['Meditation', 'Pranayama', 'Hatha', 'Ashtanga', 'Wellness', 'Nutrition', 'Lifestyle'];

export default function AdminBlog() {
  const toast = useToast();
  const confirm = useConfirm();
  const list = useApi((signal) => adminApi.blog.list(undefined, signal), []);
  const [editing, setEditing] = useState<BlogPost | 'new' | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const posts = useMemo(() => [...(list.data ?? [])].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')), [list.data]);

  async function remove(p: BlogPost) {
    const ok = await confirm({
      title: 'Delete this blog post?',
      message: (
        <p>
          “{p.title}” will be removed from the website and its link will stop working. This is permanent, but it can be brought back from <em>Undo recent changes</em>.
        </p>
      ),
      confirmLabel: 'Delete post',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApi.blog.remove(p._id);
      list.setData((xs) => xs?.filter((x) => x._id !== p._id));
      toast.success('Blog post deleted.');
    } catch (e) {
      toast.error(errorMessage(e, 'Could not delete the post. Please try again.'));
    }
  }

  return (
    <AdminPage
      title="Blog Posts"
      subtitle="Manage blog articles for the website"
      actions={
        <>
          <HistoryButton onClick={() => setHistoryOpen(true)} />
          <button type="button" className={btnPrimary} onClick={() => setEditing('new')}>
            <Plus size={18} aria-hidden="true" /> Add Post
          </button>
        </>
      }
    >
      <div className="mb-6 flex items-center gap-3 rounded-xl border border-(--admin-line)/30 bg-(--admin-raised) p-4 max-w-md">
        <div className="w-10 h-10 bg-emerald-600/20 rounded-lg flex items-center justify-center">
          <span className="text-(--admin-accent) text-lg font-bold">{posts.length}</span>
        </div>
        <div>
          <p className="text-sm text-(--admin-muted)">Total Blog Posts</p>
          <p className="text-xs text-(--admin-subtle)">Published articles on the website, newest first</p>
        </div>
      </div>

      {list.loading && !list.data && <LoadingCards label="Loading blog posts" />}
      {list.error && <ErrorState title="Unable to load blog posts." message={list.error} onRetry={list.reload} />}
      {list.data && posts.length === 0 && (
        <EmptyState
          title="No blog posts yet"
          text="Create your first article to get started. The Blog menu item appears once there is a post."
          icon={<Newspaper size={22} aria-hidden="true" />}
          action={
            <button type="button" className={btnPrimary} onClick={() => setEditing('new')}>
              Add Post
            </button>
          }
        />
      )}
      {posts.length > 0 && (
        <ul className="space-y-4">
          {posts.map((p) => (
            <li key={p._id} className="flex flex-col sm:flex-row gap-4 rounded-xl border border-(--admin-line)/30 bg-(--admin-raised) p-4">
              <div className="sm:w-48 shrink-0 overflow-hidden rounded-lg bg-(--admin-hover) aspect-[3/2]">
                {p.image && <img src={mediaUrl(p.image, { width: 400 })} alt="" className="h-full w-full object-cover" loading="lazy" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-(--admin-subtle)">
                  <span className="rounded-full bg-emerald-600/15 px-2 py-0.5 text-(--admin-accent)">{p.category || 'Meditation'}</span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={12} aria-hidden="true" /> {formatDateIST(p.createdAt)}
                  </span>
                  <span>By {p.author || 'Sakshi Dubey'}</span>
                </div>
                <h2 className="mt-1.5 text-base font-semibold text-(--admin-fg)">{p.title}</h2>
                <p className="mt-1 text-sm text-(--admin-muted) line-clamp-2">{p.excerpt}</p>
              </div>
              <div className="flex shrink-0 items-start gap-1 sm:flex-col">
                <a href={withBase(`/blog/${p._id}`)} target="_blank" rel="noopener noreferrer" className={iconBtnAccent} aria-label={`Open “${p.title}” on the website`} title="View on website">
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
                <button type="button" className={iconBtnAccent} onClick={() => setEditing(p)} aria-label={`Edit “${p.title}”`} title="Edit">
                  <Edit2 size={15} aria-hidden="true" />
                </button>
                <button type="button" className={iconBtnDanger} onClick={() => void remove(p)} aria-label={`Delete “${p.title}”`} title="Delete">
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <BlogEditor
          post={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await list.reload();
          }}
        />
      )}
      <ContentHistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} entity="blog" title="Blog changes" onRestored={() => list.reload()} />
    </AdminPage>
  );
}

interface BForm {
  title: string;
  author: string;
  category: string;
  excerpt: string;
  content: string;
  image: string;
  imagePublicId: string;
  date: string;
}

const istDay = (iso?: string) => (iso ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(iso)) : '');

function BlogEditor({ post, onClose, onSaved }: { post: BlogPost | null; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const toast = useToast();
  const confirm = useConfirm();
  const start: BForm = useMemo(
    () => ({
      title: post?.title ?? '',
      author: post?.author ?? 'Sakshi Dubey',
      category: post?.category ?? '',
      excerpt: post?.excerpt ?? '',
      content: post?.content ?? '',
      image: post?.image ?? '',
      imagePublicId: post?.imagePublicId ?? '',
      date: istDay(post?.createdAt),
    }),
    [post],
  );
  const [f, setF] = useState<BForm>(start);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const dirty = !sameJson(f, start);
  useUnsavedChanges(dirty);

  const close = async () => {
    if (dirty && !(await confirm({ title: 'Discard changes?', message: 'Your text and chosen image are not saved yet.', confirmLabel: 'Discard', tone: 'danger' }))) return;
    onClose();
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const req = (k: keyof BForm, msg: string) => {
      if (!String(f[k]).trim()) errs[k] = msg;
    };
    req('title', 'Enter a title.');
    req('excerpt', 'Write a short summary for the blog list.');
    req('content', 'Write the article.');
    (['title', 'author', 'category', 'excerpt', 'content'] as const).forEach((k) => {
      if (!errs[k] && f[k].trim().length > LIMITS[k]) errs[k] = `Keep it to ${LIMITS[k].toLocaleString('en-IN')} characters.`;
    });
    if (!post && !f.image) errs.image = 'Choose a cover photo for the new post.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      setTab('write');
      return;
    }
    setSaving(true);
    try {
      const body: BlogPostInput = {
        title: f.title.trim(),
        author: f.author.trim() || 'Sakshi Dubey',
        category: f.category.trim() || 'Meditation',
        excerpt: f.excerpt.trim(),
        content: f.content.replace(/\r\n/g, '\n').trim(),
        image: f.image,
        imagePublicId: f.imagePublicId,
      };
      if (f.date && f.date !== start.date) body.createdAt = new Date(`${f.date}T09:00:00+05:30`).toISOString();
      if (post) await adminApi.blog.update(post._id, body);
      else await adminApi.blog.create(body);
      toast.success(post ? 'Post updated.' : 'Post published. It is live on the website.');
      setF(start);
      await onSaved();
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to save post. Your text and selected image are still here.'));
    } finally {
      setSaving(false);
    }
  }

  const paragraphs = f.content.split('\n').filter((l) => l.trim() !== '');

  return (
    <Modal open onClose={() => void close()} title={post ? 'Edit Blog Post' : 'Create New Post'} size="xl">
      <div role="tablist" aria-label="Editor" className="mb-4 flex gap-2">
        {(['write', 'preview'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cx('rounded-lg px-4 py-2 text-sm font-medium border cursor-pointer', tab === t ? 'bg-emerald-600/15 text-(--admin-accent) border-emerald-500/40' : 'border-(--admin-line) text-(--admin-muted)')}
          >
            {t === 'write' ? 'Write' : 'Preview'}
          </button>
        ))}
      </div>
      <form onSubmit={submit} noValidate aria-busy={saving}>
        <div className={cx('space-y-5', tab !== 'write' && 'hidden')}>
          <TextInput id="blog-title" label="Title" required value={f.title} onChange={(v) => setF({ ...f, title: v })} limit={LIMITS.title} error={errors.title} placeholder="Enter blog title" data-autofocus />
          <div className="grid gap-4 sm:grid-cols-3">
            <TextInput id="blog-author" label="Author" value={f.author} onChange={(v) => setF({ ...f, author: v })} limit={LIMITS.author} error={errors.author} placeholder="Author name" />
            <TextInput id="blog-category" label="Category" list="blog-categories" value={f.category} onChange={(v) => setF({ ...f, category: v })} limit={LIMITS.category} error={errors.category} placeholder="e.g. Ashtanga, Hatha" />
            <TextInput id="blog-date" type="date" label="Date shown" optional value={f.date} onChange={(v) => setF({ ...f, date: v })} hint={post ? 'Changing it moves the post in the list.' : 'Empty: today.'} />
            <datalist id="blog-categories">
              {CATEGORY_SUGGESTIONS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <ImageUploader
              label="Cover image"
              value={f.image}
              savedValue={post?.image ?? ''}
              onChange={(url, meta) => setF({ ...f, image: url, imagePublicId: meta?.fileId ?? '' })}
              spec={{ width: 1600, height: 1067, ratio: '3:2', cropped: true }}
              note="JPEG, PNG or WebP, up to 40 MB. Photos are resized before upload."
              fit="cover"
              previewClass="max-h-56"
              onBusyChange={setUploading}
            />
            {errors.image && <p className="mt-1 text-xs text-(--admin-danger)">{errors.image}</p>}
          </div>
          <TextArea id="blog-excerpt" label="Excerpt (short preview)" required rows={3} value={f.excerpt} onChange={(v) => setF({ ...f, excerpt: v })} limit={LIMITS.excerpt} error={errors.excerpt} placeholder="Brief summary shown on blog listing page" />
          <TextArea
            id="blog-content"
            label="Content"
            required
            rows={14}
            value={f.content}
            onChange={(v) => setF({ ...f, content: v })}
            limit={LIMITS.content}
            error={errors.content}
            placeholder="Write your full blog content here. Press Enter for new paragraphs."
            hint="Each line break will automatically become a new paragraph on the website. Plain text only."
          />
        </div>
        {tab === 'preview' && (
          <article className="rounded-xl bg-white p-5 text-[#3E4939]">
            {f.image && <img src={mediaUrl(f.image, { width: 1200 })} alt="" className="mb-5 h-56 w-full rounded-lg object-cover" />}
            <p className="text-xs uppercase tracking-[0.15em] text-[#B8A47E]">
              {f.category || 'Meditation'} · {f.date ? formatDateIST(f.date) : formatDateIST(new Date().toISOString())} · By {f.author || 'Sakshi Dubey'}
            </p>
            <h1 className="mt-2 font-family-edensor text-3xl">{f.title || 'Post title'}</h1>
            <p className="mt-3 text-[15px] italic text-[#5A6655]">{f.excerpt}</p>
            <div className="mt-4 space-y-4 text-[16px] leading-relaxed text-[#3E4939]">
              {paragraphs.length ? paragraphs.map((p, i) => <p key={i}>{p}</p>) : <p className="text-[#7A8B6E]">The article text appears here.</p>}
            </div>
          </article>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-(--admin-line)/30 pt-4">
          <span className="mr-auto text-xs text-(--admin-subtle)">{paragraphs.length} paragraph{paragraphs.length === 1 ? '' : 's'}</span>
          <button type="button" className={btnSecondary} onClick={() => void close()}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={saving || uploading}>
            {(saving || uploading) && <Spinner size={16} />}
            {uploading ? 'Preparing image...' : saving ? 'Saving post...' : post ? 'Update Post' : 'Publish Post'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
