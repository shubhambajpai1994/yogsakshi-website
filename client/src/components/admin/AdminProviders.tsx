/**
 * Admin shell services: theme, toasts, confirm dialogs and the unsaved-changes
 * guard. OWNER: Admin-frontend dev.
 *
 *   const toast = useToast();      toast.success('Saved')
 *   const confirm = useConfirm();  if (await confirm({ title, message, tone: 'danger' })) …
 *   useUnsavedChanges(dirty);      // blocks links / back button / tab close while dirty
 *   const go = useGuardedNavigate(); go('/admin/pages/about')
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { ROUTER_BASENAME } from '@/config';
import { Modal } from './ui';
import { btnDanger, btnPrimary, btnSecondary, cx, iconBtn } from './styles';

/* ------------------------------------------------------------------------ */
/* Theme                                                                     */
/* ------------------------------------------------------------------------ */

export type AdminTheme = 'dark' | 'light';
const THEME_KEY = 'yogsakshi-admin-theme';

function readTheme(): AdminTheme {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

const ThemeContext = createContext<{ theme: AdminTheme; setTheme: (t: AdminTheme) => void }>({ theme: 'dark', setTheme: () => {} });

export function AdminThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AdminTheme>(readTheme);
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.adminTheme = theme;
    return () => {
      delete el.dataset.adminTheme;
    };
  }, [theme]);
  const setTheme = useCallback((t: AdminTheme) => {
    setThemeState(t);
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {
      /* private mode */
    }
  }, []);
  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useAdminTheme = () => useContext(ThemeContext);

/* ------------------------------------------------------------------------ */
/* Toasts                                                                    */
/* ------------------------------------------------------------------------ */

type ToastKind = 'success' | 'error' | 'info' | 'warning';
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: ReactNode;
}
interface ToastApi {
  success: (m: ReactNode) => void;
  error: (m: ReactNode) => void;
  info: (m: ReactNode) => void;
  warning: (m: ReactNode) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const dismiss = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (kind: ToastKind, message: ReactNode) => {
      const id = ++seq.current;
      setItems((xs) => [...xs.slice(-3), { id, kind, message }]);
      window.setTimeout(() => dismiss(id), kind === 'error' ? 9000 : 5000);
    },
    [dismiss],
  );
  const api = useMemo<ToastApi>(
    () => ({
      success: (m) => push('success', m),
      error: (m) => push('error', m),
      info: (m) => push('info', m),
      warning: (m) => push('warning', m),
    }),
    [push],
  );
  const icon = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle };
  const tone = {
    success: 'border-emerald-500/40 text-(--admin-accent-soft)',
    error: 'border-red-500/40 text-(--admin-danger)',
    info: 'border-sky-500/40 text-(--admin-info)',
    warning: 'border-amber-500/40 text-(--admin-warning)',
  };
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex flex-col items-center gap-2 p-4 sm:items-end" aria-live="polite" role="status">
        {items.map((t) => {
          const Icon = icon[t.kind];
          return (
            <div
              key={t.id}
              role={t.kind === 'error' ? 'alert' : undefined}
              className={cx('pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-(--admin-raised) p-3.5 text-sm shadow-2xl', tone[t.kind])}
            >
              <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1 text-(--admin-text)">{t.message}</div>
              <button type="button" className={cx(iconBtn, 'p-1 -m-1')} onClick={() => dismiss(t.id)} aria-label="Dismiss message">
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

/* ------------------------------------------------------------------------ */
/* Confirm dialog                                                            */
/* ------------------------------------------------------------------------ */

export interface ConfirmOptions {
  title: ReactNode;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

type ConfirmFn = (o: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<ConfirmFn | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback<ConfirmFn>((o) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={Boolean(state)}
        onClose={() => close(false)}
        title={state?.title ?? ''}
        size="sm"
        footer={
          <>
            <button type="button" className={btnSecondary} onClick={() => close(false)} data-autofocus>
              {state?.cancelLabel ?? 'Cancel'}
            </button>
            <button type="button" className={state?.tone === 'danger' ? btnDanger : btnPrimary} onClick={() => close(true)}>
              {state?.confirmLabel ?? 'OK'}
            </button>
          </>
        }
      >
        <div className="text-sm text-(--admin-body) space-y-2">{state?.message}</div>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside <ConfirmProvider>');
  return ctx;
}

/* ------------------------------------------------------------------------ */
/* Unsaved-changes guard                                                     */
/* ------------------------------------------------------------------------ */

export const LEAVE_MESSAGE = 'You have unsaved changes on this page. Leave without saving them?';

interface UnsavedApi {
  setDirty: (key: string, dirty: boolean) => void;
  isDirty: () => boolean;
  /** Ask (if dirty) whether to discard; resolves true when it's OK to proceed. Clears flags on yes. */
  confirmLeave: () => Promise<boolean>;
  navigate: (to: string) => void;
}

const UnsavedContext = createContext<UnsavedApi | null>(null);

/** Router paths ⇄ browser paths when the app is served under a base (GitHub Pages). */
const stripBase = (p: string) => (ROUTER_BASENAME && p.startsWith(ROUTER_BASENAME) ? p.slice(ROUTER_BASENAME.length) || '/' : p);
const withBasePath = (p: string) => (ROUTER_BASENAME ? `${ROUTER_BASENAME}${p}` : p);

function isPlainLeftClick(e: MouseEvent): boolean {
  return !(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
}

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const flags = useRef(new Set<string>());
  const [, force] = useState(0);
  const navigateRaw = useNavigate();
  const confirm = useConfirm();
  const location = useLocation();
  const allowPop = useRef(false);

  const isDirty = useCallback(() => flags.current.size > 0, []);
  const setDirty = useCallback((key: string, dirty: boolean) => {
    const had = flags.current.has(key);
    if (dirty && !had) flags.current.add(key);
    else if (!dirty && had) flags.current.delete(key);
    else return;
    force((n) => n + 1);
  }, []);

  const confirmLeave = useCallback(async () => {
    if (!isDirty()) return true;
    const ok = await confirm({ title: 'Leave without saving?', message: LEAVE_MESSAGE, confirmLabel: 'Leave without saving', cancelLabel: 'Stay on this page', tone: 'danger' });
    if (ok) {
      flags.current.clear();
      force((n) => n + 1);
    }
    return ok;
  }, [confirm, isDirty]);

  const navigate = useCallback(
    (to: string) => {
      void confirmLeave().then((ok) => ok && navigateRaw(to));
    },
    [confirmLeave, navigateRaw],
  );

  const dirtyNow = flags.current.size > 0;

  // Tab close / reload
  useEffect(() => {
    if (!dirtyNow) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirtyNow]);

  // In-app links (sidebar, "View site", any <a href>) — capture phase, before React Router's handler.
  useEffect(() => {
    if (!dirtyNow) return;
    const onClick = (e: MouseEvent) => {
      if (!isPlainLeftClick(e)) return;
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return; // mailto:, tel:, wa links
      const here = window.location;
      if (url.origin === here.origin && url.pathname === here.pathname && url.search === here.search) return;
      e.preventDefault();
      e.stopPropagation();
      void confirmLeave().then((ok) => {
        if (!ok) return;
        const inApp = url.origin === here.origin && (!ROUTER_BASENAME || url.pathname === ROUTER_BASENAME || url.pathname.startsWith(`${ROUTER_BASENAME}/`));
        if (inApp) navigateRaw(stripBase(url.pathname) + url.search + url.hash);
        else window.location.assign(url.href);
      });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [dirtyNow, confirmLeave, navigateRaw]);

  // Browser back/forward: undo the pop, ask, then replay it.
  useEffect(() => {
    if (!dirtyNow) return;
    const onPop = (e: PopStateEvent) => {
      if (allowPop.current) {
        allowPop.current = false;
        return;
      }
      e.stopImmediatePropagation();
      const target = stripBase(window.location.pathname) + window.location.search + window.location.hash;
      // put the current admin URL back without notifying the router
      window.history.pushState(window.history.state, '', withBasePath(location.pathname) + location.search + location.hash);
      void confirmLeave().then((ok) => {
        if (ok) navigateRaw(target);
      });
    };
    window.addEventListener('popstate', onPop, true);
    return () => window.removeEventListener('popstate', onPop, true);
  }, [dirtyNow, confirmLeave, navigateRaw, location.pathname, location.search, location.hash]);

  const api = useMemo<UnsavedApi>(() => ({ setDirty, isDirty, confirmLeave, navigate }), [setDirty, isDirty, confirmLeave, navigate]);
  return <UnsavedContext.Provider value={api}>{children}</UnsavedContext.Provider>;
}

function useUnsavedApi(): UnsavedApi {
  const ctx = useContext(UnsavedContext);
  if (!ctx) throw new Error('Unsaved-changes hooks must be used inside <UnsavedChangesProvider>');
  return ctx;
}

/** Register a dirty flag for the calling screen (cleared on unmount). */
export function useUnsavedChanges(dirty: boolean): void {
  const { setDirty } = useUnsavedApi();
  const key = useId();
  useEffect(() => {
    setDirty(key, dirty);
  }, [dirty, key, setDirty]);
  useEffect(() => () => setDirty(key, false), [key, setDirty]);
}

/** navigate() that asks first when there are unsaved changes. */
export function useGuardedNavigate(): (to: string) => void {
  return useUnsavedApi().navigate;
}

/** Ask before discarding unsaved changes (e.g. before logout). */
export function useConfirmLeave(): () => Promise<boolean> {
  return useUnsavedApi().confirmLeave;
}
