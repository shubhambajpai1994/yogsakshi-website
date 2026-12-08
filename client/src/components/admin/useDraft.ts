/**
 * Keeps unsaved form changes in sessionStorage (this tab only), so they
 * survive a session expiry / sign-in again (live "Unsaved changes found").
 */
import { useCallback, useEffect, useState } from 'react';

const PREFIX = 'yogsakshi.admin.draft.';

interface Stored<T> {
  form: T;
  base: string;
  savedAt: string;
}

/**
 * @param key   screen id, e.g. "page:home"
 * @param form  current form (null while loading)
 * @param base  JSON of the last saved state the draft was made from
 * @param dirty whether form differs from saved
 */
export function useSessionDraft<T>(key: string, form: T | null, base: string | null, dirty: boolean) {
  const storageKey = PREFIX + key;
  const [found, setFound] = useState<Stored<T> | null>(null);

  // Look for a draft once the saved state is known.
  useEffect(() => {
    if (base === null) return;
    try {
      const raw = sessionStorage.getItem(storageKey);
      const parsed = raw ? (JSON.parse(raw) as Stored<T>) : null;
      setFound(parsed && parsed.form && JSON.stringify(parsed.form) !== base ? parsed : null);
    } catch {
      setFound(null);
    }
    // only on load / page switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, base === null]);

  // Persist while dirty (debounced), clear when clean.
  useEffect(() => {
    if (form === null || base === null || found) return;
    const t = window.setTimeout(() => {
      try {
        if (dirty) sessionStorage.setItem(storageKey, JSON.stringify({ form, base, savedAt: new Date().toISOString() } satisfies Stored<T>));
        else sessionStorage.removeItem(storageKey);
      } catch {
        /* storage full / private mode */
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [form, base, dirty, storageKey, found]);

  const discard = useCallback(() => {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
    setFound(null);
  }, [storageKey]);

  const take = useCallback((): T | null => {
    const f = found?.form ?? null;
    setFound(null);
    return f;
  }, [found]);

  return { draft: found, takeDraft: take, discardDraft: discard };
}
