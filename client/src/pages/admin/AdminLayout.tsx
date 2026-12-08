/**
 * Admin shell for /admin/*. The website admin is part of the studio team portal ("Website" tabs, Admin role),
 * so this shell has three modes (components/admin/portalBridge.ts):
 *
 *  - embed       inside the portal's website frame: only the screen (no sidebar / top bar / bottom nav).
 *                Sign-in comes from the portal (single sign-on, website.js); the email + password screen shows
 *                when that fails. Route changes, unsaved changes and "sign in again" go to the portal by postMessage.
 *  - redirect    /admin/<screen> opened directly → the matching portal tab (<base>portal/#/web-<screen>).
 *  - standalone  /admin?standalone=1 (escape hatch, kept for this browser tab) and the demo build: the full
 *                website admin with the portal-style sidebar, phone top bar + bottom nav + "More" sheet.
 *
 * Common: auth gate, backend / session banners, toasts, confirm dialogs, unsaved-changes guard.
 * Look: the studio portal's design system (components/admin/admin.css). OWNER: Admin-frontend dev.
 */
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import {
  BookOpen,
  CalendarClock,
  CircleHelp,
  ExternalLink,
  FileText,
  Filter,
  Flower2,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquareQuote,
  MoreHorizontal,
  Newspaper,
  PanelTop,
  Ticket,
  Wallet,
} from 'lucide-react';
import type { AdminUser, LoginResponse } from '@shared/types';
import { ADMIN_UNAUTHORIZED_EVENT, adminToken } from '@/lib/api';
import { adminApi } from '@/lib/adminApi';
import { useDocumentTitle } from '@/components/SeoHead';
import { AdminThemeProvider, ConfirmProvider, ToastProvider, UnsavedChangesProvider, useConfirmLeave } from '@/components/admin/AdminProviders';
import { BackendBanner, SessionBanner, sessionExpiry, useSessionCountdown } from '@/components/admin/BackendStatus';
import {
  ADMIN_MODE,
  INITIAL_SSO_STATUS,
  IS_EMBED,
  onPortalMessage,
  portalUrlFor,
  postToPortal,
  redirectToPortal,
  ssoNotice,
} from '@/components/admin/portalBridge';
import { IS_DEMO, withBase } from '@/config';
import { Sheet, Skeleton } from '@/components/admin/ui';
import { cx } from '@/components/admin/styles';
import logoUrl from '@/components/admin/assets/logo.svg';
import logoWhiteUrl from '@/components/admin/assets/logo-white.svg';
import '@/components/admin/admin.css';
import AdminLogin from './AdminLogin';

type NavItem = { name: string; short?: string; path: string; icon: typeof LayoutDashboard; end?: boolean; match?: string };

// Same screens and order as the portal's "Website" group (client/portal-addon/website.js).
const NAV: NavItem[] = [
  { name: 'Dashboard', short: 'Home', path: '/admin', icon: LayoutDashboard, end: true },
  { name: 'Bookings', path: '/admin/bookings', icon: Wallet },
  { name: 'Leads', path: '/admin/leads', icon: Filter },
  { name: 'Enquiries', path: '/admin/enquiries', icon: Mail },
  { name: 'Testimonials', path: '/admin/testimonials', icon: MessageSquareQuote },
  { name: 'Class schedule', path: '/admin/schedule', icon: CalendarClock },
  { name: 'Pricing & offers', path: '/admin/pricing', icon: IndianRupee },
  { name: 'Coupons', path: '/admin/coupons', icon: Ticket },
  { name: 'Pages', path: '/admin/pages/home', icon: FileText, match: '/admin/pages' },
  { name: 'FAQs', path: '/admin/faqs', icon: CircleHelp },
  { name: 'Blog', path: '/admin/blog', icon: Newspaper },
  { name: 'Popup banner', path: '/admin/popup-banner', icon: PanelTop },
  { name: 'Help & guide', short: 'Help', path: '/admin/guide', icon: BookOpen },
];
/** Phone bottom nav (standalone): these + More. */
const BNAV = ['/admin', '/admin/bookings', '/admin/enquiries', '/admin/pages/home'];
const ICON = { size: 19, strokeWidth: 1.8, 'aria-hidden': true } as const;

const ADMIN_KEY = 'ys_admin_user';
const SSO_KEY = 'ys_admin_sso'; // set by the portal's website.js when the session came from single sign-on

function readAdmin(): Pick<AdminUser, 'email' | 'name'> | null {
  try {
    const raw = localStorage.getItem(ADMIN_KEY);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

const initials = (s: string) =>
  s
    .replace(/@.*/, '')
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || 'A';

export default function AdminLayout() {
  if (ADMIN_MODE === 'redirect') return <PortalRedirect />;
  return (
    <AdminThemeProvider>
      <ToastProvider>
        <ConfirmProvider>
          <UnsavedChangesProvider onDirtyChange={IS_EMBED ? (dirty) => postToPortal({ type: 'dirty', dirty }) : undefined}>
            <AuthGate />
          </UnsavedChangesProvider>
        </ConfirmProvider>
      </ToastProvider>
    </AdminThemeProvider>
  );
}

/** /admin/<screen> outside the portal → the portal tab for that screen. */
function PortalRedirect() {
  const location = useLocation();
  useDocumentTitle('Admin | Yog Sakshi');
  useEffect(() => {
    redirectToPortal(location.pathname, location.search);
  }, [location.pathname, location.search]);
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontFamily: 'system-ui, sans-serif', color: '#6b6b6b', fontSize: 14 }} role="status">
      <a href={portalUrlFor(location.pathname)} style={{ color: 'inherit' }}>
        Opening the studio portal…
      </a>
    </div>
  );
}

type AuthState = 'checking' | 'in' | 'out' | 'sso';

function AuthGate() {
  const [auth, setAuth] = useState<AuthState>(() => (adminToken.get() ? 'checking' : IS_EMBED && INITIAL_SSO_STATUS == null ? 'sso' : 'out'));
  const [notice, setNotice] = useState<string | null>(() => (INITIAL_SSO_STATUS != null && !adminToken.get() ? ssoNotice(INITIAL_SSO_STATUS) : null));
  const [admin, setAdmin] = useState(readAdmin);

  const expire = useCallback((message = 'Session expired. Please sign in again.') => {
    adminToken.clear();
    sessionExpiry.clear();
    setNotice(message);
    setAuth(IS_EMBED ? 'sso' : 'out');
  }, []);

  // 401 from any admin request → back to login (in the portal: first ask the portal for a fresh sign-on).
  useEffect(() => {
    const onUnauthorized = () => {
      sessionExpiry.clear();
      setNotice('Session expired. Please sign in again.');
      setAuth(IS_EMBED ? 'sso' : 'out');
    };
    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  // Embed: single sign-on through the portal (website.js exchanges the portal session for a website token).
  useEffect(() => {
    if (auth !== 'sso') return;
    const off = onPortalMessage((m) => {
      if (m.type !== 'sso') return;
      if (m.ok && adminToken.get()) {
        setNotice(null);
        setAuth('checking');
      } else {
        setNotice(ssoNotice(m.status, m.error));
        setAuth('out');
      }
    });
    postToPortal({ type: 'signin-needed', reason: adminToken.get() ? 'unauthorized' : 'no-token' });
    const t = window.setTimeout(() => {
      setNotice(ssoNotice(502));
      setAuth('out');
    }, 35_000);
    return () => {
      off();
      window.clearTimeout(t);
    };
  }, [auth]);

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
          // the portal may have stored a friendlier name (the studio user's) — keep it
          setAdmin((prev) => ({ email: res.admin.email, name: (localStorage.getItem(SSO_KEY) && prev?.name) || res.admin.name }));
          try {
            const prev = readAdmin();
            localStorage.setItem(ADMIN_KEY, JSON.stringify({ email: res.admin.email, name: (localStorage.getItem(SSO_KEY) && prev?.name) || res.admin.name }));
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
      localStorage.removeItem(SSO_KEY);
    } catch {
      /* ignore */
    }
    setNotice(null);
    setAuth('in');
  };

  useEmbedChrome();

  // Embed, not signed in yet: a Website tab clicked in the portal still moves this frame to that screen.
  const navigate = useNavigate();
  useEffect(() => {
    if (!IS_EMBED || auth === 'in') return;
    return onPortalMessage((m) => {
      if (m.type === 'navigate' && typeof m.path === 'string' && /^\/admin(\/|\?|$)/.test(m.path)) navigate(m.path, { replace: true });
    });
  }, [auth, navigate]);

  if (auth === 'out') return <AdminLogin notice={notice} onLoggedIn={onLoggedIn} />;
  if (auth === 'checking' || auth === 'sso') {
    return (
      <div className="ys-boot" role="status">
        <img src={logoUrl} alt="Yog Sakshi Studio" />
        <span className="ys-spin" aria-hidden="true" />
        <span className={auth === 'sso' ? 'ys-boot-note' : 'sr-only'}>{auth === 'sso' ? 'Signing you in with your studio account…' : 'Checking your session…'}</span>
      </div>
    );
  }
  if (IS_EMBED) return <EmbedShell onExpired={() => expire()} />;
  return <Shell admin={admin} onExpired={() => expire()} onSignedOut={() => expire('You have signed out.')} />;
}

/** Embed mode: <html data-admin-embed> (CSS hooks) and "ready" for the portal. */
function useEmbedChrome() {
  useLayoutEffect(() => {
    if (!IS_EMBED) return;
    const el = document.documentElement;
    el.dataset.adminEmbed = '';
    postToPortal({ type: 'ready' });
    return () => {
      delete el.dataset.adminEmbed;
    };
  }, []);
}

/** The screen alone, inside the portal's website frame. */
function EmbedShell({ onExpired }: { onExpired: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const confirmLeave = useConfirmLeave();
  const minutesLeft = useSessionCountdown(onExpired);
  useDocumentTitle('Website | Yog Sakshi Admin');

  const here = location.pathname + location.search;
  const hereRef = useRef(here);
  hereRef.current = here;

  // Tell the portal where we are (it highlights the matching Website tab).
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    q.delete('embed');
    q.delete('sso');
    const qs = q.toString();
    postToPortal({ type: 'route', path: location.pathname + (qs ? `?${qs}` : ''), title: document.title });
  }, [location.pathname, location.search]);

  // The portal asks for another screen (a Website tab was clicked): same guard as an in-app link.
  useEffect(
    () =>
      onPortalMessage((m) => {
        if (m.type !== 'navigate' || typeof m.path !== 'string' || !/^\/admin(\/|\?|$)/.test(m.path)) return;
        if (m.path === hereRef.current) return;
        void confirmLeave().then((ok) => {
          if (ok) navigate(m.path);
          else postToPortal({ type: 'route', path: hereRef.current }); // stayed: the portal re-selects this tab
        });
      }),
    [confirmLeave, navigate],
  );

  return (
    <div className="ys-shell is-embed">
      <div id="admin-main" className="ys-main" tabIndex={-1}>
        <div className="ys-banners">
          <BackendBanner />
          <SessionBanner minutesLeft={minutesLeft} />
        </div>
        <Suspense fallback={<RouteSkeleton />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}

/** Standalone website admin (escape hatch / demo build): portal-style sidebar, phone top bar + bottom nav. */
function Shell({ admin, onExpired, onSignedOut }: { admin: Pick<AdminUser, 'email' | 'name'> | null; onExpired: () => void; onSignedOut: () => void }) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const minutesLeft = useSessionCountdown(onExpired);
  const confirmLeave = useConfirmLeave();
  const [newEnquiries, setNewEnquiries] = useState<number | null>(null);
  useDocumentTitle('Admin | Yog Sakshi');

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

  const isActive = (item: NavItem) =>
    item.end ? location.pathname === item.path || location.pathname === `${item.path}/` : location.pathname.startsWith(item.match ?? item.path);
  const navBadge = (item: NavItem) => (item.path === '/admin/enquiries' && newEnquiries ? String(newEnquiries) : '');

  const adminName = admin?.name?.trim() || 'Admin';
  const me = (
    <div className="ys-me">
      <span className="ys-avatar" aria-hidden="true">
        {initials(admin?.name?.trim() || admin?.email || 'Admin')}
      </span>
      <div className="who">
        <b title={admin?.email}>{adminName}</b>
        <span title={admin?.email}>{admin?.email ? admin.email : 'Website admin'}</span>
      </div>
      <button type="button" onClick={() => void signOut()} title="Sign out of the admin" aria-label="Sign out of the admin">
        <LogOut aria-hidden="true" />
      </button>
    </div>
  );

  const badge = (n: string, label: string) =>
    n ? (
      <span className="badge" aria-label={`${n} ${label}`}>
        {n}
      </span>
    ) : null;

  const navLinks = () => (
    <>
      <div className="group">Website</div>
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        return (
          <Link key={item.path} to={item.path} className={cx(active && 'on')} aria-current={active ? 'page' : undefined}>
            <Icon {...ICON} />
            <span>{item.name}</span>
            {badge(navBadge(item), 'new')}
          </Link>
        );
      })}
      <a href={withBase('/')} target="_blank" rel="noopener noreferrer">
        <ExternalLink {...ICON} />
        <span>View website</span>
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      {!IS_DEMO && (
        <a href={portalUrlFor(location.pathname)}>
          <Flower2 {...ICON} />
          <span>Open in the studio portal</span>
        </a>
      )}
    </>
  );

  const moreBadge = NAV.filter((n) => !BNAV.includes(n.path)).reduce((a, n) => a + (parseInt(navBadge(n), 10) || 0), 0);

  return (
    <div className="ys-shell">
      <a href="#admin-main" className="ys-skip ys-btn sm">
        Skip to content
      </a>

      {/* Desktop sidebar (portal .side) */}
      <aside className="ys-side">
        <img className="wordmark" src={logoWhiteUrl} alt="Yog Sakshi Studio" />
        <nav className="ys-nav" aria-label="Admin">
          {navLinks()}
        </nav>
        <div className="foot">{me}</div>
      </aside>

      <div id="admin-main" className="ys-main" tabIndex={-1}>
        {/* Phone top bar (portal .mbar) */}
        <div className="ys-mbar">
          <img src={logoUrl} alt="Yog Sakshi Studio" />
          <span className="sp" />
          <button type="button" className="ys-avatar" onClick={() => setMenuOpen(true)} aria-label="Menu" aria-haspopup="dialog" aria-expanded={menuOpen}>
            {initials(admin?.name?.trim() || admin?.email || 'Admin')}
          </button>
        </div>

        <div className="ys-banners">
          <BackendBanner />
          <SessionBanner minutesLeft={minutesLeft} />
        </div>

        <Suspense fallback={<RouteSkeleton />}>
          <Outlet />
        </Suspense>
      </div>

      {/* Phone bottom nav (portal .bnav) */}
      <nav className="ys-bnav" aria-label="Quick links">
        {BNAV.map((p) => {
          const item = NAV.find((n) => n.path === p)!;
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link key={p} to={p} className={cx(active && 'on')} aria-current={active ? 'page' : undefined}>
              <Icon {...ICON} />
              <span>{item.short ?? item.name}</span>
              {badge(navBadge(item), 'new')}
            </Link>
          );
        })}
        <button type="button" onClick={() => setMenuOpen(true)} aria-haspopup="dialog" aria-expanded={menuOpen}>
          <MoreHorizontal {...ICON} />
          <span>More</span>
          {badge(moreBadge ? String(moreBadge) : '', 'waiting')}
        </button>
      </nav>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} label="Menu">
        {me}
        <nav className="ys-nav" aria-label="Admin">
          {navLinks()}
        </nav>
      </Sheet>
    </div>
  );
}

function RouteSkeleton() {
  return (
    <div className="space-y-4 px-4 py-6 md:px-9" role="status" aria-label="Loading">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
