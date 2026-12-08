/**
 * Pages editor (/admin/pages/:page): schema-driven forms from
 * research/cms-schema.json (labels, char limits, required, offer-time text,
 * marks), image slots, photo sets, hero images, contact details (Site-wide),
 * Google search preview, reset to original, save per section or all, content
 * history with restore, unsaved-draft recovery.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { ChevronDown, ExternalLink, RotateCcw, Save } from 'lucide-react';
import { CONTENT_PAGE_KEYS, type ContentPageKey, type Heroes, type PageContent, type SectionText, type SiteSection } from '@shared/types';
import { adminApi } from '@/lib/adminApi';
import { withBase } from '@/config';
import { errorMessage } from '@/lib/api';
import { useApi } from '@/hooks/useApi';
import { useSiteContent } from '@/hooks/useSiteContent';
import { AdminPage, ErrorState, LoadingCards, Notice, Spinner } from '@/components/admin/ui';
import { useConfirm, useGuardedNavigate, useToast, useUnsavedChanges } from '@/components/admin/AdminProviders';
import { btnLink, btnPrimary, btnSecondary, cx } from '@/components/admin/styles';
import ImageUploader from '@/components/admin/ImageUploader';
import ContentHistoryPanel, { HistoryButton } from '@/components/admin/ContentHistoryPanel';
import { ContactEditor, PhotoSetEditor, SectionEditor, SeoPreview, type PhotoItem } from '@/components/admin/PageSectionEditors';
import {
  CONTACT_GROUP,
  SEO_GROUP,
  bodyFromForm,
  errorsForGroup,
  formFromBucket,
  groupPart,
  groupsFor,
  heroesChanged,
  mergeGroup,
  sectionDefaults,
  validateContact,
  validateSection,
  validateSlot,
  type Errors,
  type Group,
  type PageForm,
} from '@/components/admin/cmsForm';
import { PAGE_LABELS, PAGE_PATHS, type PageSlot } from '@/components/admin/pageSlots';
import { useSessionDraft } from '@/components/admin/useDraft';
import { sameJson } from '@/components/admin/adminFormat';

const isPageKey = (p: string | undefined): p is ContentPageKey => Boolean(p) && (CONTENT_PAGE_KEYS as readonly string[]).includes(p as string);

export default function AdminPageEditor() {
  const { page: param } = useParams();
  const go = useGuardedNavigate();
  const page: ContentPageKey = isPageKey(param) ? param : 'home';
  useEffect(() => {
    if (!isPageKey(param)) go('/admin/pages/home');
  }, [param, go]);

  return (
    <AdminPage title="Pages" subtitle="Photos, text, Google titles and contact details for each page. Nothing goes live until you save." wide>
      <nav aria-label="Pages" className="mb-6 flex flex-wrap gap-2">
        {CONTENT_PAGE_KEYS.map((p) => (
          <button
            key={p}
            type="button"
            aria-current={p === page ? 'page' : undefined}
            onClick={() => p !== page && go(`/admin/pages/${p}`)}
            className={cx(
              'px-3 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer',
              p === page ? 'bg-emerald-600/15 text-(--admin-accent) border-emerald-500/40' : 'bg-(--admin-surface) text-(--admin-muted) border-(--admin-line) hover:text-(--admin-fg)',
            )}
          >
            {PAGE_LABELS[p]}
          </button>
        ))}
      </nav>
      <PageEditor key={page} page={page} />
    </AdminPage>
  );
}

function PageEditor({ page }: { page: ContentPageKey }) {
  const toast = useToast();
  const confirm = useConfirm();
  const { content, refresh: refreshSite } = useSiteContent();
  const groups = useMemo(() => groupsFor(page), [page]);
  const needsHeroes = groups.some((g) => g.slots.some((s) => s.kind === 'hero' || s.kind === 'heroSlides'));
  const remote = useApi(
    async (signal) => {
      const [bucket, heroes] = await Promise.all([adminApi.pageContent.get(page, signal), needsHeroes ? adminApi.heroes.get(signal) : Promise.resolve(undefined)]);
      return { bucket: bucket as PageContent | SiteSection, heroes: heroes as Heroes | undefined };
    },
    [page],
  );
  const saved = useMemo(() => (remote.data ? formFromBucket(page, remote.data.bucket, remote.data.heroes) : null), [page, remote.data]);
  const savedJson = useMemo(() => (saved ? JSON.stringify(saved) : null), [saved]);
  const [form, setForm] = useState<PageForm | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>(() => ({ [groups[0]?.name ?? '']: true }));
  const [showErrors, setShowErrors] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Load the form once per page (and after a history restore); saves update it explicitly.
  const resetOnLoad = useRef(true);
  useEffect(() => {
    if (saved && resetOnLoad.current) {
      resetOnLoad.current = false;
      setForm(saved);
    }
  }, [saved]);

  const dirty = Boolean(form && saved && !sameJson(form, saved));
  useUnsavedChanges(dirty);
  const { draft, takeDraft, discardDraft } = useSessionDraft<PageForm>(`page:${page}`, form, savedJson, dirty);

  const errors: Errors = useMemo(() => {
    const e: Errors = {};
    if (!form) return e;
    for (const g of groups) {
      for (const s of g.sections) validateSection(s, form, e);
      for (const slot of g.slots) validateSlot(slot, form, e);
      if (g.contact) validateContact(form.contact, e);
    }
    return e;
  }, [form, groups]);

  const offerState: 'on' | 'off' | 'unknown' = content ? (content.offers?.active ? 'on' : 'off') : 'unknown';

  if (remote.loading && !form) return <LoadingCards label={`Loading the ${PAGE_LABELS[page]} page`} count={3} />;
  if (!form || !saved || !remote.data) {
    return <ErrorState title={`Unable to load the ${PAGE_LABELS[page]} page.`} message={remote.error ?? 'Check your connection and try again.'} onRetry={remote.reload} />;
  }

  /* ---------------- mutations ---------------- */
  const update = (fn: (f: PageForm) => PageForm) => setForm((f) => (f ? fn(f) : f));
  const setField = (sid: string, fid: string, v: string) => update((f) => ({ ...f, fields: { ...f.fields, [sid]: { ...f.fields[sid], [fid]: v } } }));
  const setOffer = (sid: string, fid: string, v: string) => update((f) => ({ ...f, offer: { ...f.offer, [sid]: { ...f.offer[sid], [fid]: v } } }));
  const setStructured = (sid: string, v: SectionText) => update((f) => ({ ...f, structured: { ...f.structured, [sid]: v } }));

  async function saveForm(next: PageForm, label: string, groupNames: string[]) {
    if (!remote.data || !saved) return;
    const errs = groupNames.flatMap((n) => errorsForGroup(errors, groups.find((g) => g.name === n)!));
    if (errs.length) {
      setShowErrors((s) => ({ ...s, ...Object.fromEntries(groupNames.map((n) => [n, true])) }));
      setOpen((o) => ({ ...o, ...Object.fromEntries(groupNames.filter((n) => errorsForGroup(errors, groups.find((g) => g.name === n)!).length).map((n) => [n, true])) }));
      toast.error(
        <>
          <p className="font-medium">These changes can't be saved yet:</p>
          <ul className="mt-1 list-disc pl-4">
            {errs.slice(0, 5).map((m) => (
              <li key={m}>{m}</li>
            ))}
            {errs.length > 5 && <li>…and {errs.length - 5} more</li>}
          </ul>
        </>,
      );
      return;
    }
    const pageChanged = !sameJson({ ...next, heroes: undefined }, { ...saved, heroes: undefined });
    const heroesDirty = heroesChanged(saved, next);
    if (!pageChanged && !heroesDirty) return;
    setSaving(label);
    try {
      let bucket = remote.data.bucket;
      let heroes = remote.data.heroes;
      if (pageChanged) {
        const res = await adminApi.pageContent.update(page, bodyFromForm(page, next, remote.data.bucket));
        bucket = (res && typeof res === 'object' && 'text' in res ? res : { ...bucket, ...bodyFromForm(page, next, bucket) }) as PageContent | SiteSection;
      }
      if (heroesDirty && next.heroes) {
        heroes = (await adminApi.heroes.update(next.heroes)) ?? next.heroes;
      }
      remote.setData({ bucket, heroes });
      const newSaved = formFromBucket(page, bucket, heroes);
      const savedGroups = groups.filter((g) => groupNames.includes(g.name));
      setForm((f) => (f && groupNames.length < groups.length ? savedGroups.reduce((acc, g) => mergeGroup(acc, newSaved, g), f) : newSaved));
      setShowErrors({});
      toast.success('Saved. Visitors see the changes the next time they open the website.');
      void refreshSite();
    } catch (e) {
      toast.error(
        <>
          <p>{errorMessage(e, `The ${PAGE_LABELS[page]} page could not be saved. Please try again.`)}</p>
          <p className="text-xs text-(--admin-muted)">Your changes are still here.</p>
        </>,
      );
    } finally {
      setSaving(null);
    }
  }

  const saveGroup = (g: Group) => {
    // Only this group's changes, on top of what is saved now.
    const next = mergeGroup(saved, form, g);
    // Keep the other groups' unsaved edits in the form (they stay dirty).
    void saveForm(next, g.name, [g.name]);
  };
  const saveAll = () => void saveForm(form, 'all', groups.map((g) => g.name));

  async function resetGroup(g: Group) {
    const ok = await confirm({
      title: `Reset “${g.name}” to the original?`,
      message: <p>The text{g.slots.length ? ' and photos' : ''} in this section are filled with the website's original version. Nothing changes on the website until you save.</p>,
      confirmLabel: 'Fill with original',
    });
    if (!ok) return;
    update((f) => {
      const next: PageForm = JSON.parse(JSON.stringify(f));
      for (const s of g.sections) {
        const d = sectionDefaults(s);
        if (d.fields) next.fields[s.id] = d.fields;
        if (d.offer) next.offer[s.id] = d.offer;
        if (d.structured) next.structured[s.id] = d.structured;
      }
      for (const slot of g.slots) {
        if (slot.kind === 'image') next.images[slot.id] = '';
        if (slot.kind === 'gallery') next.galleries[slot.id] = [];
        if (slot.kind === 'hero' && next.heroes) next.heroes[slot.heroKey] = { image: slot.defaultSrc, alt: slot.defaultAlt, custom: false };
        if (slot.kind === 'heroSlides' && next.heroes) next.heroes.classesSlides = slot.defaults.map((x) => ({ ...x }));
      }
      return next;
    });
  }

  const allOpen = groups.every((g) => open[g.name]);
  const path = PAGE_PATHS[page];
  const seoFields = form.fields.seo;

  return (
    <div className="space-y-4">
      {draft && (
        <div role="region" aria-label="Unsaved changes found" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-(--admin-warning-strong)">
          <p className="font-medium">You have unsaved changes from earlier in this tab.</p>
          <p className="mt-1 text-xs text-(--admin-warning)">They were kept when your admin session ended or the page was closed.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={btnPrimary}
              onClick={() => {
                const d = takeDraft();
                if (d) setForm(d);
                toast.info('Your unsaved changes are back. Nothing is live until you save.');
              }}
            >
              Restore your unsaved changes
            </button>
            <button type="button" className={btnSecondary} onClick={discardDraft}>
              Discard them
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={btnLink} onClick={() => setOpen(Object.fromEntries(groups.map((g) => [g.name, !allOpen])))}>
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
          {path && (
            <a href={withBase(path)} target="_blank" rel="noopener noreferrer" className={btnLink}>
              <ExternalLink size={14} aria-hidden="true" /> Open the {PAGE_LABELS[page]} page
            </a>
          )}
        </div>
        <HistoryButton onClick={() => setHistoryOpen(true)} />
      </div>
      {page === 'site' && <Notice tone="blue">The contact section photo appears on Home and About, so it is on the Site-wide tab.</Notice>}

      {groups.map((g) => {
        const gDirty = !sameJson(groupPart(form, g), groupPart(saved, g));
        const gErrors = showErrors[g.name] ? errors : {};
        const errCount = errorsForGroup(errors, g).length;
        const isOpen = Boolean(open[g.name]);
        const headingId = `group-${g.name.replace(/\W+/g, '-')}`;
        return (
          <section key={g.name} aria-labelledby={headingId} className="rounded-xl border border-(--admin-line)/50 bg-(--admin-raised)">
            <h2 id={headingId}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-4 sm:px-5 py-4 text-left cursor-pointer"
                aria-expanded={isOpen}
                onClick={() => setOpen((o) => ({ ...o, [g.name]: !isOpen }))}
              >
                <span className="flex flex-wrap items-center gap-2 text-base font-semibold text-(--admin-fg)">
                  {g.name}
                  {gDirty && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-(--admin-warning)">Unsaved</span>}
                  {gDirty && errCount > 0 && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-medium text-(--admin-danger)">{errCount} to fix</span>}
                </span>
                <ChevronDown size={18} aria-hidden="true" className={cx('shrink-0 text-(--admin-muted) transition-transform', isOpen && 'rotate-180')} />
              </button>
            </h2>
            {isOpen && (
              <div className="space-y-6 border-t border-(--admin-line)/40 px-4 sm:px-5 py-5">
                {g.contact && form.contact && <ContactEditor value={form.contact} onChange={(c) => update((f) => ({ ...f, contact: c }))} errors={gErrors} />}

                {g.slots.length > 0 && (
                  <div className="grid gap-6 lg:grid-cols-2">
                    {g.slots.map((slot) => (
                      <SlotEditor key={slot.id} slot={slot} form={form} saved={saved} update={update} errors={gErrors} onBusy={(b) => setUploading((n) => n + (b ? 1 : -1))} />
                    ))}
                  </div>
                )}

                {g.sections.map((s) => (
                  <div key={s.id} className="rounded-lg border border-(--admin-line)/40 bg-(--admin-bg)/40 p-4">
                    {g.sections.length > 1 || s.label !== g.name ? <h3 className="mb-3 text-sm font-semibold text-(--admin-body)">{s.label}</h3> : null}
                    {s.id === 'seo' && <p className="mb-3 text-xs text-(--admin-subtle)">The title and description Google and link previews show for this page. Keep the title within 60 characters and the description within 160.</p>}
                    <SectionEditor
                      section={s}
                      fields={form.fields[s.id]}
                      offer={form.offer[s.id]}
                      structured={form.structured[s.id]}
                      onFields={(fid, v) => setField(s.id, fid, v)}
                      onOffer={(fid, v) => setOffer(s.id, fid, v)}
                      onStructured={(v) => setStructured(s.id, v)}
                      errors={gErrors}
                      offerState={offerState}
                    />
                    {s.id === 'seo' && seoFields && (
                      <div className="mt-4">
                        <SeoPreview title={seoFields.title ?? ''} description={seoFields.description ?? ''} path={path} />
                      </div>
                    )}
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-(--admin-line)/40 pt-4">
                  <button type="button" className={cx(btnLink, 'mr-auto')} onClick={() => void resetGroup(g)}>
                    <RotateCcw size={14} aria-hidden="true" /> {g.slots.some((s) => s.kind === 'gallery' || s.kind === 'heroSlides') && !g.sections.length ? 'Reset all photos to original' : 'Reset to original'}
                  </button>
                  {gDirty && (
                    <button type="button" className={btnSecondary} onClick={() => update((f) => mergeGroup(f, saved, g))}>
                      Undo changes
                    </button>
                  )}
                  <button type="button" className={btnPrimary} onClick={() => saveGroup(g)} disabled={!gDirty || saving !== null || uploading > 0}>
                    {saving === g.name ? <Spinner size={15} /> : <Save size={15} aria-hidden="true" />} Save {g.name === SEO_GROUP ? 'Google search' : g.name === CONTACT_GROUP ? 'contact details' : 'section'}
                  </button>
                </div>
              </div>
            )}
          </section>
        );
      })}

      <div className="sticky bottom-0 z-20 -mx-4 sm:mx-0 flex flex-wrap items-center justify-end gap-3 border-t sm:border sm:rounded-xl border-(--admin-line)/50 bg-(--admin-surface)/95 backdrop-blur p-4">
        <span className={cx('text-xs mr-auto', dirty ? 'text-(--admin-warning)' : 'text-(--admin-subtle)')} role="status">
          {uploading > 0 ? 'Preparing images...' : dirty ? `Unsaved changes on ${PAGE_LABELS[page]}` : 'No unsaved changes'}
        </span>
        {dirty && (
          <button type="button" className={btnSecondary} onClick={() => setForm(saved)}>
            Discard all changes
          </button>
        )}
        <button type="button" className={btnPrimary} onClick={saveAll} disabled={!dirty || saving !== null || uploading > 0}>
          {saving === 'all' && <Spinner size={16} />}
          {saving === 'all' ? 'Saving...' : 'Save all changes'}
        </button>
      </div>

      <ContentHistoryPanel
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        entity={needsHeroes ? ['page-content', 'heroes'] : 'page-content'}
        entityId={needsHeroes ? undefined : page}
        title={`Undo recent changes · ${PAGE_LABELS[page]}`}
        dirty={dirty}
        onRestored={async () => {
          resetOnLoad.current = true;
          await remote.reload();
          void refreshSite();
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Image slots                                                               */
/* ------------------------------------------------------------------------ */

function SlotEditor({
  slot,
  form,
  saved,
  update,
  errors,
  onBusy,
}: {
  slot: PageSlot;
  form: PageForm;
  saved: PageForm;
  update: (fn: (f: PageForm) => PageForm) => void;
  errors: Errors;
  onBusy: (b: boolean) => void;
}) {
  if (slot.kind === 'image') {
    const value = form.images[slot.id] || slot.defaultSrc;
    return (
      <ImageUploader
        label={slot.label}
        value={value}
        savedValue={saved.images[slot.id] || slot.defaultSrc}
        defaultSrc={slot.defaultSrc}
        onChange={(url) => update((f) => ({ ...f, images: { ...f.images, [slot.id]: url === slot.defaultSrc ? '' : url } }))}
        spec={slot.spec}
        note={slot.note}
        fit={slot.fit === 'cover' ? 'cover' : slot.fit === 'circle' ? 'circle' : 'contain'}
        previewClass="max-h-48"
        onBusyChange={onBusy}
      />
    );
  }
  if (slot.kind === 'hero' && form.heroes && saved.heroes) {
    const h = form.heroes[slot.heroKey];
    const setHero = (patch: Partial<typeof h>) =>
      update((f) => (f.heroes ? { ...f, heroes: { ...f.heroes, [slot.heroKey]: { ...f.heroes[slot.heroKey], ...patch } } } : f));
    return (
      <div className="space-y-3">
        <ImageUploader
          label={slot.label}
          value={h.image || slot.defaultSrc}
          savedValue={saved.heroes[slot.heroKey].image || slot.defaultSrc}
          defaultSrc={slot.defaultSrc}
          onChange={(url, meta) => setHero({ image: url, custom: url !== slot.defaultSrc, publicId: meta?.fileId ?? (url === slot.defaultSrc ? undefined : h.publicId), ...(url === slot.defaultSrc ? { alt: slot.defaultAlt } : {}) })}
          spec={slot.spec}
          note={slot.note}
          previewClass="max-h-56"
          onBusyChange={onBusy}
        />
        <label className="block">
          <span className="block text-xs text-(--admin-muted) mb-1">{slot.label} alt text</span>
          <input
            value={h.alt}
            maxLength={220}
            onChange={(e) => setHero({ alt: e.target.value })}
            className="w-full min-w-0 px-3 py-2.5 bg-(--admin-surface) border border-(--admin-line) rounded-lg text-(--admin-text) text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
            placeholder={slot.defaultAlt}
          />
          {errors[`slot.${slot.id}.alt`] && <span className="mt-1 block text-xs text-(--admin-danger)">{errors[`slot.${slot.id}.alt`]}</span>}
        </label>
      </div>
    );
  }
  if (slot.kind === 'gallery') {
    const items: PhotoItem[] = (form.galleries[slot.id]?.length ? form.galleries[slot.id] : slot.defaults).map((g) => ({ src: g.src, alt: g.alt ?? '', fileId: g.publicId }));
    const savedItems: PhotoItem[] = (saved.galleries[slot.id]?.length ? saved.galleries[slot.id] : slot.defaults).map((g) => ({ src: g.src, alt: g.alt ?? '' }));
    return (
      <div className="lg:col-span-2">
        <PhotoSetEditor
          id={slot.id}
          label={slot.label}
          note={slot.note}
          items={items}
          savedItems={savedItems}
          defaults={slot.defaults.map((d) => ({ src: d.src, alt: d.alt ?? '' }))}
          min={slot.min}
          max={slot.max}
          spec={slot.spec}
          errors={errors}
          onBusyChange={onBusy}
          onChange={(next) => {
            const isDefault = sameJson(
              next.map((n) => ({ src: n.src, alt: n.alt })),
              slot.defaults.map((d) => ({ src: d.src, alt: d.alt ?? '' })),
            );
            update((f) => ({ ...f, galleries: { ...f.galleries, [slot.id]: isDefault ? [] : next.map((n) => ({ src: n.src, alt: n.alt, ...(n.fileId ? { publicId: n.fileId } : {}) })) } }));
          }}
        />
      </div>
    );
  }
  if (slot.kind === 'heroSlides' && form.heroes && saved.heroes) {
    const items: PhotoItem[] = form.heroes.classesSlides.map((h) => ({ src: h.image, alt: h.alt, fileId: h.publicId }));
    return (
      <div className="lg:col-span-2">
        <PhotoSetEditor
          id={slot.id}
          label={slot.label}
          note={slot.note}
          items={items}
          savedItems={saved.heroes.classesSlides.map((h) => ({ src: h.image, alt: h.alt }))}
          defaults={slot.defaults.map((d) => ({ src: d.image, alt: d.alt }))}
          min={slot.min}
          max={slot.max}
          spec={slot.spec}
          errors={errors}
          onBusyChange={onBusy}
          onChange={(next) =>
            update((f) =>
              f.heroes
                ? {
                    ...f,
                    heroes: {
                      ...f.heroes,
                      classesSlides: next.map((n) => ({ image: n.src, alt: n.alt, custom: !slot.defaults.some((d) => d.image === n.src), ...(n.fileId ? { publicId: n.fileId } : {}) })),
                    },
                  }
                : f,
            )
          }
        />
      </div>
    );
  }
  return null;
}
