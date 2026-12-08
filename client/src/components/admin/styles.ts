/**
 * Shared admin class strings — the studio portal's design system (client/portal-upstream/app.css).
 * The component classes (`ys-btn`, `ys-input`, `ys-card`, `ys-chip`, …) live in ./admin.css, scoped to the
 * admin (<html data-admin-ui>). They sit in the `components` layer, so Tailwind utilities added next to them
 * (`cx(btnPrimary, 'mt-3')`) still win. Kept as full literal strings so Tailwind can see them.
 */
export const cx = (...parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join(' ');

export const inputCls = 'ys-input';
export const inputErrorCls = 'is-invalid';
export const labelCls = 'ys-label';
export const hintCls = 'mt-1.5 text-xs text-(--admin-subtle)';
export const errorTextCls = 'mt-1.5 text-xs font-medium text-(--admin-danger)';
export const cardCls = 'ys-card';
export const focusRing = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/10';

/** Portal `.btn` (ink). */
export const btnPrimary = 'ys-btn';
/** Portal `.btn.ghost` (white, outlined). */
export const btnSecondary = 'ys-btn ghost';
/** Portal `.btn.red` (clay). */
export const btnDanger = 'ys-btn red';
/** Portal `.btn.sage` (approve / positive action). */
export const btnSage = 'ys-btn sage';
/** Portal `.btn.quiet` (text button). */
export const btnGhost = 'ys-btn quiet';
/** Inline text link (portal links are sky blue). */
export const btnLink = 'ys-link';
/** Row / toolbar icon buttons (portal `.btn.quiet` with an icon only). */
export const iconBtn = 'ys-icon-quiet';
export const iconBtnDanger = 'ys-icon-quiet danger';
export const iconBtnAccent = 'ys-icon-quiet accent';
/** Portal `.icon-btn` (bordered square, e.g. modal close, refresh). */
export const iconBtnBox = 'ys-icon-btn';

/** Portal `.segs` segmented control: wrap + item (active item: aria-selected / aria-pressed / `on`). */
export const segsCls = 'ys-segs';
export const segCls = 'ys-seg';

/** Portal `.chip`. */
export const pillBase = 'ys-chip';
export const pillTone = {
  green: 'ok',
  amber: 'warn',
  red: 'bad',
  blue: 'info',
  grey: '',
} as const;
export type PillTone = keyof typeof pillTone;
