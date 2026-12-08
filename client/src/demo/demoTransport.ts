/**
 * STATIC DEMO MODE only (VITE_DEMO=1): answers every API call in the browser from the bundled live
 * seed via the same pure routes as `npm run dev:frontend` (vite/mockRoutes.ts). Payments run in the
 * labelled dev mock mode. Loaded lazily by lib/api.ts, never part of the normal/Pages build.
 * OWNER: Platform dev.
 */
import seed from '../../../research/seed-data.json';
import { handleMock } from '../../vite/mockRoutes';

export async function demoRequest(method: string, path: string, body: unknown): Promise<{ status: number; body: unknown }> {
  await new Promise((r) => setTimeout(r, method === 'GET' ? 30 : 400)); // feel like a network call
  return handleMock(method, path, body ?? {}, seed as Record<string, unknown>);
}
