import assert from 'node:assert/strict';
import { createHarness } from './harness.mjs';

export { ADMIN, RZP_KEYS, createHarness } from './harness.mjs';

/** Today's IST date + n days → YYYY-MM-DD */
export function istDay(offsetDays = 0, nowMs = Date.now()) {
  const d = new Date(nowMs + 330 * 60000 + offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
}

export function intake(over = {}) {
  return {
    name: 'Asha Rao',
    age: 31,
    weightKg: 62,
    gender: 'Female',
    whatsapp: '+91 98765 43210',
    instagram: '@asha.rao',
    email: 'asha@example.com',
    cityState: 'Pune, Maharashtra',
    yogaType: 'Online Group Yoga',
    batch: '6:00 AM',
    joiningDate: istDay(3),
    practicedBefore: 'No',
    suryaNamaskar: 'Very Little',
    metabolic: ['No'],
    endocrine: ['Thyroid'],
    otherHealth: '',
    message: 'Looking forward!',
    agreeTerms: true,
    ...over,
  };
}

/** Harness that already ran setup(). */
export function ready(opts = {}) {
  const h = createHarness(opts);
  h.setup();
  return h;
}

export function ok(env, status) {
  assert.equal(env.ok, true, 'expected ok envelope, got ' + JSON.stringify(env));
  if (status) assert.equal(env.status, status, JSON.stringify(env));
  return env.data;
}

export function fail(env, status, code) {
  assert.equal(env.ok, false, 'expected error envelope, got ' + JSON.stringify(env).slice(0, 400));
  assert.equal(env.status, status, JSON.stringify(env));
  if (code) assert.equal(env.code, code, JSON.stringify(env));
  assert.equal(typeof env.error, 'string');
  assert.ok(env.error.length > 0);
  return env;
}

/** Full mock-mode booking: create-order → book. Returns {order, booking}. */
export function mockBook(h, { plan = '3-month', coupon, over = {}, expected } = {}) {
  const content = ok(h.get('/site-content'));
  const price = content.pricing.plans.find((p) => p.planId === plan).amountPaise;
  let amount = price;
  if (coupon) {
    const c = ok(h.api('POST', '/payment/check-coupon', { body: { code: coupon, plan } }));
    assert.equal(c.valid, true, JSON.stringify(c));
    amount = c.finalPaise;
  }
  const order = ok(h.api('POST', '/payment/create-order', { body: { plan, expectedAmountPaise: expected ?? amount, ...(coupon ? { couponCode: coupon } : {}) } }), 201);
  const booking = h.api('POST', '/bookings', {
    body: { ...intake(over), plan, ...(coupon ? { couponCode: coupon } : {}), razorpay_order_id: order.id, razorpay_payment_id: order.mockPaymentId, razorpay_signature: order.mockSignature },
  });
  return { order, booking };
}

/** Real (fake-Razorpay) booking: create-order → customer pays → book. */
export function rzpBook(h, { plan = '3-month', coupon, status = 'captured', over = {} } = {}) {
  const content = ok(h.get('/site-content'));
  let amount = content.pricing.plans.find((p) => p.planId === plan).amountPaise;
  if (coupon) amount = ok(h.api('POST', '/payment/check-coupon', { body: { code: coupon, plan } })).finalPaise;
  const order = ok(h.api('POST', '/payment/create-order', { body: { plan, expectedAmountPaise: amount, ...(coupon ? { couponCode: coupon } : {}) } }), 201);
  const paid = h.razorpay.pay(order.id, { status });
  const booking = h.api('POST', '/bookings', { body: { ...intake(over), plan, ...(coupon ? { couponCode: coupon } : {}), ...paid } });
  return { order, paid, booking };
}

export function createCoupon(h, token, body) {
  return ok(h.api('POST', '/coupons', { token, body: { type: 'percent', value: 10, appliesTo: [], active: true, startsAt: null, expiresAt: null, maxUses: null, ...body } }), 201);
}
