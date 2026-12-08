/**
 * Admin sign-in, in the studio portal's split "Welcome back" layout (portal .login: dark breathing-lotus
 * art panel + form). Rendered by AdminLayout when there is no valid session; `notice` explains why
 * (e.g. "Session expired", or why the studio portal's single sign-on did not work). Website admin login =
 * email + password against the website backend. Inside the studio portal (embed mode) this screen only shows
 * when single sign-on fails; the portal itself signs in with email + PIN.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useDocumentTitle } from '@/components/SeoHead';
import type { LoginResponse } from '@shared/types';
import { adminApi } from '@/lib/adminApi';
import { errorMessage, isApiError } from '@/lib/api';
import { IS_EMBED, portalUrlFor } from '@/components/admin/portalBridge';
import { IS_DEMO } from '@/config';
import { Notice, Spinner } from '@/components/admin/ui';
import { cx, inputCls, labelCls } from '@/components/admin/styles';
import logoUrl from '@/components/admin/assets/logo.svg';
import logoWhiteUrl from '@/components/admin/assets/logo-white.svg';
import lotusWhiteUrl from '@/components/admin/assets/lotus-white.svg';

export default function AdminLogin({ notice, onLoggedIn }: { notice?: string | null; onLoggedIn?: (res: LoginResponse) => void }) {
  useDocumentTitle('Admin sign in | Yog Sakshi');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [inhale, setInhale] = useState(true);

  useEffect(() => {
    const t = window.setInterval(() => setInhale((v) => !v), 4000);
    return () => window.clearInterval(t);
  }, []);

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
    <div className="ys-login">
      <div className="ys-login-art" aria-hidden="true">
        <img className="wordmark" src={logoWhiteUrl} alt="" />
        <div className="ys-breath">
          <div className="ys-breath-ring">
            <img src={lotusWhiteUrl} alt="" />
          </div>
          <div className="ys-breath-word">{inhale ? 'Inhale' : 'Exhale'}</div>
        </div>
        <div>
          <blockquote>Your studio and your website, in one calm place.</blockquote>
          <div className="foot">Studio portal · pages · bookings · offers · enquiries</div>
        </div>
      </div>
      <div className="ys-login-form">
        <form className="ys-login-card" onSubmit={onSubmit} noValidate autoComplete="on">
          <img className="mobile-logo" src={logoUrl} alt="Yog Sakshi Studio" />
          <h1>Welcome back</h1>
          <p className="sub">Sign in to the website admin with your email and password.</p>
          {notice && !error && (
            <Notice className="mb-5" role="status">
              {notice}
            </Notice>
          )}
          <div className="field">
            <label htmlFor="admin-email" className={labelCls}>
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
              aria-invalid={error && !email.trim() ? true : undefined}
              className={inputCls}
              placeholder="you@example.com"
            />
          </div>
          <div className="field">
            <label htmlFor="admin-password" className={labelCls}>
              Password
            </label>
            <div className="ys-pin-wrap">
              <input
                type={show ? 'text' : 'password'}
                id="admin-password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                aria-invalid={error && !password ? true : undefined}
                className={inputCls}
                placeholder="••••••••"
              />
              <button type="button" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}>
                {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={busy} className={cx('ys-btn full', busy && 'cursor-wait')}>
            {busy ? (
              <>
                <Spinner size={15} /> Signing in...
              </>
            ) : (
              <>
                Sign In <ArrowRight size={16} aria-hidden="true" />
              </>
            )}
          </button>
          <div className="err" role="alert">
            {error}
          </div>
          {IS_EMBED ? (
            <div className="hint">This signs in to the website screens only. Your studio portal sign-in stays as it is.</div>
          ) : IS_DEMO ? null : (
            <div className="hint">
              The website admin is part of the studio portal.{' '}
              <a href={portalUrlFor()}>Open the studio portal</a> and sign in with your email and PIN.
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
