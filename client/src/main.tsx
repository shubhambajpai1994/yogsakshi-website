import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router';
import App from './App';
import ScrollManager from './components/layout/ScrollManager';
import SeoHead from './components/SeoHead';
import { BASE_URL, IS_DEMO, ROUTER_BASENAME } from './config';
import { SiteContentProvider } from './hooks/useSiteContent';
import { installBaseFixer } from './lib/basePath';
import './index.css';

async function boot() {
  let Router: (p: { children: ReactNode }) => ReactNode = ({ children }) => (
    <BrowserRouter basename={ROUTER_BASENAME}>{children}</BrowserRouter>
  );
  let extras: ReactNode = null;

  if (IS_DEMO) {
    // Static preview build only (npm run build:demo) — see src/demo/installDemo.ts.
    const [{ installDemo }, { default: DemoLinkInterceptor }] = await Promise.all([
      import('./demo/installDemo'),
      import('./demo/DemoLinkInterceptor'),
    ]);
    installDemo();
    Router = ({ children }) => <MemoryRouter initialEntries={['/']}>{children}</MemoryRouter>;
    extras = <DemoLinkInterceptor />;
  } else if (ROUTER_BASENAME) {
    // GitHub Pages sub-path deploy ("/<repo>/"): prefix root-relative assets/links at runtime.
    installBaseFixer({ base: BASE_URL, links: true });
    // Pages serves pre-rendered "about/index.html" as "/<repo>/about/" — show the canonical URL.
    const { pathname, search, hash } = window.location;
    if (pathname.length > BASE_URL.length && pathname.endsWith('/')) {
      window.history.replaceState(window.history.state, '', pathname.replace(/\/+$/, '') + search + hash);
    }
  }

  // Same provider order as the live site: ScrollToTop → SiteContentProvider → SeoHead → app shell.
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Router>
        {extras}
        <ScrollManager />
        <SiteContentProvider>
          <SeoHead />
          <App />
        </SiteContentProvider>
      </Router>
    </StrictMode>,
  );
}

void boot();
