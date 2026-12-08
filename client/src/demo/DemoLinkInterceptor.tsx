/**
 * STATIC DEMO MODE only: the preview runs inside a MemoryRouter (the host page's URL can't
 * carry paths), so plain <a href="/about"> links (used on live for some links) are routed
 * in-app instead of reloading the page. OWNER: Team Lead.
 */
import { useEffect } from 'react';
import { useNavigate } from 'react-router';

export default function DemoLinkInterceptor() {
  const navigate = useNavigate();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      const href = a?.getAttribute('href');
      if (!a || !href || a.target === '_blank') return;
      if (!href.startsWith('/') || href.startsWith('//') || /^\/(images|Edensor|favicon|apple-touch)/.test(href)) return;
      e.preventDefault();
      navigate(href);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [navigate]);
  // Small label so the preview is never mistaken for the live site.
  return (
    <div className="fixed bottom-3 left-3 z-[2000] rounded-full bg-[#3E4939]/90 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-white shadow-lg pointer-events-none">
      Preview build · payments in test mode
    </div>
  );
}
