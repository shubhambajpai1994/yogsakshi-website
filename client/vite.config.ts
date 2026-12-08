import { execSync } from 'node:child_process';
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { SITE_ORIGIN } from '../shared/seo';
import { liveAssetFallback } from './vite/liveAssetFallback';
import { mockApi } from './vite/mockApi';
import { portalStatic } from './vite/portal';
import { staticSite } from './vite/staticSite';

/**
 * Build modes (OWNER: Platform dev):
 *  - `vite build`                 base "/"  → client/dist   (custom domain, e.g. yogsakshi.com)
 *  - `PAGES=1 vite build`         base PAGES_BASE (default "/yogsakshi-website/") → client/dist (GitHub Pages)
 *  - `VITE_DEMO=1 vite build`     base "./" → client/dist-demo (static preview, API answered in-browser)
 * Dev: `/exec` is the API (VITE_API_URL default "/exec"): served by the mock (MOCK_API=1,
 * `npm run dev:frontend`) or proxied to the backend-gas dev server on :5000 (`npm run dev`).
 */
const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const MOCK_API = process.env.MOCK_API === '1';
const DEMO = process.env.VITE_DEMO === '1';
const PAGES = process.env.PAGES === '1';

/** "/repo" | "repo/" | "/" → "/repo/" | "/" */
function normaliseBase(v: string | undefined): string {
  const s = (v ?? '').trim().replace(/^\/+|\/+$/g, '');
  return s ? `/${s}/` : '/';
}
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1];
const BASE = DEMO ? './' : PAGES ? normaliseBase(process.env.PAGES_BASE ?? repoName ?? 'yogsakshi-website') : '/';

/** GitHub owner from the Actions env, else from `git remote get-url origin` (local builds). */
function githubOwner(): string | undefined {
  const fromEnv = process.env.GITHUB_REPOSITORY_OWNER ?? process.env.GITHUB_REPOSITORY?.split('/')[0];
  if (fromEnv) return fromEnv;
  try {
    const url = execSync('git remote get-url origin', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return url.match(/github\.com[:/]([^/]+)\//)?.[1];
  } catch {
    return undefined;
  }
}

/**
 * Public site URL (no trailing slash) for canonical/og/sitemap/robots:
 * SITE_URL if set (custom domain, e.g. https://yogsakshi.com), else for the Pages build the GitHub
 * Pages address https://<owner>.github.io/<repo>, else https://yogsakshi.com.
 */
function siteUrl(): string {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '');
  if (PAGES) {
    const owner = githubOwner();
    if (owner) return `https://${owner.toLowerCase()}.github.io${BASE.replace(/\/$/, '')}`;
    console.warn('[pages] GitHub owner unknown (no GITHUB_REPOSITORY / git remote): canonical URLs use SITE_URL default ' + SITE_ORIGIN);
  }
  return SITE_ORIGIN;
}

const API_TARGET = process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:5000';
const apiProxy = {
  '/exec': { target: API_TARGET, changeOrigin: true },
  // dev only: mock studio portal API of backend-gas/dev/server.mjs (PORTAL_DEV_API_URL, see vite/portal.ts)
  '/__portal': { target: API_TARGET, changeOrigin: true },
};

export default defineConfig(({ command }) => {
  // Dev server talks to "/exec" (mock or proxy) unless VITE_API_URL points elsewhere.
  if (command === 'serve' && !process.env.VITE_API_URL) process.env.VITE_API_URL = '/exec';

  return {
    base: BASE,
    plugins: [
      react(),
      tailwindcss(),
      liveAssetFallback({ publicDir: r('./public') }),
      // Studio team portal at <base>portal/ (portal-upstream/ + portal-addon/, see vite/portal.ts); not in the demo build.
      portalStatic({ emit: !DEMO }),
      // Frontend-only mode: answer /exec from research/seed-data.json with the Apps Script envelope protocol.
      ...(MOCK_API ? [mockApi({ seedFile: r('../research/seed-data.json') })] : []),
      staticSite({ siteUrl: siteUrl(), seedFile: r('../research/seed-data.json'), prerender: !DEMO }),
    ],
    resolve: {
      alias: {
        '@': r('./src'),
        '@shared': r('../shared'),
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: MOCK_API ? undefined : apiProxy,
      fs: { allow: [r('..')] },
    },
    preview: {
      port: 4173,
      proxy: apiProxy,
    },
    build: {
      outDir: DEMO ? 'dist-demo' : 'dist',
      emptyOutDir: true,
      sourcemap: !DEMO && !PAGES,
      chunkSizeWarningLimit: 800,
      // Same vendor split as the live build: vendor-react, vendor-motion, vendor-icons (+ rolldown-runtime).
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            if (/[\\/]node_modules[\\/](react|react-dom|react-router|scheduler|cookie|set-cookie-parser)[\\/]/.test(id)) return 'vendor-react';
            if (/[\\/]node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/.test(id)) return 'vendor-motion';
            if (/[\\/]node_modules[\\/]lucide-react[\\/]/.test(id)) return 'vendor-icons';
            return undefined;
          },
        },
      },
    },
  };
});
