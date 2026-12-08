import fs from 'node:fs';
import path from 'node:path';
import type { Connect, Plugin } from 'vite';
import { handleMock } from './mockRoutes';

/**
 * FRONTEND-ONLY DEV MODE (`npm run dev:frontend`, env MOCK_API=1).
 * Answers the API at `/exec` with the SAME envelope protocol as the Apps Script backend
 * (docs/backend-gas.md §1: `GET /exec?path=…`, `POST /exec` text/plain JSON `{method,path,query,body,token}`
 * → `{ok,status,data}` / `{ok:false,status,error,code}`), using research/seed-data.json (exact live data).
 * So the real client transport (lib/api.ts) is exercised without the backend.
 * Payment endpoints return dev-mock responses (no real money, no Razorpay).
 * Nothing here ships in a production build. OWNER: Platform dev.
 */
export function mockApi(opts: { seedFile: string; mountPath?: string }): Plugin {
  const mount = opts.mountPath ?? '/exec';
  const load = () => JSON.parse(fs.readFileSync(path.resolve(opts.seedFile), 'utf8')) as Record<string, any>;

  const send = (res: Parameters<Connect.NextHandleFunction>[1], status: number, body: unknown) => {
    const envelope =
      status < 400
        ? { ok: true, status, data: body }
        : {
            ok: false,
            status,
            error: (body as { error?: string })?.error ?? `Request failed (${status})`,
            code: (body as { code?: string })?.code ?? (status === 404 ? 'NOT_FOUND' : status === 501 ? 'NOT_IMPLEMENTED' : 'INTERNAL'),
          };
    res.statusCode = 200; // like Apps Script: always 200, status lives in the envelope
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(envelope));
  };

  const readBody = (req: Connect.IncomingMessage) =>
    new Promise<any>((resolve) => {
      let raw = '';
      req.on('data', (c) => (raw += c));
      req.on('end', () => {
        try {
          resolve(raw ? JSON.parse(raw) : {});
        } catch {
          resolve({});
        }
      });
    });

  const middleware: Connect.NextHandleFunction = async (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname !== mount) return next();
    const seed = load();
    if (req.method === 'GET') {
      const target = new URL(url.searchParams.get('path') || '/', 'http://x');
      const r = handleMock('GET', target.pathname.replace(/\/$/, '') || '/', {}, seed);
      return send(res, r.status, r.body);
    }
    if (req.method === 'POST') {
      const env = await readBody(req);
      const method = String(env.method ?? 'GET').toUpperCase();
      const p = String(env.path ?? '/').replace(/\/$/, '');
      const r = handleMock(method, p, env.body ?? {}, seed);
      return send(res, r.status, r.body);
    }
    return send(res, 405, { error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  };
  return {
    name: 'mock-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
