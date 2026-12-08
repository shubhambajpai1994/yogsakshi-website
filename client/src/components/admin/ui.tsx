/**
 * Admin UI primitives (live admin look). OWNER: Admin-frontend dev.
 */
import {
  useEffect,
  useId,
  useRef,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { AlertTriangle, Inbox, Loader2, RefreshCw, X } from 'lucide-react';
import {
  btnSecondary,
  cardCls,
  cx,
  errorTextCls,
  hintCls,
  iconBtn,
  inputCls,
  inputErrorCls,
  labelCls,
  pillBase,
  pillTone,
  type PillTone,
} from './styles';

/* ------------------------------------------------------------------------ */
/* Page shell                                                                */
/* ------------------------------------------------------------------------ */

export function AdminPage({
  title,
  subtitle,
  actions,
  children,
  wide,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="flex-1 min-w-0 text-(--admin-fg)">
      <header className="bg-(--admin-surface) border-b border-(--admin-line)/50 md:sticky md:top-0 z-30">
        <div className="px-4 sm:px-6 py-4 flex flex-wrap gap-4 items-center justify-between">
          <div className="min-w-0">
            <h1 className="text-xl font-bold bg-gradient-to-r from-(--admin-brand-from) to-(--admin-brand-to) bg-clip-text text-transparent">
              {title}
            </h1>
            {subtitle && <p className="text-sm text-(--admin-muted) mt-1">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      </header>
      <main className={cx('p-4 sm:p-6', wide ? '' : 'max-w-6xl')}>{children}</main>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Feedback states                                                           */
/* ------------------------------------------------------------------------ */

export function Spinner({ size = 16, className = '' }: { size?: number; className?: string }) {
  return <Loader2 size={size} className={cx('animate-spin', className)} aria-hidden="true" />;
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-lg bg-(--admin-hover)', className)} aria-hidden="true" />;
}

/** Card-shaped loading placeholder list. */
export function LoadingCards({ label, count = 3, className = '' }: { label: string; count?: number; className?: string }) {
  return (
    <div role="status" aria-label={label} className={cx('space-y-4', className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={cardCls}>
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="mt-3 h-3 w-full" />
          <Skeleton className="mt-2 h-3 w-2/3" />
        </div>
      ))}
      <span className="sr-only">{label}…</span>
    </div>
  );
}

export function ErrorState({ message, onRetry, title }: { message: string; onRetry?: () => void; title?: string }) {
  return (
    <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-(--admin-danger)">
      <div className="flex items-start gap-3">
        <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          {title && <p className="font-medium">{title}</p>}
          <p className={title ? 'mt-1' : ''}>{message}</p>
          {onRetry && (
            <button type="button" onClick={onRetry} className={cx(btnSecondary, 'mt-3')}>
              <RefreshCw size={15} aria-hidden="true" /> Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action,
  icon,
}: {
  title: string;
  text?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="text-center py-14 px-4 rounded-xl border border-dashed border-(--admin-line)">
      <div className="w-14 h-14 bg-(--admin-hover) rounded-full flex items-center justify-center mx-auto mb-4 text-(--admin-subtle)">
        {icon ?? <Inbox size={22} aria-hidden="true" />}
      </div>
      <h3 className="text-base font-medium text-(--admin-body) mb-1">{title}</h3>
      {text && <p className="text-(--admin-subtle) text-sm">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Notice({
  tone = 'amber',
  children,
  className = '',
  title,
  role,
}: {
  tone?: 'amber' | 'red' | 'green' | 'blue';
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  role?: string;
}) {
  const toneCls = {
    amber: 'border-amber-500/40 bg-amber-500/10 text-(--admin-warning)',
    red: 'border-red-500/30 bg-red-500/10 text-(--admin-danger)',
    green: 'border-emerald-500/30 bg-emerald-500/10 text-(--admin-accent-soft)',
    blue: 'border-sky-500/30 bg-sky-500/10 text-(--admin-info)',
  }[tone];
  return (
    <div role={role} className={cx('rounded-xl border p-3 sm:p-4 text-sm', toneCls, className)}>
      {title && <p className="font-medium">{title}</p>}
      <div className={title ? 'mt-1' : ''}>{children}</div>
    </div>
  );
}

export function Pill({ tone = 'grey', children, className = '' }: { tone?: PillTone; children: ReactNode; className?: string }) {
  return <span className={cx(pillBase, pillTone[tone], className)}>{children}</span>;
}

export function Card({
  children,
  className = '',
  as: Tag = 'section',
  id,
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'article';
  id?: string;
  labelledBy?: string;
}) {
  return (
    <Tag id={id} aria-labelledby={labelledBy} className={cx(cardCls, className)}>
      {children}
    </Tag>
  );
}

export function CardTitle({ id, children, description, actions }: { id?: string; children: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="text-base font-semibold text-(--admin-fg)">
          {children}
        </h2>
        {description && <p className="mt-1 text-sm text-(--admin-muted)">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Form fields                                                               */
/* ------------------------------------------------------------------------ */

/** "12 / 40" counter; red with "(3 too many)" when over. */
export function CharCount({ value, limit, id }: { value: string; limit: number; id?: string }) {
  const n = [...value].length;
  const over = n - limit;
  return (
    <span
      id={id}
      className={cx(
        'text-xs tabular-nums',
        over > 0 ? 'text-(--admin-danger) font-medium' : n > limit * 0.9 ? 'text-(--admin-warning)' : 'text-(--admin-subtle)',
      )}
    >
      {n} / {limit}
      {over > 0 ? ` (${over} too many)` : ''}
    </span>
  );
}

interface FieldShellProps {
  id: string;
  label: ReactNode;
  required?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  error?: string | null;
  limit?: number;
  value?: string;
  children: ReactNode;
  className?: string;
  labelExtra?: ReactNode;
}

export function FieldShell({ id, label, required, optional, hint, error, limit, value, children, className = '', labelExtra }: FieldShellProps) {
  return (
    <div className={cx('min-w-0', className)}>
      <div className="flex items-end justify-between gap-2">
        <label htmlFor={id} className={labelCls}>
          {label}
          {required && (
            <span className="text-(--admin-danger)" aria-hidden="true">
              {' '}
              *
            </span>
          )}
          {optional && <span className="font-normal text-(--admin-subtle)"> (optional)</span>}
        </label>
        {labelExtra}
      </div>
      {children}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {error ? (
            <p id={`${id}-error`} className={errorTextCls}>
              {error}
            </p>
          ) : hint ? (
            <p id={`${id}-hint`} className={hintCls}>
              {hint}
            </p>
          ) : null}
        </div>
        {limit !== undefined && value !== undefined && (
          <div className="mt-1 shrink-0">
            <CharCount value={value} limit={limit} id={`${id}-count`} />
          </div>
        )}
      </div>
    </div>
  );
}

type TextInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  label: ReactNode;
  value: string;
  onChange: (v: string) => void;
  hint?: ReactNode;
  error?: string | null;
  limit?: number;
  optional?: boolean;
  prefix?: string;
  fieldClassName?: string;
  labelExtra?: ReactNode;
};

export function TextInput({ label, value, onChange, hint, error, limit, optional, required, id, prefix, className = '', fieldClassName = '', labelExtra, ...rest }: TextInputProps) {
  const auto = useId();
  const fid = id ?? auto;
  const describedBy = [error ? `${fid}-error` : hint ? `${fid}-hint` : '', limit !== undefined ? `${fid}-count` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <FieldShell id={fid} label={label} required={required} optional={optional} hint={hint} error={error} limit={limit} value={value} className={fieldClassName} labelExtra={labelExtra}>
      <div className="relative">
        {prefix && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-(--admin-subtle)" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          id={fid}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          required={required}
          className={cx(inputCls, prefix && 'pl-7', error && inputErrorCls, className)}
          {...rest}
        />
      </div>
    </FieldShell>
  );
}

type TextAreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> & {
  label: ReactNode;
  value: string;
  onChange: (v: string) => void;
  hint?: ReactNode;
  error?: string | null;
  limit?: number;
  optional?: boolean;
  fieldClassName?: string;
  labelExtra?: ReactNode;
};

export function TextArea({ label, value, onChange, hint, error, limit, optional, required, id, rows = 3, className = '', fieldClassName = '', labelExtra, ...rest }: TextAreaProps) {
  const auto = useId();
  const fid = id ?? auto;
  const describedBy = [error ? `${fid}-error` : hint ? `${fid}-hint` : '', limit !== undefined ? `${fid}-count` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <FieldShell id={fid} label={label} required={required} optional={optional} hint={hint} error={error} limit={limit} value={value} className={fieldClassName} labelExtra={labelExtra}>
      <textarea
        id={fid}
        value={value}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        required={required}
        className={cx(inputCls, 'resize-y', error && inputErrorCls, className)}
        {...rest}
      />
    </FieldShell>
  );
}

export function Select({
  label,
  value,
  onChange,
  options,
  id,
  hint,
  className = '',
  fieldClassName = '',
}: {
  label: ReactNode;
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
  id?: string;
  hint?: ReactNode;
  className?: string;
  fieldClassName?: string;
}) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} hint={hint} className={fieldClassName}>
      <select id={fid} value={value} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, 'cursor-pointer', className)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

/** Accessible on/off switch (role="switch"). */
export function Toggle({
  checked,
  onChange,
  label,
  description,
  id,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  id?: string;
  disabled?: boolean;
}) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={fid} className="text-sm font-medium text-(--admin-body) cursor-pointer">
          {label}
        </label>
        {description && (
          <p id={`${fid}-desc`} className="mt-0.5 text-xs text-(--admin-subtle)">
            {description}
          </p>
        )}
      </div>
      <button
        id={fid}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? `${fid}-desc` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-(--admin-bg)',
          checked ? 'bg-emerald-600' : 'bg-(--admin-control)',
        )}
      >
        <span className={cx('inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform', checked ? 'translate-x-5' : 'translate-x-0.5')} />
      </button>
    </div>
  );
}

export function Checkbox({ checked, onChange, label, id, disabled, description }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; id?: string; disabled?: boolean; description?: ReactNode }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className="flex items-start gap-2.5">
      <input
        id={fid}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-500 cursor-pointer"
      />
      <label htmlFor={fid} className="text-sm text-(--admin-body) cursor-pointer">
        {label}
        {description && <span className="block text-xs text-(--admin-subtle)">{description}</span>}
      </label>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Modal & drawer                                                            */
/* ------------------------------------------------------------------------ */

const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Focus trap + Esc + restore focus. */
function useDialogBehaviour(open: boolean, onClose: () => void, ref: React.RefObject<HTMLElement | null>) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>('[data-autofocus]') ?? el?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? el)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
      } else if (e.key === 'Tab' && el) {
        const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null);
        if (!items.length) return;
        const a = items[0];
        const b = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          b.focus();
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
      prev?.focus?.();
    };
  }, [open, ref]);
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  description,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  description?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialogBehaviour(open, onClose, ref);
  if (!open) return null;
  const width = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size];
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx('relative flex w-full flex-col bg-(--admin-raised) text-(--admin-text) rounded-t-2xl sm:rounded-2xl border border-(--admin-line)/50 max-h-[92vh] shadow-2xl outline-none', width)}
      >
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-(--admin-line)/30">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold text-(--admin-fg)">
              {title}
            </h2>
            {description && <p className="mt-1 text-sm text-(--admin-muted)">{description}</p>}
          </div>
          <button type="button" onClick={onClose} className={iconBtn} aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 p-4 sm:p-5 border-t border-(--admin-line)/30">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialogBehaviour(open, onClose, ref);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex h-full w-full max-w-xl flex-col bg-(--admin-raised) text-(--admin-text) border-l border-(--admin-line)/50 shadow-2xl outline-none"
      >
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-(--admin-line)/30">
          <h2 id={titleId} className="min-w-0 text-lg font-bold text-(--admin-fg)">
            {title}
          </h2>
          <button type="button" onClick={onClose} className={iconBtn} aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 p-4 border-t border-(--admin-line)/30">{footer}</div>}
      </div>
    </div>
  );
}

/** Definition list row for detail views. */
export function DetailRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(7rem,38%)_1fr] gap-3 py-2 border-b border-(--admin-line)/30 last:border-b-0 text-sm">
      <dt className="text-(--admin-subtle)">{label}</dt>
      <dd className="min-w-0 break-words text-(--admin-text)">{children}</dd>
    </div>
  );
}

export function StatCard({ label, value, hint, icon, tone = 'green' }: { label: ReactNode; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: 'green' | 'amber' | 'blue' | 'red' }) {
  const toneCls = { green: 'bg-emerald-600/15 text-(--admin-accent)', amber: 'bg-amber-500/15 text-(--admin-warning)', blue: 'bg-sky-500/15 text-(--admin-info)', red: 'bg-red-500/15 text-(--admin-danger)' }[tone];
  return (
    <div className="rounded-xl border border-(--admin-line)/40 bg-(--admin-raised) p-4 sm:p-5">
      <div className="flex items-start gap-3">
        {icon && <div className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', toneCls)}>{icon}</div>}
        <div className="min-w-0">
          <p className="text-sm text-(--admin-muted)">{label}</p>
          <p className="mt-0.5 text-2xl font-bold tabular-nums text-(--admin-fg)">{value}</p>
          {hint && <p className="mt-0.5 text-xs text-(--admin-subtle)">{hint}</p>}
        </div>
      </div>
    </div>
  );
}

/** "Showing 1–50 of 230" + previous/next. */
export function Pagination({ page, limit, total, onPage, label = 'items' }: { page: number; limit: number; total: number; onPage: (p: number) => void; label?: string }) {
  const pages = Math.max(1, Math.ceil(total / Math.max(1, limit)));
  if (total <= 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-(--admin-muted)">
      <p>
        Showing {from.toLocaleString('en-IN')}–{to.toLocaleString('en-IN')} of {total.toLocaleString('en-IN')} {label}
      </p>
      <div className="flex items-center gap-2">
        <button type="button" className={btnSecondary} onClick={() => onPage(page - 1)} disabled={page <= 1}>
          Previous
        </button>
        <span className="tabular-nums" aria-current="page">
          Page {page} of {pages}
        </span>
        <button type="button" className={btnSecondary} onClick={() => onPage(page + 1)} disabled={page >= pages}>
          Next
        </button>
      </div>
    </nav>
  );
}
