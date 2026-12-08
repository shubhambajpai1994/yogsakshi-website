/**
 * STATIC DEMO MODE (VITE_DEMO=1, `npm run build:demo`) — used only to publish a clickable
 * preview of the site (e.g. as a Claude artifact) with no backend:
 *  1. API calls are answered in the browser from the bundled live seed data (lib/api.ts →
 *     demo/demoTransport.ts, same routes as `npm run dev:frontend`). Payments run in the
 *     labelled dev mock mode.
 *  2. Root-relative asset paths (/images/..., /Edensor-FREE.otf, favicons) are rewritten to
 *     relative paths, because the preview is served from an unknown sub-path.
 * Never included in the normal build (dynamically imported only when VITE_DEMO=1).
 * OWNER: Platform dev.
 */
import { installBaseFixer } from '@/lib/basePath';

export function installDemo() {
  installBaseFixer({ base: './', links: false });
}
