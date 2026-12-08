/**
 * Admin sign-in (live AdminLogin look). Rendered by AdminLayout when there is
 * no valid session; `notice` explains why (e.g. "Session expired").
 */
import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useDocumentTitle } from '@/components/SeoHead';
import type { LoginResponse } from '@shared/types';
import { adminApi } from '@/lib/adminApi';
import { errorMessage, isApiError } from '@/lib/api';
import { cx, focusRing } from '@/components/admin/styles';

const inputCls =
  'w-full px-4 py-3 bg-(--admin-surface) border border-(--admin-line) rounded-lg text-(--admin-text) text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 placeholder:text-(--admin-faint)';

export default function AdminLogin({ notice, onLoggedIn }: { notice?: string | null; onLoggedIn?: (res: LoginResponse) => void }) {
  useDocumentTitle('Admin sign in | Yog Sakshi');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      const res = await adminApi.login({ email: email.trim(), password });
      setPassword('');
      onLoggedIn?.(res);
    } catch (err) {
      if (isApiError(err)) {
        if (err.status === 401) setError('Invalid email or password.');
        else if (err.status === 429) setError(err.message || 'Too many login attempts. Wait 15 minutes, then try again.');
        else setError(err.message);
      } else {
        setError(errorMessage(err, 'Server not reachable. Please try again.'));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-(--admin-surface) text-(--admin-text) flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-emerald-600/5 rounded-full blur-3xl" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-teal-600/5 rounded-full blur-3xl" />
      </div>
      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-600/10 border border-emerald-600/20 rounded-2xl mb-4">
            <span className="text-2xl" aria-hidden="true">
              🧘
            </span>
          </div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-(--admin-brand-from) to-(--admin-brand-to) bg-clip-text text-transparent">Yog Sakshi</h1>
          <p className="text-(--admin-subtle) text-sm mt-1">Admin Dashboard</p>
        </div>
        <div className="bg-(--admin-raised) rounded-2xl border border-(--admin-line)/30 p-6 sm:p-8 shadow-2xl">
          <h2 className="text-lg font-semibold text-(--admin-fg) mb-6">Sign in to your account</h2>
          {notice && !error && (
            <div role="status" className="mb-4 px-4 py-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-(--admin-warning) text-sm">
              {notice}
            </div>
          )}
          {error && (
            <div role="alert" className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-lg text-(--admin-danger) text-sm">
              {error}
            </div>
          )}
          <form onSubmit={onSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-(--admin-body) mb-2">
                Email
              </label>
              <input
                type="email"
                id="admin-email"
                autoComplete="username"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={inputCls}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-(--admin-body) mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  id="admin-password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className={cx(inputCls, 'pr-12')}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  aria-label={show ? 'Hide password' : 'Show password'}
                  aria-pressed={show}
                  onClick={() => setShow(!show)}
                  className={cx('absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded text-(--admin-subtle) hover:text-(--admin-body) transition-colors cursor-pointer', focusRing)}
                >
                  {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className={cx(
                'w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 disabled:cursor-not-allowed text-white rounded-lg font-medium text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/20',
                focusRing,
              )}
            >
              {busy ? (
                <>
                  <Loader2 className="animate-spin" size={16} aria-hidden="true" /> Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>
        <p className="text-center text-(--admin-faint) text-xs mt-6">© {new Date().getFullYear()} Yog Sakshi. All rights reserved.</p>
      </div>
    </div>
  );
}
