/**
 * Typed API client — the ONLY place the frontend talks to the backend.
 * Public fetchers live here; admin fetchers live in `adminApi.ts`.
 *
 * TRANSPORT (docs/backend-gas.md §1, Google Apps Script web app):
 *  - public GET reads  → `GET {apiUrl}?path=<encoded path+query>` (simple CORS request)
 *  - everything else   → `POST {apiUrl}`, `Content-Type: text/plain;charset=utf-8` (no preflight),
 *    body `{method, path, query?, body?, token?}` — the admin token travels in the body, never a header.
 *  - response envelope (always HTTP 200): `{ok:true,status,data}` → `data`;
 *    `{ok:false,status,error,code,details}` → throws `ApiError(status, …)`.
 *
 * RESILIENCE (§6): timeouts (public GET 8 s, other calls 30 s), 2 retries with backoff for
 * idempotent GETs only (never create-order / bookings), and public GETs fall back to the bundled live
 * content (lib/fallbackData.ts) when the backend is not configured, unreachable or too slow.
 * Network-level failures throw `NetworkError` (a TypeError subclass, so existing
 * `instanceof ApiError` / `errorMessage()` handling is unchanged).
 *
 * OWNER: Platform dev (transport) + Public-frontend dev (public fetchers). Admin dev owns `adminApi.ts`.
 * Changes to `apiFetch`/`ApiError` behaviour: tell both frontend devs.
 */
import { useCallback, useEffect, useState } from 'react';
import type {
  ApiErrorCode,
  BlogPost,
  CheckCouponRequest,
  CheckCouponResponse,
  ClassSchedule,
  CreateAgreedOrderRequestWithIntake,
  CreateOrderRequestWithIntake,
  CreateOrderResponse,
  EnquiryRequest,
  EnquiryResponse,
  Faq,
  HealthResponse,
  InstagramPost,
  PaymentConfigResponseExtended,
  PopupBanner,
  PricingListItem,
  SiteContent,
  Testimonial,
  UploadResponse,
  VerifyAgreedBookingRequest,
  VerifyBookingRequest,
  VerifyBookingResponse,
} from '@shared/types';
import { config, IS_DEMO } from '@/config';
import { fallbackFor, hasFallback } from './fallbackData';

/** Backend base URL ("" when not configured). Kept for compatibility; prefer `config.apiUrl`. */
export const API_BASE = config.apiUrl;

/* ------------------------------------------------------------------------ */
/* Errors                                                                    */
/* ------------------------------------------------------------------------ */

/** Codes added by the Apps Script backend / transport on top of `ApiErrorCode`. */
export type TransportErrorCode =
  | 'PAYMENTS_DISABLED'
  | 'BUSY'
  | 'METHOD_NOT_ALLOWED'
  | 'PAYLOAD_TOO_LARGE'
  | 'SETUP_REQUIRED'
  | 'BAD_RESPONSE';

/**
 * Friendly wording for PUBLIC calls (the server's text, e.g. "Run setup() in Apps Script", is meant for the admin;
 * admin calls keep it). PAYLOAD_TOO_LARGE keeps a server message when there is one.
 */
export const FRIENDLY_ERROR_MESSAGES: Partial<Record<string, string>> = {
  BUSY: "We're a little busy — please try again in a moment.",
  SETUP_REQUIRED: 'Online services are being set up. Please message us on WhatsApp and we will help you right away.',
  PAYLOAD_TOO_LARGE: 'That is too much to send at once. Please shorten it (or use a smaller image) and try again.',
};

export interface ApiErrorInit {
  error?: string;
  code?: ApiErrorCode | TransportErrorCode | (string & {});
  details?: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: ApiErrorCode | TransportErrorCode | (string & {});
  readonly details?: unknown;

  constructor(status: number, body: ApiErrorInit | null, fallback: string) {
    super(body?.error || fallback);
    this.name = 'ApiError';
    this.status = status;
    this.code = body?.code;
    this.details = body?.details;
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

/**
 * The backend could not be reached at all: not configured (`config.js` apiUrl empty), offline /
 * DNS / CORS failure, or no answer within the timeout. Extends TypeError so code written for
 * `fetch` network errors keeps working.
 */
export class NetworkError extends TypeError {
  readonly kind: 'not-configured' | 'offline' | 'timeout';
  constructor(kind: NetworkError['kind'], message?: string) {
    super(
      message ??
        (kind === 'not-configured'
          ? 'Online services are temporarily unavailable.'
          : kind === 'timeout'
            ? 'The server took too long to respond. Please try again.'
            : 'Network error. Please check your connection and try again.'),
    );
    this.name = 'NetworkError';
    this.kind = kind;
  }
}

export const isNetworkError = (e: unknown): e is NetworkError => e instanceof NetworkError;

/**
 * true when online booking can't work right now (show the WhatsApp notice instead of an alert):
 * backend not configured/unreachable/timeout, or the backend says payments are not set up.
 */
export function isBookingUnavailable(e: unknown): boolean {
  if (e instanceof NetworkError) return true;
  return (
    e instanceof ApiError && (e.code === 'PAYMENTS_DISABLED' || e.code === 'SETUP_REQUIRED' || e.code === 'BAD_RESPONSE')
  );
}

/** User-facing message for any thrown value. */
export function errorMessage(e: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof DOMException && e.name === 'AbortError') return 'Request cancelled';
  if (e instanceof NetworkError) return e.message;
  if (e instanceof TypeError) return 'Network error. Please check your connection and try again.';
  return fallback;
}

/* ------------------------------------------------------------------------ */
/* Admin token (sent in the POST body as `token`)                            */
/* ------------------------------------------------------------------------ */

const TOKEN_KEY = 'ys_admin_token';
/** Fired on window when an authenticated request returns 401. */
export const ADMIN_UNAUTHORIZED_EVENT = 'ys:admin-unauthorized';

export const adminToken = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
  },
};

/* ------------------------------------------------------------------------ */
/* Core transport                                                            */
/* ------------------------------------------------------------------------ */

export type QueryValue = string | number | boolean | null | undefined;

export interface ApiFetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** JSON value. A FormData with a `file` entry is converted to an `apiUpload()` call. */
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** admin call: sends the stored admin token (always via POST) */
  auth?: boolean;
  signal?: AbortSignal;
  /** ignored by the Apps Script transport (no request headers); kept for compatibility */
  headers?: Record<string, string>;
  /** 'blob' / 'text' unwrap a `{filename, mimeType, content}` file payload (CSV export) */
  responseType?: 'json' | 'blob' | 'text';
  /** override the timeout (ms) */
  timeoutMs?: number;
  /** disable the bundled-content fallback for this public GET */
  noFallback?: boolean;
}

export function buildQuery(query?: Record<string, QueryValue>): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

function cleanQuery(query?: Record<string, QueryValue>): Record<string, string> | undefined {
  if (!query) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    out[k] = String(v);
  }
  return Object.keys(out).length ? out : undefined;
}

export const PUBLIC_TIMEOUT_MS = 8_000;
export const WRITE_TIMEOUT_MS = 30_000;
const UPLOAD_TIMEOUT_MS = 90_000;
const RETRY_DELAYS_MS = [600, 1_800];
/** After a public GET timed out / failed, skip straight to the fallback for a while. */
const BACKEND_DOWN_COOLDOWN_MS = 60_000;

let backendDownUntil = 0;
let lastBackendFailure: NetworkError | null = null;

interface Envelope {
  ok?: boolean;
  status?: number;
  data?: unknown;
  error?: string;
  code?: string;
  details?: unknown;
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });

/** fetch with timeout; caller aborts are rethrown as-is, timeouts become NetworkError('timeout'). */
async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number, signal?: AbortSignal): Promise<Response> {
  if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    if (signal?.aborted) throw signal.reason ?? e;
    if (timedOut) throw new NetworkError('timeout');
    throw new NetworkError('offline');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

/** Parse the Apps Script envelope (also tolerates a non-200 from a local dev server). */
async function readEnvelope(res: Response): Promise<Envelope> {
  const text = await res.text();
  try {
    const parsed = JSON.parse(text) as Envelope;
    if (parsed && typeof parsed === 'object' && typeof parsed.ok === 'boolean') return parsed;
  } catch {
    /* fallthrough */
  }
  // Apps Script crash pages / sign-in pages are HTML with status 200.
  throw new ApiError(
    res.ok ? 502 : res.status,
    { error: 'The server sent an unexpected response. Please try again later.', code: 'BAD_RESPONSE' },
    'Unexpected response',
  );
}

function absoluteBase(): string {
  return new URL(config.apiUrl, window.location.href).toString();
}

interface Call {
  method: string;
  path: string;
  query?: Record<string, QueryValue>;
  body?: unknown;
  auth: boolean;
  signal?: AbortSignal;
  timeoutMs: number;
}

/** One request through the configured transport → unwrapped `data` or a thrown ApiError/NetworkError. */
async function send(call: Call): Promise<unknown> {
  const { method, path, query, body, auth, signal, timeoutMs } = call;

  if (IS_DEMO) {
    const { demoRequest } = await import('@/demo/demoTransport');
    const r = await demoRequest(method, path, body);
    if (r.status >= 400) {
      throw new ApiError(r.status, r.body as ApiErrorInit, `Request failed (${r.status})`);
    }
    return r.body;
  }

  if (!config.apiUrl) throw new NetworkError('not-configured');

  const token = auth ? adminToken.get() : null;
  let res: Response;
  if (method === 'GET' && !auth) {
    const url = new URL(absoluteBase());
    url.searchParams.set('path', path + buildQuery(query));
    res = await fetchWithTimeout(url.toString(), { method: 'GET', credentials: 'omit', redirect: 'follow' }, timeoutMs, signal);
  } else {
    const payload: Record<string, unknown> = { method, path };
    const q = cleanQuery(query);
    if (q) payload.query = q;
    if (body !== undefined) payload.body = body;
    if (token) payload.token = token;
    res = await fetchWithTimeout(
      absoluteBase(),
      {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        credentials: 'omit',
        redirect: 'follow',
      },
      timeoutMs,
      signal,
    );
  }

  const env = await readEnvelope(res);
  if (env.ok) return env.data;

  const status = typeof env.status === 'number' ? env.status : 500;
  if (status === 401 && auth) {
    adminToken.clear();
    window.dispatchEvent(new CustomEvent(ADMIN_UNAUTHORIZED_EVENT));
  }
  const friendly = !auth && env.code ? FRIENDLY_ERROR_MESSAGES[env.code] : undefined;
  const message = env.code === 'PAYLOAD_TOO_LARGE' ? env.error || friendly : friendly || env.error;
  throw new ApiError(status, { error: message, code: env.code, details: env.details }, `Request failed (${status})`);
}

const isTransient = (e: unknown) =>
  (e instanceof NetworkError && e.kind === 'offline') ||
  (e instanceof ApiError && (e.status === 500 || e.status === 502 || e.status === 503 || e.status === 504));

/** Turns a `{filename, mimeType, content}` file payload into a Blob. */
function toBlob(data: unknown): Blob {
  if (data instanceof Blob) return data;
  if (data && typeof data === 'object' && 'content' in data) {
    const d = data as { content: unknown; mimeType?: string };
    return new Blob([String(d.content ?? '')], { type: d.mimeType || 'text/csv;charset=utf-8' });
  }
  return new Blob([typeof data === 'string' ? data : JSON.stringify(data)], { type: 'application/octet-stream' });
}

/**
 * Call the backend. `path` starts with "/" — e.g. apiFetch('/faqs').
 * Returns the envelope's `data`; throws `ApiError` (backend said no) or `NetworkError` (unreachable).
 */
export async function apiFetch<T>(path: string, opts: ApiFetchOptions = {}): Promise<T> {
  const { method = 'GET', body, query, auth = false, signal, responseType = 'json' } = opts;

  // Legacy multipart upload (adminApi.uploads.image) → base64 JSON upload.
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    const file = body.get('file');
    if (!(file instanceof Blob)) throw new ApiError(400, { error: 'No file selected', code: 'VALIDATION' }, 'No file');
    const folder = body.get('folder');
    return (await apiUpload(file, { folder: typeof folder === 'string' ? folder : undefined, signal })) as T;
  }

  const isPublicGet = method === 'GET' && !auth;
  const call: Call = {
    method,
    path,
    query,
    body,
    auth,
    signal,
    timeoutMs: opts.timeoutMs ?? (isPublicGet ? PUBLIC_TIMEOUT_MS : WRITE_TIMEOUT_MS),
  };
  const canFallback = isPublicGet && !opts.noFallback && !IS_DEMO && hasFallback(path);

  let data: unknown;
  let shortCircuited = false;
  try {
    if (canFallback && Date.now() < backendDownUntil) {
      shortCircuited = true;
      throw lastBackendFailure ?? new NetworkError('offline');
    }
    // Retry idempotent GETs only (public or admin reads). Writes/payments/bookings are never auto-retried.
    const attempts = method === 'GET' ? RETRY_DELAYS_MS.length + 1 : 1;
    for (let i = 0; ; i++) {
      try {
        data = await send(call);
        if (isPublicGet) markBackendUp();
        break;
      } catch (e) {
        if (i + 1 >= attempts || !isTransient(e)) throw e;
        await sleep(RETRY_DELAYS_MS[i], signal);
      }
    }
  } catch (e) {
    const backendDown = e instanceof NetworkError || (e instanceof ApiError && (e.status >= 500 || e.code === 'BAD_RESPONSE'));
    if (e instanceof NetworkError && isPublicGet && !shortCircuited) markBackendDown(e);
    if (canFallback && backendDown) {
      const fb = await fallbackFor(path);
      if (fb && fb.status < 400) return fb.data as T;
    }
    throw e;
  }

  if (responseType === 'blob') return toBlob(data) as T;
  if (responseType === 'text') {
    if (data && typeof data === 'object' && 'content' in data) return String((data as { content: unknown }).content) as T;
    return (typeof data === 'string' ? data : JSON.stringify(data)) as T;
  }
  return data as T;
}

/* ------------------------------------------------------------------------ */
/* File helpers (admin)                                                      */
/* ------------------------------------------------------------------------ */

/** Trigger a browser download for a Blob. */
function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Admin file export, e.g. apiDownload('/bookings/export.csv', filters): the backend answers
 * `{filename, mimeType, content}`; this saves it as a download and returns the filename.
 */
export async function apiDownload(path: string, query?: Record<string, QueryValue>, opts: { signal?: AbortSignal } = {}): Promise<string> {
  const data = await apiFetch<{ filename?: string; mimeType?: string; content?: string }>(path, {
    auth: true,
    query,
    signal: opts.signal,
  });
  const filename = (data && typeof data.filename === 'string' && data.filename) || path.split('/').pop() || 'download';
  saveBlob(toBlob(data), filename);
  return filename;
}

export const UPLOAD_MAX_DIMENSION = 2000;
export const UPLOAD_MAX_BYTES = 3 * 1024 * 1024;

export interface ApiUploadOptions {
  /** optional UPLOAD_FOLDERS value, forwarded to the backend */
  folder?: string;
  signal?: AbortSignal;
  maxDimension?: number;
  maxBytes?: number;
}

/** Upload result: backend `{url, fileId}` + `UploadResponse` compatibility fields. */
export type ApiUploadResponse = UploadResponse & { fileId: string };

const RESIZABLE = /^image\/(jpeg|png|webp|bmp|avif|heic|heif)$/i;

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function loadBitmap(file: Blob): Promise<{ img: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file);
      return { img: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      /* fall back to <img> (e.g. Safari + some formats) */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return { img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

/**
 * Downscale an image to ≤ maxDimension px on the long side and ≤ maxBytes (WebP, else JPEG).
 * Small images that already fit are returned unchanged. GIF/SVG are never re-encoded.
 */
export async function prepareImage(
  file: Blob,
  maxDimension = UPLOAD_MAX_DIMENSION,
  maxBytes = UPLOAD_MAX_BYTES,
): Promise<{ blob: Blob; width?: number; height?: number }> {
  if (!RESIZABLE.test(file.type)) return { blob: file };
  let bitmap;
  try {
    bitmap = await loadBitmap(file);
  } catch {
    return { blob: file }; // undecodable here: let the backend decide
  }
  try {
    const { width, height } = bitmap;
    if (file.size <= maxBytes && Math.max(width, height) <= maxDimension && /jpeg|webp|png/i.test(file.type)) {
      return { blob: file, width, height };
    }
    let scale = Math.min(1, maxDimension / Math.max(width, height));
    for (let round = 0; round < 6; round++) {
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return { blob: file, width, height };
      ctx.drawImage(bitmap.img, 0, 0, w, h);
      for (const q of [0.86, 0.76, 0.66]) {
        let out = await canvasToBlob(canvas, 'image/webp', q);
        if (!out || out.type !== 'image/webp') {
          // No WebP encoder (older Safari): JPEG on a white background.
          ctx.globalCompositeOperation = 'destination-over';
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, w, h);
          ctx.globalCompositeOperation = 'source-over';
          out = await canvasToBlob(canvas, 'image/jpeg', q);
        }
        if (out && out.size <= maxBytes) return { blob: out, width: w, height: h };
      }
      scale *= 0.75;
    }
    throw new ApiError(413, { error: 'This image is too large. Please choose a smaller one.', code: 'PAYLOAD_TOO_LARGE' }, 'Too large');
  } finally {
    bitmap.close();
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const s = String(reader.result ?? '');
      resolve(s.slice(s.indexOf(',') + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the file'));
    reader.readAsDataURL(blob);
  });
}

const EXT: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/svg+xml': 'svg' };

/**
 * Admin upload: downsizes images client-side (≤ 2000 px, ≤ 3 MB), sends base64 JSON to
 * `POST /uploads` and returns `{url, fileId, publicId, bytes, width?, height?, format?}`.
 */
export async function apiUpload(file: Blob, opts: ApiUploadOptions = {}): Promise<ApiUploadResponse> {
  const maxBytes = opts.maxBytes ?? UPLOAD_MAX_BYTES;
  const { blob, width, height } = await prepareImage(file, opts.maxDimension ?? UPLOAD_MAX_DIMENSION, maxBytes);
  if (blob.size > maxBytes) {
    throw new ApiError(413, { error: 'This file is too large (max 3 MB). Please choose a smaller one.', code: 'PAYLOAD_TOO_LARGE' }, 'Too large');
  }
  const mimeType = blob.type || file.type || 'application/octet-stream';
  const originalName = file instanceof File && file.name ? file.name : 'upload';
  const ext = EXT[mimeType];
  const filename = ext ? originalName.replace(/\.[^.]+$/, '') + '.' + ext : originalName;
  const dataBase64 = await blobToBase64(blob);
  const data = await apiFetch<{ url: string; fileId?: string; publicId?: string; bytes?: number; width?: number; height?: number }>(
    '/uploads',
    {
      method: 'POST',
      auth: true,
      body: { filename, mimeType, dataBase64, ...(opts.folder ? { folder: opts.folder } : {}) },
      signal: opts.signal,
      timeoutMs: UPLOAD_TIMEOUT_MS,
    },
  );
  const fileId = data.fileId ?? data.publicId ?? '';
  return {
    ...data,
    url: data.url,
    fileId,
    publicId: data.publicId ?? fileId,
    bytes: data.bytes ?? blob.size,
    width: data.width ?? width,
    height: data.height ?? height,
    format: ext,
  };
}

/* ------------------------------------------------------------------------ */
/* Backend status (admin banner)                                             */
/* ------------------------------------------------------------------------ */

export type BackendState = 'ok' | 'not-configured' | 'unreachable' | 'error' | 'demo';

export interface BackendStatus {
  state: BackendState;
  /** short English sentence for a banner */
  message: string;
  apiUrl: string;
  health?: HealthResponse;
  checkedAt: number;
}

function markBackendDown(e: NetworkError) {
  lastBackendFailure = e;
  backendDownUntil = Date.now() + BACKEND_DOWN_COOLDOWN_MS;
}
function markBackendUp() {
  lastBackendFailure = null;
  backendDownUntil = 0;
}

/** Health check of the configured backend (no fallback, 8 s timeout, no retries). */
export async function getBackendStatus(opts: { signal?: AbortSignal } = {}): Promise<BackendStatus> {
  const base = { apiUrl: config.apiUrl, checkedAt: Date.now() };
  if (IS_DEMO) return { ...base, state: 'demo', message: 'Preview build: changes are not saved.' };
  if (!config.apiUrl) {
    return {
      ...base,
      state: 'not-configured',
      message: 'Backend not connected: paste your Apps Script web app URL into config.js (see README).',
    };
  }
  try {
    const health = (await send({
      method: 'GET',
      path: '/health',
      auth: false,
      signal: opts.signal,
      timeoutMs: PUBLIC_TIMEOUT_MS,
    })) as HealthResponse;
    markBackendUp();
    if (health && typeof health === 'object' && health.ok === false) {
      return { ...base, health, state: 'error', message: 'Backend reachable but reporting a problem. Check the Apps Script setup.' };
    }
    return { ...base, health, state: 'ok', message: 'Backend connected.' };
  } catch (e) {
    if (opts.signal?.aborted) throw e;
    return {
      ...base,
      state: e instanceof ApiError ? 'error' : 'unreachable',
      message:
        e instanceof ApiError
          ? `Backend error: ${e.message}`
          : 'Backend not reachable. Changes cannot be saved right now; please try again in a minute.',
    };
  }
}

/** React hook around getBackendStatus(); `status` is null while the first check runs. */
export function useBackendStatus(opts: { pollMs?: number } = {}): {
  status: BackendStatus | null;
  checking: boolean;
  recheck: () => Promise<void>;
} {
  const [status, setStatus] = useState<BackendStatus | null>(null);
  const [checking, setChecking] = useState(true);
  const recheck = useCallback(async () => {
    setChecking(true);
    try {
      setStatus(await getBackendStatus());
    } finally {
      setChecking(false);
    }
  }, []);
  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    const run = () =>
      getBackendStatus({ signal: controller.signal })
        .then((s) => alive && setStatus(s))
        .catch(() => undefined)
        .finally(() => alive && setChecking(false));
    void run();
    const t = opts.pollMs ? window.setInterval(run, opts.pollMs) : undefined;
    return () => {
      alive = false;
      controller.abort();
      if (t) window.clearInterval(t);
    };
  }, [opts.pollMs]);
  return { status, checking, recheck };
}

/* ------------------------------------------------------------------------ */
/* Public fetchers                                                           */
/* ------------------------------------------------------------------------ */

type Opt = { signal?: AbortSignal };

export const api = {
  health: (o?: Opt) => apiFetch<HealthResponse>('/health', { ...o, noFallback: true }),

  // content
  getSiteContent: (o?: Opt) => apiFetch<SiteContent>('/site-content', o),
  getPricing: (o?: Opt) => apiFetch<PricingListItem[]>('/pricing', o),
  getClassSchedule: (o?: Opt) => apiFetch<ClassSchedule>('/class-schedule/group', o),
  getTestimonials: (o?: Opt) => apiFetch<Testimonial[]>('/testimonials', o),
  getFaqs: (o?: Opt) => apiFetch<Faq[]>('/faqs', o),
  getBlogPosts: (o?: Opt) => apiFetch<BlogPost[]>('/blog', o),
  getBlogPost: (id: string, o?: Opt) => apiFetch<BlogPost>(`/blog/${encodeURIComponent(id)}`, o),
  getInstagramFeed: (o?: Opt) => apiFetch<InstagramPost[]>('/instagram/feed', o),
  getPopupBanner: (o?: Opt) => apiFetch<PopupBanner>('/popup-banner', o),

  // contact
  createEnquiry: (body: EnquiryRequest) => apiFetch<EnquiryResponse>('/enquiries', { method: 'POST', body }),

  // payment (never auto-retried)
  /** `mode: 'disabled'` / `enabled: false` = no Razorpay keys (online booking off). */
  getPaymentConfig: (o?: Opt) => apiFetch<PaymentConfigResponseExtended>('/payment/config', { ...o, noFallback: true }),
  checkCoupon: (body: CheckCouponRequest) =>
    apiFetch<CheckCouponResponse>('/payment/check-coupon', { method: 'POST', body }),
  createOrder: (body: CreateOrderRequestWithIntake) =>
    apiFetch<CreateOrderResponse>('/payment/create-order', { method: 'POST', body }),
  createAgreedOrder: (body: CreateAgreedOrderRequestWithIntake) =>
    apiFetch<CreateOrderResponse>('/payment/create-agreed-order', { method: 'POST', body }),
  confirmBooking: (body: VerifyBookingRequest) =>
    apiFetch<VerifyBookingResponse>('/bookings', { method: 'POST', body }),
  confirmAgreedBooking: (body: VerifyAgreedBookingRequest) =>
    apiFetch<VerifyBookingResponse>('/bookings/agreed', { method: 'POST', body }),
};
