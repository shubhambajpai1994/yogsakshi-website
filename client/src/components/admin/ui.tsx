/**
 * Admin UI primitives in the studio portal's design system (see ./admin.css and client/portal-upstream/app.css).
 * OWNER: Admin-frontend dev.
 */
import {
  useEffect,
  useId,
  useRef,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { AlertTriangle, Inbox, RefreshCw, X } from 'lucide-react';
import {
  btnSecondary,
  cardCls,
  cx,
  errorTextCls,
  hintCls,
  iconBtnBox,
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
    <div className="ys-page text-(--admin-fg)">
      <header className="ys-topbar">
        <div className="ttl">
          <h1>{title}</h1>
          {subtitle && <p className="date">{subtitle}</p>}
        </div>
        {actions && <div className="acts">{actions}</div>}
      </header>
      <main className={cx('ys-content', wide ? '' : 'max-w-6xl')}>{children}</main>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Feedback states                                                           */
/* ------------------------------------------------------------------------ */

/** Portal `.spin` ring (white inside solid buttons). */
export function Spinner({ size = 16, className = '' }: { size?: number; className?: string }) {
  return <span className={cx('ys-spin', className)} style={{ width: size, height: size }} aria-hidden="true" />;
}

/** Portal `.sk` shimmer. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={cx('ys-sk', className)} aria-hidden="true" />;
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
    <div role="alert" className="ys-card text-sm">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-(--bad-soft) text-(--bad)">
          <AlertTriangle size={17} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="font-bold text-(--admin-fg)">{title ?? 'Couldn’t load this.'}</p>
          <p className="mt-1 text-(--admin-muted)">{message}</p>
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
    <div className="ys-empty">
      <div className="big">{icon ?? <Inbox size={22} aria-hidden="true" />}</div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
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
  const toneCls = { amber: '', red: 'bad', green: 'ok', blue: 'info' }[tone];
  return (
    <div role={role} className={cx('ys-banner block', toneCls, className)}>
      {title && <p className="font-bold">{title}</p>}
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
        <h2 id={id} className="text-[15px] font-bold text-(--admin-fg)">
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
        className="ys-switch mt-0.5"
      />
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
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer"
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
      <div className="ys-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={cx('ys-modal', width)}>
        <div className="grab" aria-hidden="true" />
        <div className="hd">
          <div className="min-w-0">
            <h2 id={titleId}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button type="button" onClick={onClose} className={iconBtnBox} aria-label="Close">
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="bd">{children}</div>
        {footer && <div className="ft">{footer}</div>}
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
      <div className="ys-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="ys-drawer">
        <div className="hd">
          <h2 id={titleId}>{title}</h2>
          <button type="button" onClick={onClose} className={iconBtnBox} aria-label="Close">
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="bd">{children}</div>
        {footer && <div className="ft">{footer}</div>}
      </div>
    </div>
  );
}

/** Definition list row for detail views. */
export function DetailRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(7rem,38%)_1fr] gap-3 py-2.5 border-b border-(--line) last:border-b-0 text-sm">
      <dt className="text-[12.5px] text-(--admin-muted)">{label}</dt>
      <dd className="min-w-0 break-words text-(--admin-text)">{children}</dd>
    </div>
  );
}

/** Portal KPI `.tile`: icon, big number, label. */
export function StatCard({ label, value, hint, icon, tone = 'green' }: { label: ReactNode; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: 'green' | 'amber' | 'blue' | 'red' }) {
  const toneCls = { green: 'ok', amber: 'warn', blue: 'info', red: 'bad' }[tone];
  return (
    <div className="ys-tile">
      {icon && <div className={cx('ic', toneCls)}>{icon}</div>}
      <p className="v">{value}</p>
      <p className="l">{label}</p>
      {hint && <p className="h">{hint}</p>}
    </div>
  );
}

/** Portal `.sheet` (bottom sheet, phones): scrim + panel with a grab handle. Same focus trap / Esc as Modal. */
export function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogBehaviour(open, onClose, ref);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[75]">
      <div className="ys-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className="ys-sheet">
        <div className="grab" aria-hidden="true" />
        {children}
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
        <button type="button" className={cx(btnSecondary, 'sm')} onClick={() => onPage(page - 1)} disabled={page <= 1}>
          Previous
        </button>
        <span className="tabular-nums" aria-current="page">
          Page {page} of {pages}
        </span>
        <button type="button" className={cx(btnSecondary, 'sm')} onClick={() => onPage(page + 1)} disabled={page >= pages}>
          Next
        </button>
      </div>
    </nav>
  );
}
