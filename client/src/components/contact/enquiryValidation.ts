/**
 * Enquiry normalisation + validation — ported verbatim from the live ContactUs chunk
 * (docs/_spec/06-contact.md §15.2). The server re-validates; keep both in sync.
 * OWNER: Public-frontend dev 3.
 */
export const ENQUIRY_LIMITS = Object.freeze({
  name: 80,
  phone: 30,
  phoneDigitsMin: 7,
  phoneDigitsMax: 15,
  email: 254,
  messageMin: 10,
  message: 1000,
});

export const HONEYPOT_FIELD = 'website';

export type EnquiryField = 'name' | 'phone' | 'email' | 'message';
export type EnquiryErrors = Partial<Record<EnquiryField | 'contact', string>>;

export interface EnquiryValues {
  name: string;
  phone: string;
  email: string;
  message: string;
  website: string;
}

const PHONE_RE = /^[\d\s+\-()]+$/;
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u001F\u007F]/g;
// eslint-disable-next-line no-control-regex
const MESSAGE_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

export function normaliseEnquiry(input: unknown): Omit<EnquiryValues, 'website'> {
  const t = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  return {
    name: str(t.name).replace(CONTROL_RE, ' ').replace(/\s+/g, ' ').trim(),
    phone: str(t.phone).replace(CONTROL_RE, '').trim(),
    email: str(t.email).replace(CONTROL_RE, '').trim(),
    message: str(t.message).replace(/\r\n?/g, '\n').replace(MESSAGE_CONTROL_RE, '').trim(),
  };
}

export function validateEnquiry(input: unknown): EnquiryErrors {
  const { name, phone, email, message } = normaliseEnquiry(input);
  const L = ENQUIRY_LIMITS;
  const errors: EnquiryErrors = {};
  if (!name) errors.name = 'Please enter your name.';
  else if (name.length > L.name) errors.name = `Your name must be ${L.name} characters or fewer.`;
  if (phone) {
    const digits = phone.replace(/\D/g, '').length;
    if (phone.length > L.phone || !PHONE_RE.test(phone) || digits < L.phoneDigitsMin || digits > L.phoneDigitsMax) {
      errors.phone = `Enter a phone number with ${L.phoneDigitsMin} to ${L.phoneDigitsMax} digits. Only digits, spaces, + - and brackets are allowed.`;
    }
  }
  if (email && (email.length > L.email || !EMAIL_RE.test(email))) {
    errors.email = 'Enter a valid email address, like name@example.com.';
  }
  if (!phone && !email) errors.contact = 'Please give a phone number or an email address so we can reply.';
  if (!message) errors.message = 'Please write your message.';
  else if (message.length < L.messageMin) errors.message = `Your message must be at least ${L.messageMin} characters.`;
  else if (message.length > L.message) errors.message = `Your message must be ${L.message} characters or fewer.`;
  return errors;
}

/**
 * Field errors from a 400 response. Live server sends `{fields:{name:"…"}}`; our ApiError keeps
 * `details`, so accept either a field→message object or zod-style `[{path, message}]` issues.
 */
export function fieldErrorsFrom(details: unknown): EnquiryErrors | null {
  const keys = ['name', 'phone', 'email', 'message', 'contact'] as const;
  const out: EnquiryErrors = {};
  if (Array.isArray(details)) {
    for (const issue of details) {
      if (!issue || typeof issue !== 'object') continue;
      const { path, message } = issue as { path?: unknown; message?: unknown };
      const key = Array.isArray(path) ? path[0] : typeof path === 'string' ? path.split('.')[0] : undefined;
      if (typeof message === 'string' && (keys as readonly unknown[]).includes(key) && !out[key as (typeof keys)[number]]) {
        out[key as (typeof keys)[number]] = message;
      }
    }
  } else if (details && typeof details === 'object') {
    const src = ((details as { fields?: unknown }).fields ?? details) as Record<string, unknown>;
    if (src && typeof src === 'object') {
      for (const k of keys) if (typeof src[k] === 'string') out[k] = src[k] as string;
    }
  }
  return Object.keys(out).length ? out : null;
}
