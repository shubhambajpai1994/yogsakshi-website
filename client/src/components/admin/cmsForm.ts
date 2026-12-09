/**
 * Pages editor model: converts a page bucket (+ heroes) to an editable form,
 * validates it with the same rules as the server (shared/cms.ts limits,
 * backend-gas validatePageInput_) and builds the PUT body (overrides only).
 */
import { cmsSectionsFor, type CmsFieldsSection, type CmsSection, type CmsStructuredSection } from '@shared/cms';
import type {
  CmsCardsValue,
  CmsFactsValue,
  CmsListValue,
  CmsStoryValue,
  CmsTermsSectionsValue,
  ContactInfo,
  ContentPageKey,
  GalleryItem,
  Heroes,
  HeroImage,
  PageContent,
  PageContentInput,
  SectionText,
  SiteSection,
} from '@shared/types';
import { isValidPromoLink } from '@/lib/asset';
import { CLASSES_SLIDE_DEFAULTS, slotsFor, type PageSlot } from './pageSlots';
import { sameJson } from './adminFormat';

export const MARKS_RE = /\*\*[^*\n]+\*\*|(^|[^*])\*[^*\s][^*\n]*\*(?!\*)/;
export const SEO_GROUP = 'Google search';
export const CONTACT_GROUP = 'Contact details';

export interface PageForm {
  fields: Record<string, Record<string, string>>;
  offer: Record<string, Record<string, string>>;
  structured: Record<string, SectionText>;
  /** slot id → URL ('' = built-in image) */
  images: Record<string, string>;
  /** edited gallery keys only (others are preserved from the bucket) */
  galleries: Record<string, GalleryItem[]>;
  contact?: ContactInfo;
  heroes?: Heroes;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export const DEFAULT_HEROES: Heroes = {
  homeHero: { image: '/images/yoga-hero-white.webp', alt: 'Yoga pose', custom: false },
  checkoutHero: { image: '/images/book.webp', alt: 'Yoga class booking', custom: false },
  classesSlides: CLASSES_SLIDE_DEFAULTS,
};

export function emptyContact(): ContactInfo {
  return { phone: '', email: '', socials: { instagram: '', facebook: '', youtube: '', linkedin: '' }, whatsapp: '', instagramHandle: '' };
}

export function formFromBucket(page: ContentPageKey, bucket: PageContent | SiteSection | undefined, heroes: Heroes | undefined): PageForm {
  const b = bucket ?? { images: {}, galleries: {}, text: {} };
  const form: PageForm = { fields: {}, offer: {}, structured: {}, images: {}, galleries: {} };
  for (const s of cmsSectionsFor(page)) {
    const override = b.text?.[s.id];
    if (s.type === 'fields') {
      const vals: Record<string, string> = {};
      const ov = (override && typeof override === 'object' ? override : {}) as Record<string, string>;
      for (const [fid] of s.fields) vals[fid] = typeof ov[fid] === 'string' && ov[fid].trim() ? ov[fid] : (s.default[fid] ?? '');
      form.fields[s.id] = vals;
      const offerFields = s.fields.filter((f) => f[4]?.offer);
      if (offerFields.length) {
        const ot = b.offerText?.[s.id] ?? {};
        form.offer[s.id] = Object.fromEntries(offerFields.map(([fid]) => [fid, typeof ot[fid] === 'string' ? ot[fid] : '']));
      }
    } else {
      form.structured[s.id] = clone(override && typeof override === 'object' ? override : s.default) as SectionText;
    }
  }
  for (const slot of slotsFor(page)) {
    if (slot.kind === 'image') form.images[slot.id] = typeof b.images?.[slot.id] === 'string' ? b.images[slot.id] : '';
    if (slot.kind === 'gallery') form.galleries[slot.id] = clone(b.galleries?.[slot.id] ?? []);
  }
  if (page === 'site') {
    const c = (b as SiteSection).contact;
    form.contact = { ...emptyContact(), ...(c ? clone(c) : {}), socials: { ...emptyContact().socials, ...(c?.socials ?? {}) } };
  }
  if (slotsFor(page).some((s) => s.kind === 'hero' || s.kind === 'heroSlides')) form.heroes = clone(heroes ?? DEFAULT_HEROES);
  return form;
}

/** PUT /page-content/:page body (overrides only; galleries not edited here are preserved). */
export function bodyFromForm(page: ContentPageKey, form: PageForm, bucket: PageContent | SiteSection | undefined): PageContentInput {
  const text: PageContentInput['text'] = {};
  const offerText: NonNullable<PageContentInput['offerText']> = {};
  for (const s of cmsSectionsFor(page)) {
    if (s.type === 'fields') {
      const vals = form.fields[s.id] ?? {};
      const out: Record<string, string> = {};
      for (const [fid] of s.fields) {
        const v = vals[fid] ?? '';
        if (v.trim() && v !== (s.default[fid] ?? '')) out[fid] = v;
      }
      if (Object.keys(out).length) text[s.id] = out;
      const ot = form.offer[s.id];
      if (ot) {
        const o: Record<string, string> = {};
        for (const [fid, v] of Object.entries(ot)) if (v.trim()) o[fid] = v;
        if (Object.keys(o).length) offerText[s.id] = o;
      }
    } else {
      const v = form.structured[s.id];
      if (v && !sameJson(normaliseStructured(s, v), normaliseStructured(s, s.default as SectionText))) text[s.id] = normaliseStructured(s, v);
    }
  }
  const images: Record<string, string> = {};
  // keep image keys we don't manage (future slots)
  for (const [k, v] of Object.entries(bucket?.images ?? {})) if (!slotsFor(page).some((s) => s.id === k)) images[k] = v;
  for (const [k, v] of Object.entries(form.images)) if (v) images[k] = v;
  const galleries: Record<string, GalleryItem[]> = { ...(bucket?.galleries ?? {}) };
  for (const [k, v] of Object.entries(form.galleries)) {
    if (v.length) galleries[k] = v.map((g) => ({ src: g.src, ...(g.alt ? { alt: g.alt } : {}), ...(g.publicId ? { publicId: g.publicId } : {}), type: 'image' as const }));
    else delete galleries[k];
  }
  const body: PageContentInput = { images, galleries, text, offerText };
  if (page === 'site' && form.contact) body.contact = cleanContact(form.contact);
  return body;
}

function cleanContact(c: ContactInfo): ContactInfo {
  const out: ContactInfo = {
    phone: c.phone.trim(),
    email: c.email.trim(),
    socials: {
      instagram: c.socials.instagram.trim(),
      facebook: c.socials.facebook.trim(),
      youtube: c.socials.youtube.trim(),
      linkedin: c.socials.linkedin.trim(),
    },
  };
  if (c.whatsapp?.trim()) out.whatsapp = c.whatsapp.trim();
  if (c.instagramHandle?.trim()) out.instagramHandle = c.instagramHandle.trim();
  return out;
}

/** Trim structured values the way the server stores them (drop unused/empty optional keys). */
function normaliseStructured(s: CmsSection, v: SectionText): SectionText {
  const lim = (s as CmsStructuredSection).limits ?? {};
  switch (s.type) {
    case 'story': {
      const x = v as CmsStoryValue;
      const out: CmsStoryValue = { paragraphs: [...(x.paragraphs ?? [])] };
      if (lim.greeting !== null && x.greeting) out.greeting = x.greeting;
      if (lim.quote !== null && x.quote) out.quote = x.quote;
      return out;
    }
    case 'list': {
      const x = v as CmsListValue;
      const out: CmsListValue = { items: [...(x.items ?? [])] };
      if (lim.heading !== null && x.heading) out.heading = x.heading;
      if (lim.intro !== null && x.intro) out.intro = x.intro;
      return out;
    }
    case 'cards':
      return { items: ((v as CmsCardsValue).items ?? []).map((i) => ({ title: i.title, text: i.text })) };
    case 'facts':
      return { items: ((v as CmsFactsValue).items ?? []).map((i) => ({ value: i.value, label: i.label })) };
    case 'sections':
      return { items: ((v as CmsTermsSectionsValue).items ?? []).map((i) => ({ icon: i.icon ?? '', heading: i.heading, paragraph: i.paragraph ?? '', points: [...(i.points ?? [])] })) };
    default:
      return v;
  }
}

/* ------------------------------------------------------------------------ */
/* Validation (error map keyed by path)                                      */
/* ------------------------------------------------------------------------ */

export type Errors = Record<string, string>;

function text(errors: Errors, path: string, v: string | undefined, limit: number | null | undefined, required: boolean, marks: boolean, label: string) {
  const s = v ?? '';
  if (required && !s.trim()) errors[path] = `${label} cannot be empty.`;
  else if (limit !== null && limit !== undefined && s.length > limit) errors[path] = `${label} is ${s.length - limit} character${s.length - limit === 1 ? '' : 's'} too long (limit ${limit}).`;
  else if (!marks && MARKS_RE.test(s)) errors[path] = `${label} cannot use **bold** or *italic* marks.`;
}

function count(errors: Errors, path: string, n: number, min: number | null | undefined, max: number | null | undefined) {
  const lo = min ?? 0;
  const hi = max ?? 50;
  if (n < lo || n > hi) errors[path] = lo === hi ? `Exactly ${lo} items are required.` : `Between ${lo} and ${hi} items are required.`;
}

export function validateSection(s: CmsSection, form: PageForm, errors: Errors): void {
  if (s.type === 'fields') {
    const vals = form.fields[s.id] ?? {};
    for (const [fid, label, limit, required, flags] of (s as CmsFieldsSection).fields) {
      text(errors, `${s.id}.${fid}`, vals[fid], limit, required, Boolean(flags?.marks), cap(label));
      if (flags?.offer) text(errors, `${s.id}.offer.${fid}`, form.offer[s.id]?.[fid], limit, false, Boolean(flags.marks), `Offer ${label}`);
    }
    return;
  }
  const lim = (s as CmsStructuredSection).limits ?? {};
  const v = form.structured[s.id];
  const p = s.id;
  if (s.type === 'cards') {
    const items = (v as CmsCardsValue).items ?? [];
    count(errors, `${p}.items`, items.length, lim.minItems, lim.maxItems);
    let total = 0;
    items.forEach((it, i) => {
      text(errors, `${p}.items.${i}.title`, it.title, lim.title, true, true, `Card ${i + 1} title`);
      text(errors, `${p}.items.${i}.text`, it.text, lim.text, true, true, `Card ${i + 1} text`);
      total += (it.title ?? '').length;
    });
    if (lim.totalTitle && total > lim.totalTitle) errors[`${p}.items`] = `All titles together must be ${lim.totalTitle} characters or fewer (now ${total}).`;
  } else if (s.type === 'facts') {
    const items = (v as CmsFactsValue).items ?? [];
    count(errors, `${p}.items`, items.length, lim.minItems, lim.maxItems);
    items.forEach((it, i) => {
      text(errors, `${p}.items.${i}.value`, it.value, lim.value, true, false, `Fact ${i + 1} value`);
      text(errors, `${p}.items.${i}.label`, it.label, lim.label, true, false, `Fact ${i + 1} label`);
    });
  } else if (s.type === 'story') {
    const x = v as CmsStoryValue;
    if (lim.greeting !== null) text(errors, `${p}.greeting`, x.greeting, lim.greeting, false, true, 'Greeting');
    count(errors, `${p}.paragraphs`, (x.paragraphs ?? []).length, lim.minParagraphs, lim.maxParagraphs);
    (x.paragraphs ?? []).forEach((t, i) => text(errors, `${p}.paragraphs.${i}`, t, lim.paragraph, true, true, `Paragraph ${i + 1}`));
    if (lim.quote !== null) text(errors, `${p}.quote`, x.quote, lim.quote, false, true, 'Quote');
  } else if (s.type === 'list') {
    const x = v as CmsListValue;
    if (lim.heading !== null) text(errors, `${p}.heading`, x.heading, lim.heading, false, true, 'Heading');
    if (lim.intro !== null) text(errors, `${p}.intro`, x.intro, lim.intro, false, true, 'Intro');
    count(errors, `${p}.items`, (x.items ?? []).length, lim.minItems, lim.maxItems);
    (x.items ?? []).forEach((t, i) => text(errors, `${p}.items.${i}`, t, lim.item, true, true, `Item ${i + 1}`));
  } else if (s.type === 'sections') {
    const items = (v as CmsTermsSectionsValue).items ?? [];
    count(errors, `${p}.items`, items.length, lim.count, lim.count);
    items.forEach((it, i) => {
      text(errors, `${p}.items.${i}.icon`, it.icon, lim.icon, false, false, `Section ${i + 1} icon`);
      text(errors, `${p}.items.${i}.heading`, it.heading, lim.heading, true, true, `Section ${i + 1} heading`);
      text(errors, `${p}.items.${i}.paragraph`, it.paragraph, lim.paragraph, false, true, `Section ${i + 1} paragraph`);
      if ((it.points ?? []).length > (lim.maxPoints ?? 10)) errors[`${p}.items.${i}.points`] = `Up to ${lim.maxPoints ?? 10} points are allowed.`;
      (it.points ?? []).forEach((pt, j) => text(errors, `${p}.items.${i}.points.${j}`, pt, lim.point, true, true, `Section ${i + 1} point ${j + 1}`));
    });
  }
}

const PHONE_RE = /^[0-9+\-\s()]{6,30}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContact(c: ContactInfo | undefined, errors: Errors): void {
  if (!c) return;
  if (!c.phone.trim()) errors['contact.phone'] = 'Enter the phone number, starting with + and the country code.';
  else if (!PHONE_RE.test(c.phone.trim())) errors['contact.phone'] = 'Phone may only contain digits, spaces, + - and brackets.';
  if (!c.email.trim()) errors['contact.email'] = 'Enter the public email address.';
  else if (!EMAIL_RE.test(c.email.trim())) errors['contact.email'] = 'Enter a valid email address.';
  if (c.whatsapp?.trim() && !PHONE_RE.test(c.whatsapp.trim())) errors['contact.whatsapp'] = 'WhatsApp may only contain digits, spaces, + - and brackets.';
  for (const k of ['instagram', 'facebook', 'youtube', 'linkedin'] as const) {
    const v = c.socials[k].trim();
    if (v && (!/^https:\/\//i.test(v) || !isValidPromoLink(v))) errors[`contact.socials.${k}`] = 'Links must start with https:// and have no spaces.';
  }
}

export function validateSlot(slot: PageSlot, form: PageForm, errors: Errors): void {
  if (slot.kind === 'gallery') {
    const items = form.galleries[slot.id] ?? [];
    if (items.length && (items.length < slot.min || items.length > slot.max)) errors[`slot.${slot.id}`] = slot.min === slot.max ? `Exactly ${slot.min} photos are needed.` : `Use ${slot.min} to ${slot.max} photos.`;
    items.forEach((g, i) => {
      if (!g.src) errors[`slot.${slot.id}.${i}`] = `Photo ${i + 1} has no photo chosen. Choose one or remove it.`;
      else if (!(g.alt ?? '').trim()) errors[`slot.${slot.id}.${i}.alt`] = `Describe photo ${i + 1}.`;
      else if ((g.alt ?? '').length > 200) errors[`slot.${slot.id}.${i}.alt`] = 'Alt text must be 200 characters or fewer.';
    });
  }
  if (slot.kind === 'heroSlides' && form.heroes) {
    const items = form.heroes.classesSlides ?? [];
    if (items.length < slot.min || items.length > slot.max) errors[`slot.${slot.id}`] = `Use ${slot.min} to ${slot.max} photos.`;
    items.forEach((h, i) => {
      if (!h.image) errors[`slot.${slot.id}.${i}`] = `Photo ${i + 1} has no photo chosen.`;
      else if (!h.alt.trim()) errors[`slot.${slot.id}.${i}.alt`] = `Describe photo ${i + 1}.`;
    });
  }
  if (slot.kind === 'hero' && form.heroes) {
    const h: HeroImage = form.heroes[slot.heroKey];
    if (!h.alt.trim()) errors[`slot.${slot.id}.alt`] = 'Describe the picture.';
    else if (h.alt.length > 200) errors[`slot.${slot.id}.alt`] = 'Alt text must be 200 characters or fewer.';
  }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ------------------------------------------------------------------------ */
/* Groups                                                                    */
/* ------------------------------------------------------------------------ */

export interface Group {
  name: string;
  sections: CmsSection[];
  slots: PageSlot[];
  contact: boolean;
}

/** Admin groups in page order; Google search last; contact details first on Site-wide. */
export function groupsFor(page: ContentPageKey): Group[] {
  const groups: Group[] = [];
  const get = (name: string) => {
    let g = groups.find((x) => x.name === name);
    if (!g) {
      g = { name, sections: [], slots: [], contact: false };
      groups.push(g);
    }
    return g;
  };
  if (page === 'site') get(CONTACT_GROUP).contact = true;
  for (const s of cmsSectionsFor(page)) if (s.section !== SEO_GROUP) get(s.section).sections.push(s);
  for (const slot of slotsFor(page)) get(slot.group).slots.push(slot);
  const seo = cmsSectionsFor(page).filter((s) => s.section === SEO_GROUP);
  if (seo.length) get(SEO_GROUP).sections.push(...seo);
  return groups;
}

/** Copy one group's parts from `src` into a clone of `base`. */
export function mergeGroup(base: PageForm, src: PageForm, g: Group): PageForm {
  const out = clone(base);
  for (const s of g.sections) {
    if (s.type === 'fields') {
      out.fields[s.id] = clone(src.fields[s.id]);
      if (src.offer[s.id]) out.offer[s.id] = clone(src.offer[s.id]);
    } else out.structured[s.id] = clone(src.structured[s.id]);
  }
  for (const slot of g.slots) {
    if (slot.kind === 'image') out.images[slot.id] = src.images[slot.id] ?? '';
    if (slot.kind === 'gallery') out.galleries[slot.id] = clone(src.galleries[slot.id] ?? []);
    if (slot.kind === 'hero' && src.heroes && out.heroes) out.heroes[slot.heroKey] = clone(src.heroes[slot.heroKey]);
    if (slot.kind === 'heroSlides' && src.heroes && out.heroes) out.heroes.classesSlides = clone(src.heroes.classesSlides);
  }
  if (g.contact) out.contact = clone(src.contact);
  return out;
}

/** The part of a form that belongs to a group (for dirty checks). */
export function groupPart(form: PageForm, g: Group): unknown {
  return {
    s: g.sections.map((s) => (s.type === 'fields' ? [form.fields[s.id], form.offer[s.id]] : form.structured[s.id])),
    i: g.slots.map((slot) =>
      slot.kind === 'image' ? form.images[slot.id] : slot.kind === 'gallery' ? form.galleries[slot.id] : slot.kind === 'hero' ? form.heroes?.[slot.heroKey] : form.heroes?.classesSlides,
    ),
    c: g.contact ? form.contact : null,
  };
}

export function heroesChanged(a: PageForm, b: PageForm): boolean {
  return Boolean(a.heroes && b.heroes && !sameJson(a.heroes, b.heroes));
}

export function errorsForGroup(errors: Errors, g: Group): string[] {
  const prefixes = [...g.sections.map((s) => `${s.id}.`), ...g.slots.map((s) => `slot.${s.id}`), ...(g.contact ? ['contact.'] : [])];
  return Object.entries(errors)
    .filter(([k]) => prefixes.some((p) => k.startsWith(p) || k === p.replace(/\.$/, '')))
    .map(([, v]) => v);
}

/** Reset values for a CMS section (schema default, no offer text). */
export function sectionDefaults(s: CmsSection): { fields?: Record<string, string>; offer?: Record<string, string>; structured?: SectionText } {
  if (s.type === 'fields') {
    const offerFields = s.fields.filter((f) => f[4]?.offer);
    return {
      fields: Object.fromEntries(s.fields.map(([fid]) => [fid, s.default[fid] ?? ''])),
      offer: offerFields.length ? Object.fromEntries(offerFields.map(([fid]) => [fid, ''])) : undefined,
    };
  }
  return { structured: clone(s.default as SectionText) };
}
