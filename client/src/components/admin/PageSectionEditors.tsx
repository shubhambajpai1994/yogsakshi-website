/**
 * Editors used by the Pages screen: schema-driven text sections (fields,
 * cards, story, facts, list, terms sections), image slots, photo sets,
 * contact details and the Google snippet preview.
 */
import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, Plus, Trash2, Upload } from 'lucide-react';
import type { CmsFieldsSection, CmsSection, CmsStructuredSection } from '@shared/cms';
import type { CmsCardsValue, CmsFactsValue, CmsListValue, CmsStoryValue, CmsTermsSectionsValue, ContactInfo, SectionText } from '@shared/types';
import { mediaUrl } from '@/lib/asset';
import { adminApi } from '@/lib/adminApi';
import { formatPhoneDisplay } from '@/hooks/useSiteContent';
import RenderMarks from '@/components/RenderMarks';
import { TextArea, TextInput, Spinner } from './ui';
import { btnSecondary, cx, errorTextCls, iconBtnDanger, inputCls } from './styles';
import { ReorderButtons, moveItem } from './Reorder';
import { ACCEPTED_IMAGE_TYPES, imageBlockers, imageSizeWarnings, prepareImage, type ImageSpec } from './imageTools';
import { uploadErrorMessage } from './ImageUploader';
import type { Errors } from './cmsForm';

export const MARKS_HINT = 'Use **double stars** for bold and *single stars* for italic.';

/** Long fields get a textarea. */
const isLong = (limit: number | null | undefined) => (limit ?? 0) > 80;

function SmartField({
  id,
  label,
  value,
  onChange,
  limit,
  required,
  error,
  marks,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  limit?: number | null;
  required?: boolean;
  error?: string;
  marks?: boolean;
  placeholder?: string;
}) {
  const hint = marks ? (
    <>
      {MARKS_HINT}
      {MARKS_PREVIEW_RE.test(value) && (
        <span className="mt-1 block rounded bg-(--admin-surface) px-2 py-1 text-(--admin-body)">
          Shows as: <RenderMarks text={value} />
        </span>
      )}
    </>
  ) : undefined;
  const common = { id, label, value, onChange, limit: limit ?? undefined, required, error, hint, placeholder };
  return isLong(limit) ? <TextArea {...common} rows={limit && limit > 250 ? 4 : 2} /> : <TextInput {...common} />;
}
const MARKS_PREVIEW_RE = /\*/;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ------------------------------------------------------------------------ */
/* Fields section                                                            */
/* ------------------------------------------------------------------------ */

export function FieldsSectionEditor({
  section,
  values,
  offerValues,
  onChange,
  onOfferChange,
  errors,
  offerState,
}: {
  section: CmsFieldsSection;
  values: Record<string, string>;
  offerValues?: Record<string, string>;
  onChange: (fid: string, v: string) => void;
  onOfferChange: (fid: string, v: string) => void;
  errors: Errors;
  offerState: 'on' | 'off' | 'unknown';
}) {
  const offerFields = section.fields.filter((f) => f[4]?.offer);
  const [offerOpen, setOfferOpen] = useState(() => offerFields.some(([fid]) => Boolean(offerValues?.[fid])));
  const hasOptional = section.fields.some((f) => !f[3]);
  return (
    <div className="space-y-4">
      {hasOptional && <p className="text-xs text-(--admin-subtle)">Fields marked (optional) can be left as they are; an empty box shows the original wording.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {section.fields.map(([fid, label, limit, required, flags]) => (
          <div key={fid} className={cx(isLong(limit) && 'md:col-span-2')}>
            <SmartField
              id={`${section.page}-${section.id}-${fid}`}
              label={cap(label) + (required ? '' : ' (optional)')}
              value={values[fid] ?? ''}
              onChange={(v) => onChange(fid, v)}
              limit={limit}
              required={required}
              marks={flags?.marks}
              error={errors[`${section.id}.${fid}`]}
              placeholder={section.default[fid]}
            />
          </div>
        ))}
      </div>
      {offerFields.length > 0 && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium text-(--admin-warning) cursor-pointer"
            aria-expanded={offerOpen}
            onClick={() => setOfferOpen((o) => !o)}
          >
            While an offer is on (optional)
            <ChevronDown size={16} aria-hidden="true" className={cx('transition-transform', offerOpen && 'rotate-180')} />
          </button>
          {offerOpen && (
            <div className="space-y-4 border-t border-amber-500/20 p-4">
              <p className="text-xs text-(--admin-muted)">
                {offerState === 'on'
                  ? 'The offer is on right now, so visitors see these versions.'
                  : offerState === 'off'
                    ? 'The offer is off right now. These versions show only while it is switched on in Pricing & Offers.'
                    : 'Could not check whether the offer is on. These versions show only while it is switched on in Pricing & Offers.'}{' '}
                Leave a field empty to show the normal text while the offer is on.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                {offerFields.map(([fid, label, limit, , flags]) => (
                  <div key={fid} className={cx(isLong(limit) && 'md:col-span-2')}>
                    <SmartField
                      id={`${section.page}-${section.id}-offer-${fid}`}
                      label={`Offer ${label}`}
                      value={offerValues?.[fid] ?? ''}
                      onChange={(v) => onOfferChange(fid, v)}
                      limit={limit}
                      marks={flags?.marks}
                      error={errors[`${section.id}.offer.${fid}`]}
                      placeholder={values[fid]}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Structured sections                                                       */
/* ------------------------------------------------------------------------ */

function ItemControls({ index, count, min, onMove, onRemove, label }: { index: number; count: number; min: number; onMove: (a: number, b: number) => void; onRemove: () => void; label: string }) {
  return (
    <div className="flex items-center">
      <ReorderButtons index={index} count={count} onMove={onMove} label={label} />
      <button type="button" className={iconBtnDanger} onClick={onRemove} disabled={count <= min} aria-label={`Remove ${label}`} title="Remove">
        <Trash2 size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

function AddButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" className={cx(btnSecondary, 'py-1.5')} onClick={onClick} disabled={disabled}>
      <Plus size={15} aria-hidden="true" /> {children}
    </button>
  );
}

export function StructuredEditor({ section, value, onChange, errors }: { section: CmsStructuredSection; value: SectionText; onChange: (v: SectionText) => void; errors: Errors }) {
  const lim = section.limits ?? {};
  const p = section.id;
  const base = `${section.page}-${section.id}`;
  const minI = lim.minItems ?? 0;
  const maxI = lim.maxItems ?? 50;
  const fixed = minI === maxI;
  const itemsErr = errors[`${p}.items`];

  if (section.type === 'cards') {
    const v = value as CmsCardsValue;
    const items = v.items ?? [];
    const set = (items2: CmsCardsValue['items']) => onChange({ items: items2 });
    return (
      <div className="space-y-3">
        <p className="text-xs text-(--admin-subtle)">
          {fixed ? `A title and a text for each of the ${minI} cards, in page order.` : `A title and a text for each card, ${minI} to ${maxI} cards.`} {MARKS_HINT}
          {lim.totalTitle ? ` All titles together: up to ${lim.totalTitle} characters (now ${items.reduce((n, i) => n + (i.title ?? '').length, 0)}).` : ''}
        </p>
        {items.map((it, i) => (
          <div key={i} className="rounded-lg border border-(--admin-line)/50 bg-(--admin-surface) p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-medium text-(--admin-muted)">Card {i + 1}</p>
              <ItemControls index={i} count={items.length} min={minI} onMove={(a, b) => set(moveItem(items, a, b))} onRemove={() => set(items.filter((_, j) => j !== i))} label={`card ${i + 1}`} />
            </div>
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <SmartField id={`${base}-card-${i}-title`} label={`Card ${i + 1} title`} value={it.title} onChange={(t) => set(items.map((x, j) => (j === i ? { ...x, title: t } : x)))} limit={lim.title} required error={errors[`${p}.items.${i}.title`]} />
              <SmartField id={`${base}-card-${i}-text`} label={`Card ${i + 1} text`} value={it.text} onChange={(t) => set(items.map((x, j) => (j === i ? { ...x, text: t } : x)))} limit={lim.text} required error={errors[`${p}.items.${i}.text`]} />
            </div>
          </div>
        ))}
        {itemsErr && <p className={errorTextCls}>{itemsErr}</p>}
        {!fixed && (
          <AddButton onClick={() => set([...items, { title: '', text: '' }])} disabled={items.length >= maxI}>
            Add card
          </AddButton>
        )}
      </div>
    );
  }

  if (section.type === 'facts') {
    const items = (value as CmsFactsValue).items ?? [];
    const set = (items2: CmsFactsValue['items']) => onChange({ items: items2 });
    return (
      <div className="space-y-3">
        <p className="text-xs text-(--admin-subtle)">Label and value pairs{fixed ? ` (exactly ${minI})` : `, ${minI} to ${maxI}`}.</p>
        {items.map((it, i) => (
          <div key={i} className="grid gap-3 rounded-lg border border-(--admin-line)/50 bg-(--admin-surface) p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-start">
            <SmartField id={`${base}-fact-${i}-value`} label={`Fact ${i + 1} value`} value={it.value} onChange={(t) => set(items.map((x, j) => (j === i ? { ...x, value: t } : x)))} limit={lim.value} required error={errors[`${p}.items.${i}.value`]} />
            <SmartField id={`${base}-fact-${i}-label`} label={`Fact ${i + 1} label`} value={it.label} onChange={(t) => set(items.map((x, j) => (j === i ? { ...x, label: t } : x)))} limit={lim.label} required error={errors[`${p}.items.${i}.label`]} />
            <div className="md:mt-6">
              <ItemControls index={i} count={items.length} min={minI} onMove={(a, b) => set(moveItem(items, a, b))} onRemove={() => set(items.filter((_, j) => j !== i))} label={`fact ${i + 1}`} />
            </div>
          </div>
        ))}
        {itemsErr && <p className={errorTextCls}>{itemsErr}</p>}
        {!fixed && (
          <AddButton onClick={() => set([...items, { value: '', label: '' }])} disabled={items.length >= maxI}>
            Add fact
          </AddButton>
        )}
      </div>
    );
  }

  if (section.type === 'story') {
    const v = value as CmsStoryValue;
    const paras = v.paragraphs ?? [];
    const minP = lim.minParagraphs ?? 1;
    const maxP = lim.maxParagraphs ?? 10;
    return (
      <div className="space-y-3">
        <p className="text-xs text-(--admin-subtle)">The story paragraphs and the quote. The page adds the quotation marks. {MARKS_HINT}</p>
        {lim.greeting !== null && lim.greeting !== undefined && (
          <SmartField id={`${base}-greeting`} label="Greeting (optional)" value={v.greeting ?? ''} onChange={(t) => onChange({ ...v, greeting: t })} limit={lim.greeting} error={errors[`${p}.greeting`]} />
        )}
        {paras.map((t, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <SmartField id={`${base}-paragraph-${i}`} label={`Paragraph ${i + 1}`} value={t} onChange={(x) => onChange({ ...v, paragraphs: paras.map((y, j) => (j === i ? x : y)) })} limit={lim.paragraph} required marks error={errors[`${p}.paragraphs.${i}`]} />
            </div>
            <div className="mt-6">
              <ItemControls index={i} count={paras.length} min={minP} onMove={(a, b) => onChange({ ...v, paragraphs: moveItem(paras, a, b) })} onRemove={() => onChange({ ...v, paragraphs: paras.filter((_, j) => j !== i) })} label={`paragraph ${i + 1}`} />
            </div>
          </div>
        ))}
        {errors[`${p}.paragraphs`] && <p className={errorTextCls}>{errors[`${p}.paragraphs`]}</p>}
        <AddButton onClick={() => onChange({ ...v, paragraphs: [...paras, ''] })} disabled={paras.length >= maxP}>
          Add paragraph
        </AddButton>
        {lim.quote !== null && lim.quote !== undefined && (
          <SmartField id={`${base}-quote`} label="Quote (optional)" value={v.quote ?? ''} onChange={(t) => onChange({ ...v, quote: t })} limit={lim.quote} marks error={errors[`${p}.quote`]} />
        )}
      </div>
    );
  }

  if (section.type === 'list') {
    const v = value as CmsListValue;
    const items = v.items ?? [];
    return (
      <div className="space-y-3">
        <p className="text-xs text-(--admin-subtle)">
          {lim.heading !== null || lim.intro !== null ? 'A heading, an optional intro line and the list items.' : 'The list items.'} {MARKS_HINT}
        </p>
        {lim.heading !== null && lim.heading !== undefined && (
          <SmartField id={`${base}-heading`} label={`${section.label} heading`} value={v.heading ?? ''} onChange={(t) => onChange({ ...v, heading: t })} limit={lim.heading} error={errors[`${p}.heading`]} />
        )}
        {lim.intro !== null && lim.intro !== undefined && (
          <SmartField id={`${base}-intro`} label={`${section.label} intro (optional)`} value={v.intro ?? ''} onChange={(t) => onChange({ ...v, intro: t })} limit={lim.intro} error={errors[`${p}.intro`]} />
        )}
        {items.map((t, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <SmartField id={`${base}-item-${i}`} label={`Item ${i + 1}`} value={t} onChange={(x) => onChange({ ...v, items: items.map((y, j) => (j === i ? x : y)) })} limit={lim.item} required error={errors[`${p}.items.${i}`]} />
            </div>
            <div className="mt-6">
              <ItemControls index={i} count={items.length} min={minI} onMove={(a, b) => onChange({ ...v, items: moveItem(items, a, b) })} onRemove={() => onChange({ ...v, items: items.filter((_, j) => j !== i) })} label={`item ${i + 1}`} />
            </div>
          </div>
        ))}
        {itemsErr && <p className={errorTextCls}>{itemsErr}</p>}
        <AddButton onClick={() => onChange({ ...v, items: [...items, ''] })} disabled={items.length >= maxI}>
          Add item
        </AddButton>
      </div>
    );
  }

  // terms sections
  const items = (value as CmsTermsSectionsValue).items ?? [];
  const set = (items2: CmsTermsSectionsValue['items']) => onChange({ items: items2 });
  const maxPoints = lim.maxPoints ?? 10;
  return (
    <div className="space-y-4">
      <p className="text-xs text-(--admin-subtle)">
        {lim.count} sections in page order. The icon is an emoji shown beside the heading; leave it empty to hide it. {MARKS_HINT}
      </p>
      {items.map((it, i) => (
        <fieldset key={i} className="rounded-lg border border-(--admin-line)/50 bg-(--admin-surface) p-3 space-y-3">
          <legend className="px-1 text-xs font-medium text-(--admin-muted)">Section {i + 1}</legend>
          <div className="grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
            <SmartField id={`${base}-${i}-icon`} label="Icon" value={it.icon ?? ''} onChange={(t) => set(items.map((x, j) => (j === i ? { ...x, icon: t } : x)))} limit={lim.icon} error={errors[`${p}.items.${i}.icon`]} />
            <SmartField id={`${base}-${i}-heading`} label="Heading" value={it.heading} onChange={(t) => set(items.map((x, j) => (j === i ? { ...x, heading: t } : x)))} limit={lim.heading} required error={errors[`${p}.items.${i}.heading`]} />
          </div>
          <SmartField id={`${base}-${i}-paragraph`} label="Paragraph (optional)" value={it.paragraph ?? ''} onChange={(t) => set(items.map((x, j) => (j === i ? { ...x, paragraph: t } : x)))} limit={lim.paragraph} error={errors[`${p}.items.${i}.paragraph`]} />
          <div className="space-y-2">
            {(it.points ?? []).map((pt, k) => (
              <div key={k} className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <SmartField
                    id={`${base}-${i}-point-${k}`}
                    label={`Point ${k + 1}`}
                    value={pt}
                    onChange={(t) => set(items.map((x, j) => (j === i ? { ...x, points: x.points.map((y, z) => (z === k ? t : y)) } : x)))}
                    limit={lim.point}
                    required
                    error={errors[`${p}.items.${i}.points.${k}`]}
                  />
                </div>
                <div className="mt-6">
                  <ItemControls
                    index={k}
                    count={it.points.length}
                    min={0}
                    onMove={(a, b) => set(items.map((x, j) => (j === i ? { ...x, points: moveItem(x.points, a, b) } : x)))}
                    onRemove={() => set(items.map((x, j) => (j === i ? { ...x, points: x.points.filter((_, z) => z !== k) } : x)))}
                    label={`point ${k + 1} in section ${i + 1}`}
                  />
                </div>
              </div>
            ))}
            {errors[`${p}.items.${i}.points`] && <p className={errorTextCls}>{errors[`${p}.items.${i}.points`]}</p>}
            <AddButton onClick={() => set(items.map((x, j) => (j === i ? { ...x, points: [...(x.points ?? []), ''] } : x)))} disabled={(it.points ?? []).length >= maxPoints}>
              Add point to section {i + 1}
            </AddButton>
          </div>
        </fieldset>
      ))}
      {itemsErr && <p className={errorTextCls}>{itemsErr}</p>}
    </div>
  );
}

export function SectionEditor(props: {
  section: CmsSection;
  fields?: Record<string, string>;
  offer?: Record<string, string>;
  structured?: SectionText;
  onFields: (fid: string, v: string) => void;
  onOffer: (fid: string, v: string) => void;
  onStructured: (v: SectionText) => void;
  errors: Errors;
  offerState: 'on' | 'off' | 'unknown';
}) {
  const { section } = props;
  if (section.type === 'fields') {
    return <FieldsSectionEditor section={section} values={props.fields ?? {}} offerValues={props.offer} onChange={props.onFields} onOfferChange={props.onOffer} errors={props.errors} offerState={props.offerState} />;
  }
  return <StructuredEditor section={section} value={props.structured ?? (section.default as SectionText)} onChange={props.onStructured} errors={props.errors} />;
}

/* ------------------------------------------------------------------------ */
/* Photo set (gallery / classes slides)                                      */
/* ------------------------------------------------------------------------ */

export interface PhotoItem {
  src: string;
  alt: string;
  fileId?: string;
}

export function PhotoSetEditor({
  id,
  label,
  note,
  items,
  savedItems,
  defaults,
  min,
  max,
  spec,
  onChange,
  errors,
  onBusyChange,
}: {
  id: string;
  label: string;
  note: string;
  items: PhotoItem[];
  savedItems: PhotoItem[];
  defaults: PhotoItem[];
  min: number;
  max: number;
  spec: ImageSpec;
  onChange: (items: PhotoItem[]) => void;
  errors: Errors;
  onBusyChange?: (b: boolean) => void;
}) {
  const inputId = useId();
  const [busy, setBusy] = useState<number | 'new' | null>(null);
  const [warn, setWarn] = useState<Record<string, string[]>>({});
  const [err, setErr] = useState<string | null>(null);
  const isDefault = (src: string) => defaults.some((d) => d.src === src);
  const isSaved = (src: string) => savedItems.some((d) => d.src === src);

  async function upload(file: File | undefined, index: number | 'new') {
    if (!file) return;
    setErr(null);
    setBusy(index);
    onBusyChange?.(true);
    try {
      const prepared = await prepareImage(file);
      const blockers = imageBlockers(prepared, spec);
      if (blockers.length) throw new Error(`${blockers.join(' ')} Choose another image.`);
      const res = await adminApi.uploads.image(prepared.file);
      setWarn((w) => ({ ...w, [res.url]: imageSizeWarnings({ width: prepared.originalWidth, height: prepared.originalHeight }, spec) }));
      if (index === 'new') onChange([...items, { src: res.url, alt: '', fileId: res.fileId }]);
      else onChange(items.map((x, i) => (i === index ? { ...x, src: res.url, fileId: res.fileId } : x)));
    } catch (e) {
      setErr(uploadErrorMessage(e));
    } finally {
      setBusy(null);
      onBusyChange?.(false);
    }
  }

  const unusedDefaults = defaults.filter((d) => !items.some((x) => x.src === d.src));
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-(--admin-body)">
          {label} ({items.length})
        </p>
        <button type="button" className="text-xs text-(--admin-accent-soft) hover:underline cursor-pointer" onClick={() => onChange(defaults.map((d) => ({ ...d })))}>
          Reset all photos to original
        </button>
      </div>
      <p className="mt-0.5 text-xs text-(--admin-subtle)">
        {min === max ? `Exactly ${min} photos` : `${min} to ${max} photos`} · Recommended {spec.width} × {spec.height}px ({spec.ratio}), cropped to fill the frame · JPG, PNG or WebP
      </p>
      <p className="text-xs text-(--admin-subtle)">{note}</p>
      <ol className="mt-3 space-y-3">
        {items.map((it, i) => (
          <li key={`${it.src}-${i}`} className="grid gap-3 rounded-lg border border-(--admin-line)/50 bg-(--admin-surface) p-3 sm:grid-cols-[9rem_minmax(0,1fr)_auto]">
            <div className="aspect-[3/2] overflow-hidden rounded-md bg-(--admin-hover)">{it.src && <img src={mediaUrl(it.src, { width: 300 })} alt="" className="h-full w-full object-cover" loading="lazy" />}</div>
            <div className="min-w-0 space-y-2">
              <p className="text-xs text-(--admin-subtle)">
                Photo {i + 1} · {isDefault(it.src) ? `Original photo ${defaults.findIndex((d) => d.src === it.src) + 1}` : isSaved(it.src) ? 'Your uploaded photo' : 'New photo, not saved yet'}
              </p>
              <TextInput
                id={`${id}-${i}-alt`}
                label="Describe the photo"
                value={it.alt}
                onChange={(v) => onChange(items.map((x, j) => (j === i ? { ...x, alt: v } : x)))}
                limit={200}
                required
                error={errors[`slot.${id}.${i}.alt`] ?? errors[`slot.${id}.${i}`]}
                hint="Describe the photo for people who can't see it."
              />
              {(warn[it.src] ?? []).map((w) => (
                <p key={w} className="text-xs text-(--admin-warning)">
                  {w}
                </p>
              ))}
              <label className={cx(btnSecondary, 'py-1.5 cursor-pointer')}>
                {busy === i ? <Spinner size={14} /> : <Upload size={14} aria-hidden="true" />} Replace photo
                <input type="file" accept={ACCEPTED_IMAGE_TYPES} className="sr-only" disabled={busy !== null} onChange={(e) => void upload(e.target.files?.[0], i)} />
              </label>
            </div>
            <ItemControls index={i} count={items.length} min={min} onMove={(a, b) => onChange(moveItem(items, a, b))} onRemove={() => onChange(items.filter((_, j) => j !== i))} label={`photo ${i + 1}`} />
          </li>
        ))}
      </ol>
      {errors[`slot.${id}`] && <p className={errorTextCls}>{errors[`slot.${id}`]}</p>}
      {err && (
        <p role="alert" className={errorTextCls}>
          {err}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label htmlFor={inputId} className={cx(btnSecondary, 'py-1.5 cursor-pointer', (items.length >= max || busy !== null) && 'pointer-events-none opacity-50')}>
          {busy === 'new' ? <Spinner size={14} /> : <Plus size={14} aria-hidden="true" />} Add a photo
        </label>
        <input id={inputId} type="file" accept={ACCEPTED_IMAGE_TYPES} className="sr-only" disabled={items.length >= max || busy !== null} onChange={(e) => void upload(e.target.files?.[0], 'new')} />
        {unusedDefaults.length > 0 && items.length < max && (
          <select
            aria-label={`Add an original photo to ${label}`}
            className={cx(inputCls, 'w-auto py-1.5 cursor-pointer')}
            value=""
            onChange={(e) => {
              const d = defaults.find((x) => x.src === e.target.value);
              if (d) onChange([...items, { ...d }]);
            }}
          >
            <option value="">Add an original photo…</option>
            {unusedDefaults.map((d) => (
              <option key={d.src} value={d.src}>
                Original photo {defaults.indexOf(d) + 1}: {d.alt}
              </option>
            ))}
          </select>
        )}
        {items.length >= max && <span className="text-xs text-(--admin-subtle)">Remove a photo to add another.</span>}
      </div>
      <p className="mt-2 text-xs text-(--admin-subtle)">Photos are shown in this order.</p>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Contact details                                                           */
/* ------------------------------------------------------------------------ */

export function ContactEditor({ value, onChange, errors }: { value: ContactInfo; onChange: (c: ContactInfo) => void; errors: Errors }) {
  const digits = value.phone.replace(/[^\d+]/g, '');
  const set = (patch: Partial<ContactInfo>) => onChange({ ...value, ...patch });
  const setSocial = (k: keyof ContactInfo['socials'], v: string) => onChange({ ...value, socials: { ...value.socials, [k]: v } });
  return (
    <div className="space-y-4">
      <p className="text-sm text-(--admin-muted)">
        Set once and used on every page: the header menu, footer, Contact page, contact section, FAQs, Terms and the customer booking email.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <TextInput
          id="contact-phone"
          label="Phone (calls and WhatsApp)"
          required
          type="tel"
          value={value.phone}
          onChange={(v) => set({ phone: v })}
          error={errors['contact.phone']}
          hint={digits ? `Shown as ${formatPhoneDisplay(value.phone)} · Call link tel:${digits} · WhatsApp link https://wa.me/${digits.replace('+', '')}` : 'Start with + and the country code, for example +917893751525.'}
        />
        <TextInput id="contact-email" label="Public email" required type="email" value={value.email} onChange={(v) => set({ email: v })} error={errors['contact.email']} hint="Shown on the website. Booking and enquiry emails still go to the studio inbox set on the server." />
        <TextInput id="contact-whatsapp" label="WhatsApp number" optional type="tel" value={value.whatsapp ?? ''} onChange={(v) => set({ whatsapp: v })} error={errors['contact.whatsapp']} hint="Only if WhatsApp uses a different number from the phone above." />
        <TextInput id="contact-ig-handle" label="Instagram handle" optional value={value.instagramHandle ?? ''} onChange={(v) => set({ instagramHandle: v })} placeholder="@yog_sakshi" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {(
          [
            ['instagram', 'Instagram link'],
            ['facebook', 'Facebook link'],
            ['youtube', 'YouTube link'],
            ['linkedin', 'LinkedIn link'],
          ] as const
        ).map(([k, label]) => (
          <TextInput key={k} id={`contact-${k}`} label={label} optional type="url" value={value.socials[k]} onChange={(v) => setSocial(k, v)} error={errors[`contact.socials.${k}`]} placeholder="https://" hint={!value.socials[k] ? 'Left empty: this link is hidden on the site.' : undefined} />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Google snippet                                                            */
/* ------------------------------------------------------------------------ */

export function SeoPreview({ title, description, path }: { title: string; description: string; path: string | null }) {
  return (
    <figure className="rounded-lg border border-(--admin-line)/50 bg-white p-4" data-testid="seo-snippet">
      <figcaption className="mb-2 text-xs text-[#5f6368]">How it may look in Google</figcaption>
      <p className="truncate text-xs text-[#202124]">yogsakshi.com{path && path !== '/' ? ` › ${path.slice(1)}` : ''}</p>
      <p className="mt-0.5 truncate text-lg leading-snug text-[#1a0dab]">{title || 'No title'}</p>
      <p className="mt-0.5 line-clamp-2 text-sm text-[#4d5156]">{description || 'No description'}</p>
    </figure>
  );
}
