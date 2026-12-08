/**
 * Backend reachability + session expiry banners for the admin shell.
 */
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Clock, RefreshCw, WifiOff } from 'lucide-react';
import { useBackendStatus } from '@/lib/api';
import { btnSecondary, cx } from './styles';
import { Spinner } from './ui';

/** Banner for the platform's backend status (api.ts useBackendStatus). */
export function BackendBanner() {
  const { status, checking, recheck } = useBackendStatus({ pollMs: 120_000 });
  if (!status || status.state === 'ok') return null;
  const demo = status.state === 'demo';
  const down = status.state === 'unreachable' || status.state === 'not-configured';
  const title = demo ? 'Preview build.' : status.state === 'not-configured' ? 'Backend not connected.' : down ? 'Backend not reachable.' : 'Backend problem.';
  return (
    <div role={demo ? 'status' : 'alert'} className={cx('ys-banner flex-wrap items-center', demo ? 'info' : down ? 'bad' : '')}>
      {down ? <WifiOff aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}
      <p className="min-w-0 flex-1">
        <strong>{title}</strong> {status.message}
      </p>
      {!demo && (
        <button type="button" className={cx(btnSecondary, 'sm')} onClick={() => void recheck()} disabled={checking}>
          {checking ? <Spinner size={14} /> : <RefreshCw size={14} aria-hidden="true" />} Check again
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Session expiry                                                            */
/* ------------------------------------------------------------------------ */

const EXPIRES_KEY = 'ys_admin_expires';

export const sessionExpiry = {
  get(): number | null {
    try {
      const v = Number(localStorage.getItem(EXPIRES_KEY));
      return Number.isFinite(v) && v > 0 ? v : null;
    } catch {
      return null;
    }
  },
  set(iso: string | undefined | null): void {
    try {
      const t = iso ? Date.parse(iso) : NaN;
      if (Number.isFinite(t)) localStorage.setItem(EXPIRES_KEY, String(t));
      else localStorage.removeItem(EXPIRES_KEY);
    } catch {
      /* ignore */
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(EXPIRES_KEY);
    } catch {
      /* ignore */
    }
  },
};

/** Minutes left in the session (null = unknown); calls onExpired once when it runs out. */
export function useSessionCountdown(onExpired: () => void): number | null {
  const [left, setLeft] = useState<number | null>(() => {
    const t = sessionExpiry.get();
    return t ? Math.ceil((t - Date.now()) / 60000) : null;
  });
  const cb = useRef(onExpired);
  cb.current = onExpired;
  useEffect(() => {
    const tick = () => {
      const t = sessionExpiry.get();
      if (!t) return setLeft(null);
      const ms = t - Date.now();
      setLeft(Math.ceil(ms / 60000));
      if (ms <= 0) cb.current();
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return left;
}

export function SessionBanner({ minutesLeft }: { minutesLeft: number | null }) {
  if (minutesLeft === null || minutesLeft > 10 || minutesLeft <= 0) return null;
  return (
    <div role="status" className="ys-banner items-center">
      <Clock aria-hidden="true" />
      <p className="min-w-0 flex-1">
        Your admin session ends in {minutesLeft} minute{minutesLeft === 1 ? '' : 's'}. Save your work now; you will need to sign in again afterwards.
      </p>
    </div>
  );
}
