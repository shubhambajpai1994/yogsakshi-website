import { useEffect } from 'react';
import { useLocation } from 'react-router';

/**
 * Live `ScrollToTop` (docs/_spec/11-misc.md §M.2): instant jump to top on navigation,
 * or to the `#hash` target once the lazy page has rendered it (MutationObserver).
 * Targets handle the fixed-header offset themselves (e.g. #pricing-plans has scroll-mt-24).
 */
export default function ScrollManager() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    let id: string;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      window.scrollTo(0, 0);
      return;
    }
    const tryScroll = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ block: 'start', behavior: 'auto' });
        return true;
      }
      return false;
    };
    if (tryScroll()) return;
    window.scrollTo(0, 0);
    const mo = new MutationObserver(() => {
      if (tryScroll()) mo.disconnect();
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [pathname, hash, key]);

  return null;
}
