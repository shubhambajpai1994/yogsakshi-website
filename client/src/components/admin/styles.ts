/**
 * Shared admin class strings (live admin look; colours come from the
 * --admin-* CSS variables in index.css so dark/light themes both work).
 * Kept as full literal strings so Tailwind can see them.
 */
export const cx = (...parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join(' ');

export const inputCls =
  'w-full min-w-0 px-3 py-2.5 bg-(--admin-surface) border border-(--admin-line) rounded-lg text-(--admin-text) text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 placeholder:text-(--admin-faint) disabled:opacity-60';
export const inputErrorCls = 'border-red-500 focus:border-red-500 focus:ring-red-500/30';
export const labelCls = 'block text-sm font-medium text-(--admin-body) mb-1.5';
export const hintCls = 'mt-1 text-xs text-(--admin-subtle)';
export const errorTextCls = 'mt-1 text-xs text-(--admin-danger)';
export const cardCls = 'min-w-0 rounded-xl border border-(--admin-line)/50 bg-(--admin-raised) p-4 sm:p-5';
export const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-(--admin-bg)';

export const btnPrimary = cx(
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 disabled:text-white/70 disabled:cursor-not-allowed text-white rounded-lg font-medium text-sm transition-colors shadow-lg shadow-emerald-600/20 cursor-pointer',
  focusRing,
);
export const btnSecondary = cx(
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-(--admin-line) bg-(--admin-surface) text-(--admin-body) hover:bg-(--admin-hover) hover:text-(--admin-fg) text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
  focusRing,
);
export const btnDanger = cx(
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors cursor-pointer',
  focusRing,
);
export const btnGhost = cx(
  'inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-(--admin-muted) hover:bg-(--admin-hover) hover:text-(--admin-fg) transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
  focusRing,
);
export const btnLink = cx(
  'inline-flex items-center gap-1.5 text-sm font-medium text-(--admin-accent-soft) hover:text-(--admin-accent-softer) hover:underline underline-offset-2 cursor-pointer disabled:opacity-50 disabled:no-underline',
  focusRing,
  'rounded',
);
export const iconBtn = cx(
  'inline-flex items-center justify-center p-2 rounded-lg text-(--admin-muted) hover:text-(--admin-fg) hover:bg-(--admin-hover) transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer',
  focusRing,
);
export const iconBtnDanger = cx(
  'inline-flex items-center justify-center p-2 rounded-lg text-(--admin-muted) hover:text-(--admin-danger) hover:bg-red-400/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer',
  focusRing,
);
export const iconBtnAccent = cx(
  'inline-flex items-center justify-center p-2 rounded-lg text-(--admin-muted) hover:text-(--admin-accent) hover:bg-emerald-400/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer',
  focusRing,
);
export const pillBase = 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium border';
export const pillTone = {
  green: 'bg-emerald-500/10 text-(--admin-accent) border-emerald-500/30',
  amber: 'bg-amber-500/10 text-(--admin-warning) border-amber-500/30',
  red: 'bg-red-500/10 text-(--admin-danger) border-red-500/30',
  blue: 'bg-sky-500/10 text-(--admin-info) border-sky-500/30',
  grey: 'bg-(--admin-hover) text-(--admin-muted) border-(--admin-line)',
} as const;
export type PillTone = keyof typeof pillTone;
