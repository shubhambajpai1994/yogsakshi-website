/**
 * One simulated Apps Script "server": runs executions of the bundle in fresh vm
 * contexts. Every Google service call is a synchronous RPC to the main thread
 * (Atomics.wait + receiveMessageOnPort), so executions in different workers truly
 * interleave at every Sheet / Cache / Lock call, like concurrent Apps Script runs.
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parentPort, receiveMessageOnPort, workerData } from 'node:worker_threads';

const { bundlePath, facadePath, rpcPort, flagBuffer } = workerData;
const flag = new Int32Array(flagBuffer);
const facade = new vm.Script(readFileSync(facadePath, 'utf8'), { filename: 'gas-facade.js' });
const bundle = new vm.Script(readFileSync(bundlePath, 'utf8'), { filename: 'Code.gs' });

function rpc(op, args, execId) {
  Atomics.store(flag, 0, 0);
  rpcPort.postMessage({ op, args, execId });
  for (;;) {
    Atomics.wait(flag, 0, 0, 1000);
    const m = receiveMessageOnPort(rpcPort);
    if (m) return m.message;
  }
}

parentPort.on('message', (job) => {
  const { execId, fn, arg, clockOffset } = job;
  const host = {
    mode: 'worker',
    clockOffset,
    call: (op, args) => rpc(op, args, execId),
    acquire: (ms) => {
      const r = rpc('lock.acquire', { timeoutMs: ms }, execId);
      if (r.err) throw new Error(r.err);
      return r.ok;
    },
    log: (msg) => rpc('log', { msg }, execId),
  };
  const started = performance.now();
  let result = null;
  let escaped = null;
  try {
    const ctx = vm.createContext({ __host: host });
    facade.runInContext(ctx);
    bundle.runInContext(ctx);
    const out = ctx[fn](arg);
    result = out && typeof out.getContent === 'function' ? out.getContent() : out;
    if (result !== null && typeof result === 'object') result = JSON.parse(JSON.stringify(result));
  } catch (e) {
    escaped = e && e.stack ? String(e.stack) : String(e);
  }
  parentPort.postMessage({ execId, result, escaped, ms: performance.now() - started });
});
