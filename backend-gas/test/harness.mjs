/**
 * Test harness: runs the real dist/Code.gs bundle against the in-memory Google
 * backend (test/lib/backend.mjs) and a fake Razorpay.
 *
 *   const h = await createHarness({ props: {...}, razorpay: true });
 *   h.setup();                                  // runs setup() like the owner would
 *   h.get('/site-content')                      // GET ?path=…   → envelope
 *   h.api('POST', '/enquiries', { body })       // POST {method,path,body,token}
 *   await h.concurrent([...jobs])               // real interleaving via worker pool
 *
 * Direct mode: each execution runs synchronously in a fresh vm context on this thread.
 * Worker mode: a pool of up to 30 workers (Apps Script's simultaneous-execution limit)
 * whose service calls are synchronous RPCs into the shared backend on this thread.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { MessageChannel, Worker } from 'node:worker_threads';
import { GoogleBackend } from './lib/backend.mjs';
import { FakeRazorpay } from './lib/fakeRazorpay.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const BUNDLE_PATH = join(here, '..', 'dist', 'Code.gs');
const FACADE_PATH = join(here, 'lib', 'gas-facade.js');

export const ADMIN = { email: 'admin@yogsakshi.local', password: 'Correct-Horse-42!' };
export const RZP_KEYS = { keyId: 'rzp_test_AbCdEf1234567890', secret: 'rzp_secret_test_0123456789abcdef' };

let compiled = null;
function scripts() {
  if (!compiled) {
    compiled = {
      facade: new vm.Script(readFileSync(FACADE_PATH, 'utf8'), { filename: 'gas-facade.js' }),
      bundle: new vm.Script(readFileSync(BUNDLE_PATH, 'utf8'), { filename: 'Code.gs' }),
    };
  }
  return compiled;
}

export function createHarness(opts = {}) {
  const props = { ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.password, ...(opts.props || {}) };
  if (opts.razorpay) Object.assign(props, { RAZORPAY_KEY_ID: RZP_KEYS.keyId, RAZORPAY_KEY_SECRET: RZP_KEYS.secret });
  if (opts.mock) props.ALLOW_MOCK_PAYMENTS = 'true';
  const backend = opts.backend || new GoogleBackend({ props, verbose: !!process.env.GAS_VERBOSE });
  const razorpay = new FakeRazorpay({ ...RZP_KEYS, now: () => backend.now() });
  backend.fetchRoutes.push({ test: (u) => u.startsWith('https://api.razorpay.com/'), handle: (req) => razorpay.handle(req) });
  backend.fetchRoutes.push({ test: (u) => u.startsWith('https://api.brevo.com/'), handle: () => ({ code: 201, body: '{"messageId":"x"}' }) });
  let seq = 0;
  const escapedErrors = [];

  /** Run one execution synchronously (fresh globals, like Apps Script). */
  function run(fn, arg) {
    const execId = 'd' + ++seq;
    const host = {
      mode: 'direct',
      clockOffset: backend.clockOffset,
      call: (op, args) => backend.handle(op, args, execId),
      acquire: () => backend.handle('lock.acquire', {}, execId).ok,
      log: (msg) => backend.handle('log', { msg }, execId),
    };
    const { facade, bundle } = scripts();
    const t0 = performance.now();
    let result;
    let escaped = null;
    try {
      const ctx = vm.createContext({ __host: host });
      facade.runInContext(ctx);
      bundle.runInContext(ctx);
      if (typeof ctx[fn] !== 'function') throw new Error('No function ' + fn);
      const out = ctx[fn](arg);
      result = out && typeof out.getContent === 'function' ? out.getContent() : out;
    } catch (e) {
      escaped = e;
      escapedErrors.push(e);
    }
    const calls = backend.endExec(execId);
    const ms = performance.now() - t0;
    if (escaped && !opts.allowEscape) throw escaped;
    return { result, calls, ms, escaped };
  }

  function parseEnvelope(raw) {
    const env = JSON.parse(raw);
    if (typeof env !== 'object' || typeof env.ok !== 'boolean' || typeof env.status !== 'number') throw new Error('Not an envelope: ' + raw.slice(0, 200));
    return env;
  }

  const getEvent = (path, extra = {}) => ({ parameter: { path, ...extra }, parameters: {}, queryString: 'path=' + encodeURIComponent(path), contentLength: -1 });
  const postEvent = (payload) => {
    const contents = typeof payload === 'string' ? payload : JSON.stringify(payload);
    return { parameter: {}, parameters: {}, postData: { contents, type: 'text/plain', length: contents.length, name: 'postData' }, contentLength: contents.length };
  };

  const h = {
    backend,
    razorpay,
    escapedErrors,
    run,
    setup() {
      return run('setup').result;
    },
    checkSetup() {
      return run('checkSetup').result;
    },
    reconcile() {
      return run('reconcilePayments').result;
    },
    get(path, extra) {
      const r = run('doGet', getEvent(path, extra));
      const env = parseEnvelope(r.result);
      Object.defineProperty(env, '_meta', { value: { calls: r.calls, ms: r.ms }, enumerable: false });
      return env;
    },
    post(payload) {
      const r = run('doPost', postEvent(payload));
      const env = parseEnvelope(r.result);
      Object.defineProperty(env, '_meta', { value: { calls: r.calls, ms: r.ms }, enumerable: false });
      return env;
    },
    /** Admin / write call through the POST transport. */
    api(method, path, { body, token, query } = {}) {
      const payload = { method, path };
      if (body !== undefined) payload.body = body;
      if (token) payload.token = token;
      if (query) payload.query = query;
      return h.post(payload);
    },
    login(email = ADMIN.email, password = ADMIN.password) {
      const env = h.api('POST', '/auth/login', { body: { email, password } });
      if (!env.ok) throw new Error('login failed: ' + JSON.stringify(env));
      return env.data.token;
    },
    advance(ms) {
      backend.advance(ms);
    },
    getEvent,
    postEvent,
    parseEnvelope,
    pool: null,
    /** Run many executions concurrently through a worker pool. */
    async concurrent(jobs, { workers = 30 } = {}) {
      const pool = h.pool || (h.pool = await createPool(backend, Math.min(workers, 30)));
      return pool.runAll(jobs);
    },
    async close() {
      if (h.pool) await h.pool.close();
      h.pool = null;
    },
  };
  return h;
}

async function createPool(backend, size) {
  const workers = [];
  const pending = new Map();
  let seq = 0;
  for (let i = 0; i < size; i++) {
    const flagBuffer = new SharedArrayBuffer(4);
    const flag = new Int32Array(flagBuffer);
    const { port1, port2 } = new MessageChannel();
    const w = new Worker(new URL('./lib/worker.mjs', import.meta.url), {
      workerData: { bundlePath: BUNDLE_PATH, facadePath: FACADE_PATH, rpcPort: port2, flagBuffer },
      transferList: [port2],
    });
    port1.on('message', async (m) => {
      const res = await backend.handleAsync(m.op, m.args, m.execId);
      port1.postMessage(res);
      Atomics.store(flag, 0, 1);
      Atomics.notify(flag, 0);
    });
    const slot = { w, busy: false, port: port1 };
    w.on('message', (msg) => {
      const calls = backend.endExec(msg.execId);
      const p = pending.get(msg.execId);
      pending.delete(msg.execId);
      slot.busy = false;
      p.resolve({ ...msg, calls });
      pump();
    });
    w.on('error', (e) => {
      for (const p of pending.values()) p.reject(e);
    });
    workers.push(slot);
  }
  const queue = [];
  function pump() {
    for (const slot of workers) {
      if (slot.busy || !queue.length) continue;
      const job = queue.shift();
      slot.busy = true;
      job.started = performance.now();
      slot.w.postMessage({ execId: job.execId, fn: job.fn, arg: job.arg, clockOffset: backend.clockOffset });
    }
  }
  return {
    runAll(jobs) {
      return Promise.all(
        jobs.map(
          (j) =>
            new Promise((resolve, reject) => {
              const execId = 'w' + ++seq;
              const queuedAt = performance.now();
              pending.set(execId, {
                resolve: (r) => resolve({ ...r, tag: j.tag, wallMs: performance.now() - queuedAt }),
                reject,
              });
              queue.push({ execId, fn: j.fn, arg: j.arg });
              pump();
            }),
        ),
      );
    },
    async close() {
      await Promise.all(workers.map((s) => s.w.terminate()));
      workers.forEach((s) => s.port.close());
    },
  };
}
