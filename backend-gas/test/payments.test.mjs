/**
 * Payments: modes, server-side pricing, coupons, Razorpay verification/capture,
 * idempotency, agreed amounts, reconcile trigger, emails.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { RZP_KEYS, createCoupon, createHarness, fail, intake, istDay, mockBook, ok, ready, rzpBook } from './helpers.mjs';

describe('payment modes', () => {
  test('no keys → payments disabled (503 PAYMENTS_DISABLED), never a silent unpaid booking', () => {
    const h = ready();
    assert.deepEqual(ok(h.get('/payment/config')), { mode: 'disabled', keyId: '', agreedMinPaise: 199900, enabled: false });
    const e = fail(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 503, 'PAYMENTS_DISABLED');
    assert.match(e.error, /WhatsApp/);
    fail(h.api('POST', '/payment/create-agreed-order', { body: { amountPaise: 250000 } }), 503, 'PAYMENTS_DISABLED');
    fail(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', razorpay_order_id: 'order_ABCDEFGHIJ', razorpay_payment_id: 'pay_ABCDEFGHIJ', razorpay_signature: 'a'.repeat(64) } }), 503, 'PAYMENTS_DISABLED');
    assert.equal(ok(h.get('/health')).paymentMode, 'disabled');
    assert.equal(h.backend.records('Orders').length, 0);
  });

  test('placeholder keys count as no keys; mock only with ALLOW_MOCK_PAYMENTS=true', () => {
    const h = ready({ props: { RAZORPAY_KEY_ID: 'rzp_test_xxxxxxxxxxxx', RAZORPAY_KEY_SECRET: 'xxxxxxxxxxxxxxxxxxxxxxxx' } });
    assert.equal(ok(h.get('/payment/config')).mode, 'disabled');
    h.backend.props.set('ALLOW_MOCK_PAYMENTS', 'TRUE');
    assert.equal(ok(h.get('/payment/config')).mode, 'mock');
    h.backend.props.set('ALLOW_MOCK_PAYMENTS', 'yes');
    assert.equal(ok(h.get('/payment/config')).mode, 'disabled');
  });

  test('test / live mode from the key prefix; real keys win over ALLOW_MOCK_PAYMENTS', () => {
    const h = ready({ razorpay: true, mock: true });
    assert.deepEqual(ok(h.get('/payment/config')), { mode: 'test', keyId: RZP_KEYS.keyId, agreedMinPaise: 199900, enabled: true });
    h.backend.props.set('RAZORPAY_KEY_ID', 'rzp_live_Zyx987');
    assert.equal(ok(h.get('/payment/config')).mode, 'live');
  });

  test('mock orders are rejected once real keys are configured', () => {
    const h = ready({ mock: true });
    const order = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    h.backend.props.set('RAZORPAY_KEY_ID', RZP_KEYS.keyId);
    h.backend.props.set('RAZORPAY_KEY_SECRET', RZP_KEYS.secret);
    fail(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', razorpay_order_id: order.id, razorpay_payment_id: order.mockPaymentId, razorpay_signature: order.mockSignature } }), 400, 'SIGNATURE_INVALID');
  });
});

describe('create-order (server-side amounts)', () => {
  test('amount comes from the Pricing tab; client value is only a staleness check → 409 PRICE_CHANGED', () => {
    const h = ready({ mock: true });
    const e = fail(h.api('POST', '/payment/create-order', { body: { plan: '6-month', expectedAmountPaise: 100 } }), 409, 'PRICE_CHANGED');
    assert.deepEqual(e.details, { amountPaise: 1799900, extraMonths: 0 });
    const o = ok(h.api('POST', '/payment/create-order', { body: { plan: '6-month', expectedAmountPaise: 1799900, expectedExtraMonths: 0 } }), 201);
    assert.equal(o.amount, 1799900);
    assert.equal(o.currency, 'INR');
    assert.equal(o.mock, true);
    assert.match(o.id, /^order_mock_[0-9a-f]{14}$/);
    assert.match(o.mockPaymentId, /^pay_mock_[0-9a-f]{14}$/);
    assert.match(o.receipt, new RegExp('^YS-' + istDay(0).replace(/-/g, '') + '-[A-Z0-9]{6}$'));
    assert.ok(o.keyId, 'client requires a non-empty keyId even in mock mode');
    const row = h.backend.records('Orders')[0];
    assert.equal(row.amountPaise, 1799900);
    assert.equal(row.status, 'created');
  });

  test('validation', () => {
    const h = ready({ mock: true });
    for (const body of [{}, { plan: '2-month', expectedAmountPaise: 1 }, { plan: '1-month' }, { plan: '1-month', expectedAmountPaise: '399900' }, { plan: '1-month', expectedAmountPaise: 399900.5 }, { plan: '1-month', expectedAmountPaise: 399900, couponCode: 42 }, { plan: '1-month', expectedAmountPaise: 399900, expectedExtraMonths: -1 }]) {
      fail(h.api('POST', '/payment/create-order', { body }), 400, 'VALIDATION');
    }
  });

  test('live offer: bonus months (price unchanged), expectedExtraMonths staleness check, summary', () => {
    const h = ready({ mock: true });
    const t = h.login();
    const offer = ok(h.api('GET', '/pricing-offers', { token: t }));
    ok(h.api('PUT', '/pricing-offers', { token: t, body: { ...offer, active: true, name: 'Navratri', label: 'Festive', headline: '+1 month free', plans: [{ planId: '1-month', extraMonths: 0, oldPricePaise: null }, { planId: '3-month', extraMonths: 1, oldPricePaise: 1199900 }, { planId: '6-month', extraMonths: 2, oldPricePaise: null }], agreedExtraMonths: 1 } }));
    const sc = ok(h.get('/site-content'));
    assert.equal(sc.offers.name, 'Navratri');
    assert.equal(sc.offers.startsAt, undefined);
    let e = fail(h.api('POST', '/payment/create-order', { body: { plan: '3-month', expectedAmountPaise: 999900, expectedExtraMonths: 0 } }), 409, 'PRICE_CHANGED');
    assert.deepEqual(e.details, { amountPaise: 999900, extraMonths: 1 });
    const o = ok(h.api('POST', '/payment/create-order', { body: { plan: '3-month', expectedAmountPaise: 999900, expectedExtraMonths: 1 } }), 201);
    assert.equal(o.extraMonths, 1);
    const b = ok(h.api('POST', '/bookings', { body: { ...intake({ joiningDate: istDay(1) }), plan: '3-month', razorpay_order_id: o.id, razorpay_payment_id: o.mockPaymentId, razorpay_signature: o.mockSignature } }), 201);
    assert.equal(b.summary.totalMonths, 4);
    assert.equal(b.summary.extraMonths, 1);
    assert.equal(b.summary.startDate, istDay(1));
    e = fail(h.api('POST', '/payment/create-agreed-order', { body: { amountPaise: 250000, expectedExtraMonths: 0 } }), 409, 'PRICE_CHANGED');
    assert.equal(e.details.extraMonths, 1);
    // offer window over → no bonus
    ok(h.api('PUT', '/pricing-offers', { token: t, body: { ...ok(h.api('GET', '/pricing-offers', { token: t })), startsAt: new Date(Date.now() - 86400000).toISOString(), endsAt: new Date(Date.now() + 3600000).toISOString() } }));
    assert.ok(ok(h.get('/site-content')).offers);
    h.advance(2 * 3600000);
    h.run('refreshCache');
    assert.equal(ok(h.get('/site-content')).offers, undefined);
    ok(h.api('POST', '/payment/create-order', { body: { plan: '3-month', expectedAmountPaise: 999900, expectedExtraMonths: 0 } }), 201);
  });
});

describe('coupons', () => {
  function setupCoupons() {
    const h = ready({ mock: true });
    const t = h.login();
    const now = Date.now();
    createCoupon(h, t, { code: 'save10', type: 'percent', value: 10 });
    createCoupon(h, t, { code: 'FLAT500', type: 'flat', value: 50000, appliesTo: ['3-month', '6-month'] });
    createCoupon(h, t, { code: 'OFF', active: false });
    createCoupon(h, t, { code: 'SOON', startsAt: new Date(now + 86400000).toISOString() });
    createCoupon(h, t, { code: 'OLD', startsAt: new Date(now - 2 * 86400000).toISOString(), expiresAt: new Date(now - 86400000).toISOString() });
    createCoupon(h, t, { code: 'ONCE', maxUses: 1 });
    createCoupon(h, t, { code: 'HUGE', type: 'flat', value: 99999900 });
    createCoupon(h, t, { code: 'ALL100', type: 'percent', value: 100 });
    return { h, t };
  }

  test('check-coupon: valid (percent floor, flat, label, pricePaise) and every invalid reason', () => {
    const { h } = setupCoupons();
    const c = ok(h.api('POST', '/payment/check-coupon', { body: { code: ' save10 ', plan: '1-month' } }));
    assert.deepEqual(c, { valid: true, message: 'Coupon applied', code: 'SAVE10', label: '10% off', pricePaise: 399900, discountPaise: 39990, finalPaise: 359910 });
    const f = ok(h.api('POST', '/payment/check-coupon', { body: { code: 'FLAT500', plan: '3-month' } }));
    assert.equal(f.label, '₹500 off');
    assert.equal(f.finalPaise, 949900);
    assert.equal(f.pricePaise, f.finalPaise + f.discountPaise);
    const cases = {
      NOPE: /not valid/, OFF: /no longer active/, SOON: /not active yet/, OLD: /expired/, 'x!': /not valid/,
    };
    for (const [code, re] of Object.entries(cases)) {
      const r = ok(h.api('POST', '/payment/check-coupon', { body: { code, plan: '1-month' } }));
      assert.equal(r.valid, false, code);
      assert.match(r.message, re, code);
      assert.equal(r.discountPaise, 0);
    }
    const plan = ok(h.api('POST', '/payment/check-coupon', { body: { code: 'FLAT500', plan: '1-month' } }));
    assert.equal(plan.valid, false);
    assert.match(plan.message, /not valid for the selected plan/);
    // flat bigger than the price / 100% → charge at least ₹1
    assert.equal(ok(h.api('POST', '/payment/check-coupon', { body: { code: 'HUGE', plan: '1-month' } })).finalPaise, 100);
    assert.equal(ok(h.api('POST', '/payment/check-coupon', { body: { code: 'ALL100', plan: '6-month' } })).finalPaise, 100);
    fail(h.api('POST', '/payment/check-coupon', { body: { code: 'SAVE10' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/payment/check-coupon', { body: { code: 'x'.repeat(41), plan: '1-month' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/payment/check-coupon', { body: [] }), 400, 'VALIDATION');
  });

  test('create-order rejects invalid coupons with 400 COUPON_INVALID', () => {
    const { h } = setupCoupons();
    for (const code of ['NOPE', 'OFF', 'SOON', 'OLD']) {
      const e = fail(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 359910, couponCode: code } }), 400, 'COUPON_INVALID');
      assert.ok(e.error.length > 5);
    }
    fail(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 349900, couponCode: 'FLAT500' } }), 400, 'COUPON_INVALID');
    const e = fail(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900, couponCode: 'SAVE10' } }), 409, 'PRICE_CHANGED');
    assert.equal(e.details.amountPaise, 359910);
  });

  test('usedCount increases only after a verified payment, once per order', () => {
    const { h, t } = setupCoupons();
    const order = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 359910, couponCode: 'SAVE10' } }), 201);
    assert.equal(order.discountPaise, 39990);
    assert.equal(order.couponCode, 'SAVE10');
    const used = () => ok(h.api('GET', '/coupons', { token: t })).find((c) => c.code === 'SAVE10').usedCount;
    assert.equal(used(), 0, 'not counted at create-order');
    const body = { ...intake(), plan: '1-month', couponCode: 'SAVE10', razorpay_order_id: order.id, razorpay_payment_id: order.mockPaymentId, razorpay_signature: 'f'.repeat(64) };
    fail(h.api('POST', '/bookings', { body }), 400, 'SIGNATURE_INVALID');
    assert.equal(used(), 0, 'not counted for a bad signature');
    body.razorpay_signature = order.mockSignature;
    const b = ok(h.api('POST', '/bookings', { body }), 201);
    assert.equal(b.amountPaise, 359910);
    assert.equal(b.summary.couponCode, 'SAVE10');
    assert.equal(b.summary.couponDiscountPaise, 39990);
    assert.equal(b.summary.listPricePaise, 399900);
    assert.equal(used(), 1);
    ok(h.api('POST', '/bookings', { body }), 200);
    assert.equal(used(), 1, 'duplicate does not count twice');
  });

  test('maxUses: unpaid orders hold the coupon for 30 min, so the limit is never exceeded', () => {
    const { h, t } = setupCoupons();
    const a = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 359910, couponCode: 'ONCE' } }), 201);
    const check = ok(h.api('POST', '/payment/check-coupon', { body: { code: 'ONCE', plan: '1-month' } }));
    assert.equal(check.valid, false);
    assert.match(check.message, /fully used/);
    fail(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 359910, couponCode: 'ONCE' } }), 400, 'COUPON_INVALID');
    assert.equal(ok(h.api('GET', '/coupons', { token: t })).find((c) => c.code === 'ONCE').heldCount, 1);
    h.advance(31 * 60 * 1000);
    const b = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 359910, couponCode: 'ONCE' } }), 201);
    // b pays → limit reached; a pays late → booking honoured, usedCount stays at maxUses (logged)
    ok(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', razorpay_order_id: b.id, razorpay_payment_id: b.mockPaymentId, razorpay_signature: b.mockSignature } }), 201);
    ok(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', razorpay_order_id: a.id, razorpay_payment_id: a.mockPaymentId, razorpay_signature: a.mockSignature } }), 201);
    const c = ok(h.api('GET', '/coupons', { token: t })).find((x) => x.code === 'ONCE');
    assert.equal(c.usedCount, 1);
    assert.ok(h.backend.records('Log').some((l) => /after its limit/.test(l.message)));
  });

  test('coupon admin CRUD: normalised code, 409 duplicate, validation, usedCount read-only', () => {
    const h = ready({ mock: true });
    const t = h.login();
    const c = createCoupon(h, t, { code: ' diwali-25 ', type: 'percent', value: 25, appliesTo: ['6-month', '3-month', '6-month'] });
    assert.equal(c.code, 'DIWALI-25');
    assert.deepEqual(c.appliesTo, ['3-month', '6-month']);
    assert.equal(c.usedCount, 0);
    fail(h.api('POST', '/coupons', { token: t, body: { code: 'Diwali-25', type: 'flat', value: 100 } }), 409, 'CONFLICT');
    for (const body of [
      { code: 'ab', type: 'percent', value: 5 }, { code: 'HAS SPACE', type: 'percent', value: 5 }, { code: 'PCT', type: 'percent', value: 101 },
      { code: 'PCT', type: 'percent', value: 0 }, { code: 'FL', type: 'flat', value: 0 }, { code: 'TYPE', type: 'bogo', value: 5 },
      { code: 'PLAN', type: 'flat', value: 5, appliesTo: ['12-month'] }, { code: 'DATES', type: 'flat', value: 5, startsAt: '2027-01-02T00:00:00Z', expiresAt: '2027-01-01T00:00:00Z' },
      { code: 'MAX', type: 'flat', value: 5, maxUses: 0 },
    ]) fail(h.api('POST', '/coupons', { token: t, body }), 400, 'VALIDATION');
    const u = ok(h.api('PUT', '/coupons/' + c._id, { token: t, body: { value: 30, usedCount: 99 } }));
    assert.equal(u.value, 30);
    assert.equal(u.usedCount, 0, 'usedCount cannot be set');
    assert.equal(u.code, 'DIWALI-25');
    const other = createCoupon(h, t, { code: 'OTHER' });
    fail(h.api('PUT', '/coupons/' + other._id, { token: t, body: { code: 'diwali-25' } }), 409, 'CONFLICT');
    fail(h.api('PUT', '/coupons/nope', { token: t, body: { value: 5 } }), 404, 'NOT_FOUND');
    ok(h.api('DELETE', '/coupons/' + c._id, { token: t }));
    fail(h.api('DELETE', '/coupons/' + c._id, { token: t }), 404, 'NOT_FOUND');
    assert.equal(ok(h.api('GET', '/coupons', { token: t })).length, 1);
  });
});

describe('bookings with Razorpay (fake API)', () => {
  test('happy path: Razorpay order with server amount, signature + payment fetch verified, 201', () => {
    const h = ready({ razorpay: true });
    const { order, paid, booking } = rzpBook(h, { plan: '6-month' });
    assert.equal(order.mock, false);
    assert.equal(order.keyId, RZP_KEYS.keyId);
    assert.equal(order.mockPaymentId, undefined);
    assert.match(order.id, /^order_[A-Za-z0-9]{14}$/);
    const rzOrder = h.razorpay.orders.get(order.id);
    assert.equal(rzOrder.amount, 1799900);
    assert.equal(rzOrder.receipt, order.receipt);
    assert.equal(rzOrder.notes.plan, '6-month');
    const b = ok(booking, 201);
    assert.equal(b.paymentId, paid.razorpay_payment_id);
    assert.equal(b.receipt, order.receipt);
    assert.equal(b.summary.plan, '6 Month Plan');
    const row = h.backend.records('Bookings')[0];
    assert.equal(row.razorpayPaymentId, paid.razorpay_payment_id);
    assert.equal(row.mock, false);
    assert.equal(row.whatsapp, '+91 98765 43210');
    assert.equal(row.batch, '6:00 AM', 'batch must not turn into a time value');
    assert.equal(row.joiningDate, istDay(3), 'joining date must stay text');
    assert.equal(h.backend.records('Orders')[0].status, 'booked');
    assert.ok(h.razorpay.requests.some((r) => r.method === 'get' && r.url.endsWith('/payments/' + paid.razorpay_payment_id)));
  });

  test('authorized payment is captured', () => {
    const h = ready({ razorpay: true });
    const { paid, booking } = rzpBook(h, { status: 'authorized' });
    ok(booking, 201);
    assert.equal(h.razorpay.payments.get(paid.razorpay_payment_id).status, 'captured');
  });

  test('failed / created payments are refused', () => {
    const h = ready({ razorpay: true });
    const { booking } = rzpBook(h, { status: 'failed' });
    fail(booking, 409, 'CONFLICT');
    assert.equal(h.backend.records('Bookings').length, 0);
  });

  test('invalid signature, malformed ids, wrong secret', () => {
    const h = ready({ razorpay: true });
    const order = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    const paid = h.razorpay.pay(order.id);
    const base = { ...intake(), plan: '1-month', ...paid };
    fail(h.api('POST', '/bookings', { body: { ...base, razorpay_signature: paid.razorpay_signature.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a')) } }), 400, 'SIGNATURE_INVALID');
    fail(h.api('POST', '/bookings', { body: { ...base, razorpay_signature: 'not-hex' } }), 400, 'SIGNATURE_INVALID');
    fail(h.api('POST', '/bookings', { body: { ...base, razorpay_order_id: 'order_x' } }), 400, 'SIGNATURE_INVALID');
    fail(h.api('POST', '/bookings', { body: { ...base, razorpay_payment_id: undefined } }), 400, 'VALIDATION');
    fail(h.api('POST', '/bookings', { body: { ...base, razorpay_order_id: order.id.replace('order_', 'order_mock_') } }), 400, 'SIGNATURE_INVALID');
    assert.equal(h.backend.records('Bookings').length, 0);
    ok(h.api('POST', '/bookings', { body: base }), 201);
  });

  test('payment belongs to another order / amount mismatch → 409 CONFLICT', () => {
    const h = ready({ razorpay: true });
    const o1 = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    const o2 = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    const p2 = h.razorpay.pay(o2.id);
    // attacker signs o1|p2 (impossible without the secret, but test the payment↔order check itself)
    const forged = { razorpay_order_id: o1.id, razorpay_payment_id: p2.razorpay_payment_id, razorpay_signature: h.razorpay.signature(o1.id, p2.razorpay_payment_id) };
    fail(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', ...forged } }), 409, 'CONFLICT');
    const o3 = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    const p3 = h.razorpay.pay(o3.id, { amount: 100 });
    fail(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', ...p3 } }), 409, 'CONFLICT');
  });

  test('ORDER_NOT_FOUND and plan/kind mismatch', () => {
    const h = ready({ razorpay: true });
    const rogue = JSON.parse(h.razorpay.handle({ method: 'post', url: 'https://api.razorpay.com/v1/orders', headers: { Authorization: 'Basic ' + Buffer.from(RZP_KEYS.keyId + ':' + RZP_KEYS.secret).toString('base64') }, payload: JSON.stringify({ amount: 100, currency: 'INR' }) }).body);
    const paid = h.razorpay.pay(rogue.id);
    fail(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', ...paid } }), 404, 'ORDER_NOT_FOUND');
    const o = ok(h.api('POST', '/payment/create-order', { body: { plan: '3-month', expectedAmountPaise: 999900 } }), 201);
    const p = h.razorpay.pay(o.id);
    fail(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', ...p } }), 409, 'CONFLICT');
    fail(h.api('POST', '/bookings/agreed', { body: { ...intake(), ...p } }), 409, 'CONFLICT');
    ok(h.api('POST', '/bookings', { body: { ...intake(), plan: '3-month', ...p } }), 201);
  });

  test('idempotent replay: 200 duplicate:true, same booking, one row, one email set', () => {
    const h = ready({ razorpay: true });
    const { paid, booking } = rzpBook(h);
    const first = ok(booking, 201);
    const mails = h.backend.mail.length;
    for (let i = 0; i < 3; i++) {
      const again = ok(h.api('POST', '/bookings', { body: { ...intake(), plan: '3-month', ...paid } }), 200);
      assert.equal(again.duplicate, true);
      assert.equal(again.bookingId, first.bookingId);
      assert.equal(again.receipt, first.receipt);
    }
    assert.equal(h.backend.records('Bookings').length, 1);
    assert.equal(h.backend.mail.length, mails);
  });

  test('amounts always come from the order, never from the request body', () => {
    const h = ready({ razorpay: true });
    const o = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    const p = h.razorpay.pay(o.id);
    const b = ok(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', ...p, amountPaise: 1, basePaise: 1, discountPaise: 399800, couponCode: 'FAKE' } }), 201);
    assert.equal(b.amountPaise, 399900);
    const row = h.backend.records('Bookings')[0];
    assert.equal(row.amountPaise, 399900);
    assert.equal(row.couponCode, '');
  });

  test('Razorpay network trouble: 2 failures then success; 3 failures → 502 PAYMENT_PROVIDER_ERROR', () => {
    const h = ready({ razorpay: true });
    h.razorpay.failures.push('network', 503);
    ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    h.razorpay.failures.push('timeout', 500, 'network');
    fail(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 502, 'PAYMENT_PROVIDER_ERROR');
    assert.equal(h.backend.records('Orders').length, 1);
    // verification step also retries, then a client retry succeeds
    const o = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    const p = h.razorpay.pay(o.id);
    h.razorpay.failures.push('network', 'network', 'network');
    fail(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', ...p } }), 502, 'PAYMENT_PROVIDER_ERROR');
    ok(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', ...p } }), 201);
    assert.ok(h.backend.records('Log').some((l) => l.kind === 'razorpay'));
  });

  test('wrong key secret → 502 (logged), nothing saved', () => {
    const h = ready({ razorpay: true });
    h.backend.props.set('RAZORPAY_KEY_SECRET', 'wrong-secret-value');
    fail(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 502, 'PAYMENT_PROVIDER_ERROR');
    assert.equal(h.backend.records('Orders').length, 0);
  });
});

describe('agreed amount', () => {
  test('limits and errors', () => {
    const h = ready({ mock: true });
    fail(h.api('POST', '/payment/create-agreed-order', { body: { amountPaise: 199899 } }), 400, 'AMOUNT_TOO_LOW');
    fail(h.api('POST', '/payment/create-agreed-order', { body: { amountPaise: 199900.5 } }), 400, 'VALIDATION');
    fail(h.api('POST', '/payment/create-agreed-order', { body: { amountPaise: '250000' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/payment/create-agreed-order', { body: { amountPaise: 100000001 } }), 400, 'VALIDATION');
    fail(h.api('POST', '/payment/create-agreed-order', { body: {} }), 400, 'VALIDATION');
  });

  test('agreed booking (real Razorpay path): kind agreed, plan null, summary', () => {
    const h = ready({ razorpay: true });
    const o = ok(h.api('POST', '/payment/create-agreed-order', { body: { amountPaise: 250000, expectedExtraMonths: 0 } }), 201);
    assert.equal(o.amount, 250000);
    assert.equal(o.planTitle, 'Agreed amount');
    const p = h.razorpay.pay(o.id);
    fail(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', ...p } }), 409, 'CONFLICT');
    const b = ok(h.api('POST', '/bookings/agreed', { body: { ...intake(), ...p } }), 201);
    assert.deepEqual(b.summary, { plan: null, amountPaise: 250000, paidMonths: null, extraMonths: 0 });
    const t = h.login();
    const list = ok(h.api('GET', '/bookings', { token: t, query: { plan: 'agreed' } }));
    assert.equal(list.total, 1);
    assert.equal(list.items[0].plan, null);
    assert.equal(list.items[0].kind, 'agreed');
    assert.equal(list.items[0].months, null);
  });
});

describe('intake validation (after payment, so lenient on what can change)', () => {
  test('required fields, enums, terms, dates', () => {
    const h = ready({ mock: true });
    const o = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    const pay = { plan: '1-month', razorpay_order_id: o.id, razorpay_payment_id: o.mockPaymentId, razorpay_signature: o.mockSignature };
    const bad = [
      { name: '' }, { age: 0 }, { age: 'abc' }, { gender: 'Other' }, { whatsapp: '12' }, { whatsapp: '=1+1' }, { email: 'nope' }, { cityState: '' },
      { batch: '' }, { joiningDate: '2020-01-01' }, { joiningDate: '2026-02-30' }, { practicedBefore: 'Maybe' }, { suryaNamaskar: '' },
      { metabolic: ['Cancer'] }, { endocrine: 'Thyroid' }, { agreeTerms: false }, { otherHealth: 'x'.repeat(1001) }, { weightKg: 'heavy' },
    ];
    for (const over of bad) {
      const e = fail(h.api('POST', '/bookings', { body: { ...intake(over), ...pay } }), 400, 'VALIDATION');
      assert.ok(Array.isArray(e.details) && e.details.length, JSON.stringify(over));
    }
    assert.equal(h.backend.records('Bookings').length, 0);
    const okBody = { ...intake({ age: '29', weightKg: null, instagram: '', metabolic: ['Diabetes', 'No'], otherHealth: 'Mild asthma', joiningDate: istDay(-1) }), ...pay };
    ok(h.api('POST', '/bookings', { body: okBody }), 201);
    const row = h.backend.records('Bookings')[0];
    assert.equal(row.age, 29);
    assert.equal(row.metabolic, 'Diabetes');
    assert.equal(row.weightKg, '');
  });
});

describe('reconcilePayments trigger', () => {
  test('paid at Razorpay but browser closed → booking created from the stored intake', () => {
    const h = ready({ razorpay: true });
    const o = ok(h.api('POST', '/payment/create-order', { body: { plan: '3-month', expectedAmountPaise: 999900, intake: intake({ name: 'Closed Browser' }) } }), 201);
    h.razorpay.pay(o.id);
    assert.match(h.reconcile(), /checked 0/, 'too fresh: the browser may still confirm');
    h.advance(3 * 60 * 1000);
    assert.match(h.reconcile(), /1 booked/);
    const b = h.backend.records('Bookings');
    assert.equal(b.length, 1);
    assert.equal(b[0].name, 'Closed Browser');
    assert.equal(b[0].source, 'reconcile');
    assert.equal(h.backend.records('Orders')[0].status, 'booked');
    assert.ok(h.backend.mail.some((m) => m.to === 'asha@example.com'));
    // the browser comes back later → duplicate, same booking
    const p = [...h.razorpay.payments.values()][0];
    const again = ok(h.api('POST', '/bookings', { body: { ...intake(), plan: '3-month', razorpay_order_id: o.id, razorpay_payment_id: p.id, razorpay_signature: h.razorpay.signature(o.id, p.id) } }), 200);
    assert.equal(again.duplicate, true);
    assert.match(h.reconcile(), /checked 0/);
  });

  test('no intake → order marked paid → admin summary paidWithoutBooking; later confirmation books it', () => {
    const h = ready({ razorpay: true });
    const t = h.login();
    const o = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    const paid = h.razorpay.pay(o.id, { status: 'authorized' });
    h.advance(5 * 60 * 1000);
    assert.match(h.reconcile(), /1 paid without details/);
    assert.equal(h.razorpay.payments.get(paid.razorpay_payment_id).status, 'captured', 'reconcile captures authorized payments');
    assert.equal(ok(h.api('GET', '/admin/summary', { token: t })).paidWithoutBooking, 1);
    ok(h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', ...paid } }), 201);
    assert.equal(ok(h.api('GET', '/admin/summary', { token: t })).paidWithoutBooking, 0);
  });

  test('coupon counted once via reconcile; unpaid orders just get lastCheckedAt; old/mock orders skipped', () => {
    const h = ready({ razorpay: true });
    const t = h.login();
    createCoupon(h, t, { code: 'REC10', maxUses: 5 });
    const o = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 359910, couponCode: 'REC10', intake: intake() } }), 201);
    const unpaid = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    h.razorpay.pay(o.id);
    h.advance(3 * 60 * 1000);
    h.reconcile();
    h.reconcile();
    assert.equal(ok(h.api('GET', '/coupons', { token: t }))[0].usedCount, 1);
    const unpaidRow = h.backend.records('Orders').find((r) => r.id === unpaid.id);
    assert.equal(unpaidRow.status, 'created');
    assert.ok(unpaidRow.lastCheckedAt);
    h.advance(49 * 3600 * 1000);
    const before = h.razorpay.requests.length;
    assert.match(h.reconcile(), /checked 0/);
    assert.equal(h.razorpay.requests.length, before);
    const m = ready({ mock: true });
    assert.match(m.reconcile(), /skipped/);
  });

  test('Razorpay down during reconcile: no crash, retried next run', () => {
    const h = ready({ razorpay: true });
    const o = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900, intake: intake() } }), 201);
    h.razorpay.pay(o.id);
    h.advance(3 * 60 * 1000);
    h.razorpay.failures.push('network', 'network', 'network');
    assert.match(h.reconcile(), /1 error/);
    assert.match(h.reconcile(), /1 booked/);
  });
});

describe('emails', () => {
  test('confirmation to the client + notification to the studio; failures never fail the booking', () => {
    const h = ready({ mock: true, props: { STUDIO_NOTIFY_EMAIL: 'studio@example.com' } });
    ok(mockBook(h).booking, 201);
    const client = h.backend.mail.find((m) => m.to === 'asha@example.com');
    assert.match(client.subject, /Booking confirmed.*\[TEST\]/);
    assert.match(client.htmlBody, /YS-\d{8}-[A-Z0-9]{6}/);
    const studio = h.backend.mail.find((m) => m.to === 'studio@example.com');
    assert.match(studio.subject, /New booking \[TEST\]: Asha Rao/);
    assert.equal(h.backend.records('Bookings')[0].emailStatus, 'sent');
    h.backend.mailQuota = 0;
    ok(mockBook(h, { over: { email: 'b@example.com' } }).booking, 201);
    assert.equal(h.backend.records('Bookings')[1].emailStatus, 'skipped');
    h.backend.mailQuota = 50;
    const orig = h.backend.dispatch.bind(h.backend);
    h.backend.dispatch = (op, a, id) => (op === 'mail.send' ? (() => { throw new Error('Mail service unavailable'); })() : orig(op, a, id));
    ok(mockBook(h, { over: { email: 'c@example.com' } }).booking, 201);
    h.backend.dispatch = orig;
    assert.equal(h.backend.records('Bookings')[2].emailStatus, 'failed');
    assert.ok(h.backend.records('Log').some((l) => l.kind === 'email'));
  });

  test('HTML in client data is escaped in emails', () => {
    const h = ready({ mock: true });
    ok(mockBook(h, { over: { name: '<script>alert(1)</script>', message: '<img src=x onerror=1>' } }).booking, 201);
    for (const m of h.backend.mail) {
      assert.ok(!/<script>/.test(m.htmlBody));
      assert.ok(!/<img src=x/.test(m.htmlBody));
    }
  });

  test('Brevo is used when BREVO_API_KEY is set', () => {
    const h = ready({ mock: true, props: { BREVO_API_KEY: 'xkeysib-test' } });
    ok(mockBook(h).booking, 201);
    assert.equal(h.backend.mail.length, 0);
    assert.ok(h.backend.fetchLog.filter((f) => f.url.includes('brevo')).length >= 2);
  });
});

test('createHarness sanity: harness never let an exception escape doPost/doGet', () => {
  const h = createHarness({ mock: true, allowEscape: true });
  h.setup();
  mockBook(h);
  assert.equal(h.escapedErrors.length, 0);
});
