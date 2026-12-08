/**
 * Data-fetching convention for the whole client (public + admin): NO React
 * Query — use this hook (or call `api.*` / `adminApi.*` directly in event
 * handlers for mutations). Site-wide content comes from `useSiteContent()`.
 *
 *   const { data: faqs, loading, error, reload } = useApi((signal) => api.getFaqs({ signal }), []);
 *
 * - Aborts the in-flight request on unmount / deps change.
 * - `error` is a user-facing string (errorMessage()); `errorObj` keeps the ApiError.
 * - `setData` lets a page update its list optimistically after a mutation.
 *
 * Seeded by the Team Lead; OWNER: Public-frontend dev (admin may import it).
 * Changing the signature: tell both frontend devs.
 */
import { useCallback, useEffect, useRef, useState, type DependencyList, type Dispatch, type SetStateAction } from 'react';
import { errorMessage } from '@/lib/api';

export interface UseApiResult<T> {
  data: T | undefined;
  loading: boolean;
  error: string | null;
  errorObj: unknown;
  /** Re-run the fetcher (keeps current data while loading). */
  reload: () => Promise<void>;
  setData: Dispatch<SetStateAction<T | undefined>>;
}

export function useApi<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: DependencyList,
  opts: { enabled?: boolean } = {},
): UseApiResult<T> {
  const enabled = opts.enabled ?? true;
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(enabled);
  const [errorObj, setErrorObj] = useState<unknown>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const controllerRef = useRef<AbortController | null>(null);

  const run = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    try {
      const result = await fetcherRef.current(controller.signal);
      if (controller.signal.aborted) return;
      setData(result);
      setErrorObj(null);
    } catch (e) {
      if (controller.signal.aborted) return;
      setErrorObj(e);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    void run();
    return () => controllerRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, run, ...deps]);

  return {
    data,
    loading,
    error: errorObj ? errorMessage(errorObj) : null,
    errorObj,
    reload: run,
    setData,
  };
}
