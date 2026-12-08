/**
 * Fake Razorpay REST API (the subset the backend uses), plus helpers that act as
 * "the customer paid in the Razorpay popup". Validates Basic auth, amounts and ids
 * like the real API; failures can be injected (network errors, 5xx, timeouts).
 */
import { createHmac, randomBytes } from 'node:crypto';

const ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const rid = (prefix) => prefix + [...randomBytes(14)].map((b) => ALNUM[b % ALNUM.length]).join('');
const json = (code, body) => ({ code, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
const badRequest = (description, field) => json(400, { error: { code: 'BAD_REQUEST_ERROR', description, source: 'business', step: 'payment_initiation', reason: 'input_validation_failed', field } });

export class FakeRazorpay {
  constructor({ keyId, secret, now }) {
    this.keyId = keyId;
    this.secret = secret;
    this.now = now || (() => Date.now());
    this.orders = new Map();
    this.payments = new Map();
    this.failures = []; // queue of 'network' | 'timeout' | 500 | 502 | 429
    this.failWhen = null; // (req) => failure | null
    this.requests = [];
  }

  signature(orderId, paymentId) {
    return createHmac('sha256', this.secret).update(orderId + '|' + paymentId).digest('hex');
  }

  /** The client paid: creates a payment for the order and returns the checkout handler fields. */
  pay(orderId, { status = 'captured', amount, currency = 'INR' } = {}) {
    const o = this.orders.get(orderId);
    if (!o) throw new Error('fake razorpay: unknown order ' + orderId);
    const p = {
      id: rid('pay_'), entity: 'payment', amount: amount ?? o.amount, currency, status, order_id: orderId, method: 'upi',
      captured: status === 'captured', email: 'client@example.com', contact: '+919999999999', created_at: Math.floor(this.now() / 1000),
    };
    this.payments.set(p.id, p);
    o.attempts++;
    if (status === 'captured' || status === 'authorized') {
      o.status = 'paid';
      o.amount_paid = p.amount;
      o.amount_due = 0;
    }
    return { razorpay_order_id: orderId, razorpay_payment_id: p.id, razorpay_signature: this.signature(orderId, p.id) };
  }

  handle(req) {
    this.requests.push({ method: req.method, url: req.url });
    const inject = (this.failWhen && this.failWhen(req)) || this.failures.shift();
    if (inject === 'network') throw new Error('Address unavailable: https://api.razorpay.com');
    if (inject === 'timeout') throw new Error('Timeout: https://api.razorpay.com');
    if (typeof inject === 'number') return json(inject, { error: { code: 'SERVER_ERROR', description: 'The server encountered an error.' } });

    const auth = (req.headers && (req.headers.Authorization || req.headers.authorization)) || '';
    const expected = 'Basic ' + Buffer.from(this.keyId + ':' + this.secret).toString('base64');
    if (auth !== expected) return json(401, { error: { code: 'BAD_REQUEST_ERROR', description: 'Authentication failed' } });

    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/v1/, '');
    let body = {};
    if (req.payload) {
      try {
        body = JSON.parse(req.payload);
      } catch {
        return badRequest('The request body is not valid JSON');
      }
    }
    let m;
    if (req.method === 'post' && path === '/orders') {
      if (!Number.isInteger(body.amount) || body.amount < 100) return badRequest('The amount must be atleast INR 1.00', 'amount');
      if (body.currency !== 'INR') return badRequest('Currency is not supported', 'currency');
      if (body.receipt && String(body.receipt).length > 40) return badRequest('receipt: the length must be no more than 40.', 'receipt');
      if (body.notes && Object.keys(body.notes).length > 15) return badRequest('notes: maximum 15 keys', 'notes');
      const o = {
        id: rid('order_'), entity: 'order', amount: body.amount, amount_paid: 0, amount_due: body.amount, currency: 'INR',
        receipt: body.receipt || null, status: 'created', attempts: 0, notes: body.notes || {}, created_at: Math.floor(this.now() / 1000),
      };
      this.orders.set(o.id, o);
      return json(200, o);
    }
    if (req.method === 'get' && (m = /^\/orders\/([^/]+)$/.exec(path))) {
      const o = this.orders.get(decodeURIComponent(m[1]));
      return o ? json(200, o) : badRequest('The id provided does not exist', 'id');
    }
    if (req.method === 'get' && (m = /^\/orders\/([^/]+)\/payments$/.exec(path))) {
      const id = decodeURIComponent(m[1]);
      if (!this.orders.has(id)) return badRequest('The id provided does not exist', 'id');
      const items = [...this.payments.values()].filter((p) => p.order_id === id);
      return json(200, { entity: 'collection', count: items.length, items });
    }
    if (req.method === 'get' && (m = /^\/payments\/([^/]+)$/.exec(path))) {
      const p = this.payments.get(decodeURIComponent(m[1]));
      return p ? json(200, p) : badRequest('The id provided does not exist', 'id');
    }
    if (req.method === 'post' && (m = /^\/payments\/([^/]+)\/capture$/.exec(path))) {
      const p = this.payments.get(decodeURIComponent(m[1]));
      if (!p) return badRequest('The id provided does not exist', 'id');
      if (p.status === 'captured') return badRequest('This payment has already been captured');
      if (p.status !== 'authorized') return badRequest('Only payments which have been authorized and not yet captured can be captured');
      if (body.amount !== p.amount) return badRequest('Capture amount must be equal to the amount authorized', 'amount');
      if (body.currency && body.currency !== p.currency) return badRequest('Currency should be same as payment currency', 'currency');
      p.status = 'captured';
      p.captured = true;
      return json(200, p);
    }
    return json(404, { error: { code: 'BAD_REQUEST_ERROR', description: 'The requested URL was not found on the server.' } });
  }
}
