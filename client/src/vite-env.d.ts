/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * Backend URL override (wins over public/config.js `apiUrl`). Dev default "/exec" (mock or proxied
   * to the backend-gas dev server on :5000). Leave unset for production builds.
   */
  readonly VITE_API_URL?: string;
  /** '1' = static demo build (bundled data, MemoryRouter). See src/demo/installDemo.ts */
  readonly VITE_DEMO?: string;
  /**
   * Optional origin prefixed to site asset paths ("/images/..."), e.g.
   * "https://yogsakshi.com". Leave unset to serve from client/public.
   */
  readonly VITE_ASSET_ORIGIN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
