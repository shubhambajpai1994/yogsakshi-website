/**
 * CMS schema — which copy is editable in /admin/pages, its limits and its
 * DEFAULT (verbatim live) text. Source: research/cms-schema.json, extracted
 * from the live bundle by the Designer (do not edit that file by hand).
 *
 * Used by:
 *  - client `useText` / `useSection` (defaults + override resolution)
 *  - admin page editor (renders one form per section, enforces limits)
 *  - server PUT /api/page-content/:page validation (unknown sections/fields
 *    rejected, char limits enforced)
 *
 * OWNERSHIP: Team Lead (same rules as shared/types.ts).
 */
import rawSchema from '../research/cms-schema.json';
import type {
  CmsCardsValue,
  CmsFactsValue,
  CmsFieldsValue,
  CmsListValue,
  CmsStoryValue,
  CmsTermsSectionsValue,
  ContentPageKey,
  PageContent,
  SectionText,
} from './types';

export type CmsSectionType = 'fields' | 'cards' | 'story' | 'facts' | 'list' | 'sections';

export interface CmsFieldFlags {
  /** may be overridden separately while a pricing offer is live (PageContent.offerText) */
  offer?: boolean;
  /** supports **bold** / *italic* marks (render with RenderMarks) */
  marks?: boolean;
}

/** [id, label, charLimit, required, flags?] */
export type CmsFieldDef = [id: string, label: string, charLimit: number, required: boolean, flags?: CmsFieldFlags];

interface CmsSectionBase {
  page: ContentPageKey;
  id: string;
  /** label shown in the admin editor */
  label: string;
  /** admin group heading */
  section: string;
}

export interface CmsFieldsSection extends CmsSectionBase {
  type: 'fields';
  fields: CmsFieldDef[];
  default: CmsFieldsValue;
}

/** Item/char limits for structured sections; null = field not used */
export type CmsLimits = Record<string, number | null>;

export type CmsStructuredSection = CmsSectionBase & { limits: CmsLimits } & (
    | { type: 'cards'; default: CmsCardsValue }
    | { type: 'story'; default: CmsStoryValue }
    | { type: 'facts'; default: CmsFactsValue }
    | { type: 'list'; default: CmsListValue }
    | { type: 'sections'; default: CmsTermsSectionsValue }
  );

export type CmsSection = CmsFieldsSection | CmsStructuredSection;

export const CMS_SECTIONS: readonly CmsSection[] = (rawSchema as unknown as { sections: CmsSection[] }).sections;

/** Sections of one page, in schema (= admin display) order. */
export function cmsSectionsFor(page: ContentPageKey): CmsSection[] {
  return CMS_SECTIONS.filter((s) => s.page === page);
}

export function findCmsSection(page: ContentPageKey, sectionId: string): CmsSection | undefined {
  return CMS_SECTIONS.find((s) => s.page === page && s.id === sectionId);
}

const nonBlank = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/**
 * Resolve one field of a 'fields' section.
 * Precedence: offerText (only if offerLive and the field is offer-flagged)
 *   > text override > schema default > ''.
 */
export function resolveCmsField(
  content: Pick<PageContent, 'text' | 'offerText'> | undefined,
  page: ContentPageKey,
  sectionId: string,
  fieldId: string,
  offerLive = false,
): string {
  const section = findCmsSection(page, sectionId);
  if (offerLive && section?.type === 'fields') {
    const def = section.fields.find((f) => f[0] === fieldId);
    const offerVal = content?.offerText?.[sectionId]?.[fieldId];
    if (def?.[4]?.offer && nonBlank(offerVal)) return offerVal;
  }
  const override = (content?.text?.[sectionId] as CmsFieldsValue | undefined)?.[fieldId];
  if (nonBlank(override)) return override;
  if (section?.type === 'fields') {
    // An explicit '' on an OPTIONAL field means the admin chose to hide it (backend stores it
    // only for optional fields); required fields always fall back to the default.
    const def = section.fields.find((f) => f[0] === fieldId);
    if (override === '' && def && def[3] === false) return '';
    return section.default[fieldId] ?? '';
  }
  return '';
}

/**
 * Resolve a whole section. 'fields' sections merge per field; structured
 * sections use the override as a whole when present, else the default.
 */
export function resolveCmsSection<T extends SectionText = SectionText>(
  content: Pick<PageContent, 'text' | 'offerText'> | undefined,
  page: ContentPageKey,
  sectionId: string,
  offerLive = false,
): T | undefined {
  const section = findCmsSection(page, sectionId);
  if (!section) return undefined;
  if (section.type === 'fields') {
    const out: CmsFieldsValue = {};
    for (const [fieldId] of section.fields) out[fieldId] = resolveCmsField(content, page, sectionId, fieldId, offerLive);
    return out as T;
  }
  const override = content?.text?.[sectionId];
  return (override && typeof override === 'object' ? override : section.default) as T;
}
