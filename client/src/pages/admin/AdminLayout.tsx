/**
 * Admin shell for /admin/*: auth gate, sidebar (live order + Bookings), theme
 * toggle, backend / session banners, toasts, confirm dialogs and the
 * unsaved-changes guard. OWNER: Admin-frontend dev.
 */
import { Suspense, useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import {
  BookOpen,
  CalendarClock,
  CircleHelp,
  ExternalLink,
  FileText,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  Moon,
  Newspaper,
  PanelTop,
  Sun,
  Ticket,
  Wallet,
  X,
} from 'lucide-react';
import type { AdminUser, LoginResponse } from '@shared/types';
import { ADMIN_UNAUTHORIZED_EVENT, adminToken } from '@/lib/api';
import { adminApi } from '@/lib/adminApi';
import { useDocumentTitle } from '@/components/SeoHead';
import {
  AdminThemeProvider,
  ConfirmProvider,
  ToastProvider,
  UnsavedChangesProvider,
  useAdminTheme,
  useConfirmLeave,
} from '@/components/admin/AdminProviders';
import { BackendBanner, SessionBanner, sessionExpiry, useSessionCountdown } from '@/components/admin/BackendStatus';
import { withBase } from '@/config';
import { Skeleton, Spinner } from '@/components/admin/ui';
import { cx, focusRing } from '@/components/admin/styles';
import AdminLogin from './AdminLogin';

type NavItem = { name: string; path: string; icon: typeof LayoutDashboard; end?: boolean; match?: string };

// Live sidebar order (AdminLayout chunk) with Dashboard first and Bookings added after Enquiries.
const NAV: NavItem[] = [
  { name: 'Dashboard', path: '/admin', icon: LayoutDashboard, end: true },
  { name: 'Testimonials', path: '/admin/testimonials', icon: MessageSquareQuote },
  { name: 'Class Schedule', path: '/admin/schedule', icon: CalendarClock },
  { name: 'Pricing & Offers', path: '/admin/pricing', icon: IndianRupee },
  { name: 'Coupons', path: '/admin/coupons', icon: Ticket },
  { name: 'Pages', path: '/admin/pages/home', icon: FileText, match: '/admin/pages' },
  { name: 'FAQs', path: '/admin/faqs', icon: CircleHelp },
  { name: 'Blogs', path: '/admin/blog', icon: Newspaper },
  { name: 'Popup Banner', path: '/admin/popup-banner', icon: PanelTop },
  { name: 'Enquiries', path: '/admin/enquiries', icon: Mail },
  { name: 'Bookings', path: '/admin/bookings', icon: Wallet },
  { name: 'Help & Guide', path: '/admin/guide', icon: BookOpen },
];

const ADMIN_KEY = 'ys_admin_user';

function readAdmin(): Pick<AdminUser, 'email' | 'name'> | null {
  try {
    const raw = localStorage.getItem(ADMIN_KEY);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

export default function AdminLayout() {
  return (
    <AdminThemeProvider>
      <ToastProvider>
        <ConfirmProvider>
          <UnsavedChangesProvider>
            <AuthGate />
          </UnsavedChangesProvider>
        </ConfirmProvider>
      </ToastProvider>
    </AdminThemeProvider>
  );
}

type AuthState = 'checking' | 'in' | 'out';

function AuthGate() {
  const [auth, setAuth] = useState<AuthState>(() => (adminToken.get() ? 'checking' : 'out'));
  const [notice, setNotice] = useState<string | null>(null);
  const [admin, setAdmin] = useState(readAdmin);

  const expire = useCallback((message = 'Session expired. Please sign in again.') => {
    adminToken.clear();
    sessionExpiry.clear();
    setNotice(message);
    setAuth('out');
  }, []);

  // 401 from any admin request → back to login.
  useEffect(() => {
    const onUnauthorized = () => {
      sessionExpiry.clear();
      setNotice('Session expired. Please sign in again.');
      setAuth('out');
    };
    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  // Validate a stored token once.
  useEffect(() => {
    if (auth !== 'checking') return;
    const exp = sessionExpiry.get();
    if (exp && exp <= Date.now()) {
      expire();
      return;
    }
    const ctrl = new AbortController();
    adminApi
      .me(ctrl.signal)
      .then((res) => {
        if (res?.admin) {
          setAdmin(res.admin);
          try {
            localStorage.setItem(ADMIN_KEY, JSON.stringify({ email: res.admin.email, name: res.admin.name }));
          } catch {
            /* ignore */
          }
        }
        setAuth('in');
      })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        // 401 is handled by the event; network problems still show the shell (with the backend banner).
        if ((e as { status?: number })?.status === 401) return;
        setAuth('in');
      });
    return () => ctrl.abort();
  }, [auth, expire]);

  const onLoggedIn = (res: LoginResponse) => {
    sessionExpiry.set(res.expiresAt);
    const a = { email: res.admin?.email ?? '', name: res.admin?.name ?? '' };
    setAdmin(a);
    try {
      localStorage.setItem(ADMIN_KEY, JSON.stringify(a));
    } catch {
      /* ignore */
    }
    setNotice(null);
    setAuth('in');
  };

  if (auth === 'out') return <AdminLogin notice={notice} onLoggedIn={onLoggedIn} />;
  if (auth === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-(--admin-bg) text-(--admin-muted)" role="status">
        <Spinner size={28} className="text-(--admin-accent)" />
        <span className="sr-only">Checking your session…</span>
      </div>
    );
  }
  return <Shell admin={admin} onExpired={() => expire()} onSignedOut={() => expire('You have signed out.')} />;
}

function Shell({ admin, onExpired, onSignedOut }: { admin: Pick<AdminUser, 'email' | 'name'> | null; onExpired: () => void; onSignedOut: () => void }) {
  useDocumentTitle('Admin | Yog Sakshi');
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const minutesLeft = useSessionCountdown(onExpired);
  const confirmLeave = useConfirmLeave();
  const [newEnquiries, setNewEnquiries] = useState<number | null>(null);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  // New-enquiry badge (refreshed on navigation, at most every 60 s).
  const [lastSummaryAt, setLastSummaryAt] = useState(0);
  useEffect(() => {
    if (Date.now() - lastSummaryAt < 60_000) return;
    setLastSummaryAt(Date.now());
    adminApi
      .summary()
      .then((s) => setNewEnquiries(s?.enquiries?.new ?? null))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const signOut = async () => {
    if (!(await confirmLeave())) return;
    await adminApi.logout();
    onSignedOut();
  };

  const nav = (
    <nav aria-label="Admin" className="flex-1 overflow-y-auto p-3 md:p-4 space-y-1">
      <a
        href={withBase('/')}
        target="_blank"
        rel="noopener noreferrer"
        className={cx(
          'flex items-center gap-3 px-3 md:px-4 py-2.5 text-sm font-medium text-(--admin-muted) rounded-lg hover:bg-(--admin-hover) hover:text-(--admin-fg) transition-colors mb-3 border border-transparent hover:border-(--admin-line)/50',
          focusRing,
        )}
      >
        <ExternalLink size={18} aria-hidden="true" /> View site
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = item.end ? location.pathname === item.path || location.pathname === `${item.path}/` : location.pathname.startsWith(item.match ?? item.path);
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            aria-current={active ? 'page' : undefined}
            className={cx(
              'flex items-center gap-3 px-3 md:px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 border',
              active ? 'bg-emerald-600/10 text-(--admin-accent) border-emerald-500/20' : 'text-(--admin-muted) hover:bg-(--admin-hover) hover:text-(--admin-fg) border-transparent',
              focusRing,
            )}
          >
            <Icon size={18} aria-hidden="true" className={cx('shrink-0', active ? 'text-(--admin-accent)' : 'text-(--admin-subtle)')} />
            <span className="flex-1">{item.name}</span>
            {item.path === '/admin/enquiries' && newEnquiries ? (
              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white" aria-label={`${newEnquiries} new`}>
                {newEnquiries}
              </span>
            ) : null}
          </NavLink>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="p-3 md:p-4 border-t border-(--admin-line)/50 space-y-1">
      {admin?.email && (
        <p className="px-3 md:px-4 pb-2 text-xs text-(--admin-subtle) truncate" title={admin.email}>
          Signed in as <span className="text-(--admin-muted)">{admin.email}</span>
        </p>
      )}
      <ThemeToggle />
      <button
        type="button"
        onClick={() => void signOut()}
        className={cx(
          'flex items-center gap-3 w-full px-3 md:px-4 py-2.5 text-sm font-medium text-(--admin-danger) rounded-lg hover:bg-red-400/10 transition-colors border border-transparent hover:border-red-400/20 cursor-pointer',
          focusRing,
        )}
      >
        <LogOut size={18} aria-hidden="true" /> Sign Out
      </button>
    </div>
  );

  return (
    <div className="flex flex-col md:flex-row min-h-screen md:h-screen md:overflow-hidden bg-(--admin-bg) text-(--admin-text)">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-emerald-600 focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      {/* Mobile top bar */}
      <div className="md:hidden sticky top-0 z-40 flex items-center justify-between gap-3 bg-(--admin-surface) border-b border-(--admin-line)/50 px-4 py-3">
        <p className="text-lg font-bold bg-gradient-to-r from-(--admin-brand-from) to-(--admin-brand-to) bg-clip-text text-transparent">Yog Sakshi Admin</p>
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-controls="admin-mobile-nav"
          className={cx('inline-flex items-center gap-2 rounded-lg border border-(--admin-line) px-3 py-2 text-sm text-(--admin-body) cursor-pointer', focusRing)}
        >
          {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />} Menu
        </button>
      </div>
      {menuOpen && (
        <div id="admin-mobile-nav" className="md:hidden fixed inset-x-0 top-[57px] bottom-0 z-40 flex flex-col bg-(--admin-surface) overflow-y-auto">
          {nav}
          {footer}
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 bg-(--admin-surface) border-r border-(--admin-line)/50 flex-col h-screen sticky top-0">
        <div className="p-6 border-b border-(--admin-line)/50">
          <p className="text-xl font-bold bg-gradient-to-r from-(--admin-brand-from) to-(--admin-brand-to) bg-clip-text text-transparent">Yog Sakshi Admin</p>
        </div>
        {nav}
        {footer}
      </aside>

      <div id="admin-main" className="relative flex-1 min-w-0 flex flex-col md:h-screen md:overflow-y-auto" tabIndex={-1}>
        <BackendBanner />
        <SessionBanner minutesLeft={minutesLeft} />
        <Suspense fallback={<RouteSkeleton />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}

function RouteSkeleton() {
  return (
    <div className="p-6 space-y-4" role="status" aria-label="Loading">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-4 w-80" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

function ThemeToggle() {
  const { theme, setTheme } = useAdminTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-pressed={theme === 'light'}
      className={cx(
        'flex items-center gap-3 w-full px-3 md:px-4 py-2.5 text-sm font-medium text-(--admin-muted) rounded-lg hover:bg-(--admin-hover) hover:text-(--admin-fg) transition-colors border border-transparent hover:border-(--admin-line)/50 cursor-pointer',
        focusRing,
      )}
    >
      {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
      {theme === 'dark' ? 'Light mode' : 'Dark mode'}
    </button>
  );
}
