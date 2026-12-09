/**
 * Offer landing page: leads, offer-priced orders, payment verification, Meta Conversions API signals,
 * admin follow-up (qualified / joined), reconcile hook.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createHarness, fail, intake, mockBook, ok, ready, rzpBook } from './helpers.mjs';

const META = { META_PIXEL_ID: '123456789012345', META_CAPI_TOKEN: 'EAAtesttoken' };

/** Fake Graph API. Returns the received events. mode: 'ok' | 'down' | 'reject' */
function fakeMeta(h) {
  const state = { mode: 'ok', events: [] };
  h.backend.fetchRoutes.unshift({
    test: (u) => u.startsWith('https://graph.facebook.com/'),
    handle: (req) => {
      if (state.mode === 'down') throw new Error('DNS error');
      const p = JSON.parse(req.payload);
      assert.match(req.url, /\/v21\.0\/123456789012345\/events$/);
      assert.equal(p.access_token, 'EAAtesttoken');
      if (state.mode === 'reject') return { code: 400, body: JSON.stringify({ error: { message: 'Invalid parameter' } }) };
      state.events.push(...p.data);
      return { code: 200, body: JSON.stringify({ events_received: p.data.length }) };
    },
  });
  return state;
}

const track = { utmSource: 'facebook', utmCampaign: 'year-end', utmContent: 'reel-1', fbclid: 'IwAR123', fbp: 'fb.1.1700000000000.123456', fbc: 'fb.1.1700000000000.IwAR123', userAgent: 'Mozilla/5.0 Test', pageUrl: 'https://offer.yogsakshi.com/?utm_source=facebook' };

function harness(extraProps = {}, mock = true) {
  const h = createHarness({ mock, razorpay: !mock, props: { ...META, ...extraProps } });
  h.setup();
  return h;
}

describe('offer config + call-back leads', () => {
  const h = harness();
  const meta = fakeMeta(h);
  const t = h.login();

  test('config exposes offer prices (not the website prices) and the Pixel ID', () => {
    const c = ok(h.get('/offer/config'));
    assert.deepEqual(Object.fromEntries(Object.entries(c.plans).map(([k, v]) => [k, v.amountPaise])), { '1-month': 149900, '3-month': 399900, '6-month': 599900, demo: 29900 });
    assert.equal(c.pixelId, META.META_PIXEL_ID);
    assert.equal(c.paymentMode, 'mock');
    const site = ok(h.get('/site-content'));
    assert.notEqual(site.pricing.plans.find((p) => p.planId === '3-month').amountPaise, 399900, 'website prices untouched');
  });

  test('call-back form: validation, lead saved with ad tracking, Lead event with same event_id, studio email', () => {
    fail(h.api('POST', '/leads', { body: { name: '', phone: '98765' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/leads', { body: { name: 'A', phone: '12345 67890' } }), 400, 'VALIDATION');
    const mailBefore = h.backend.mail.length;
    const d = ok(h.api('POST', '/leads', { body: { name: 'Priya Nair', phone: '+91 98765 43210', eventId: 'lead_abc123xyz', ...track } }), 201);
    assert.equal(d.eventId, 'lead_abc123xyz');
    assert.equal(meta.events.length, 1);
    const ev = meta.events[0];
    assert.equal(ev.event_name, 'Lead');
    assert.equal(ev.event_id, 'lead_abc123xyz');
    assert.equal(ev.action_source, 'website');
    assert.equal(ev.user_data.fbc, track.fbc);
    assert.equal(ev.user_data.fbp, track.fbp);
    assert.match(ev.user_data.ph[0], /^[a-f0-9]{64}$/);
    assert.equal(h.backend.mail.length, mailBefore + 1);
    const list = ok(h.api('GET', '/leads', { token: t }));
    assert.equal(list.items.length, 1);
    const l = list.items[0];
    assert.equal(l.phone, '9876543210');
    assert.equal(l.utm.campaign, 'year-end');
    assert.equal(l.fromMetaAd, true);
    assert.equal(l.signals.Lead.status, 'sent');
    assert.equal(list.counts.new, 1);
    assert.equal(list.meta.connected, true);
  });

  test('same phone again merges into one lead and does not double-count the Lead event', () => {
    const d = ok(h.api('POST', '/leads', { body: { name: 'Priya N', phone: '9876543210', eventId: 'lead_second0001' } }), 201);
    assert.equal(d.counted, false);
    assert.equal(meta.events.length, 1);
    const list = ok(h.api('GET', '/leads', { token: t }));
    assert.equal(list.items.length, 1);
    assert.equal(list.items[0].visits, 2);
    assert.equal(list.items[0].utm.campaign, 'year-end', 'first ad click kept');
  });

  test('honeypot and rate limit', () => {
    ok(h.api('POST', '/leads', { body: { name: 'Bot', phone: '9999999999', website: 'x' } }), 201);
    for (let i = 0; i < 6; i++) ok(h.api('POST', '/leads', { body: { name: 'Spam', phone: '9111111111' } }), 201);
    fail(h.api('POST', '/leads', { body: { name: 'Spam', phone: '9111111111' } }), 429, 'RATE_LIMITED');
    assert.ok(!ok(h.api('GET', '/leads', { token: t })).items.some((x) => x.name === 'Bot'));
  });

  test('admin: qualified → QualifiedLead once; joined → Purchase once with value; notes; filters; auth', () => {
    fail(h.api('GET', '/leads'), 401, 'UNAUTHORIZED');
    const id = ok(h.api('GET', '/leads', { token: t, query: { q: 'priya' } })).items[0]._id;
    const n0 = meta.events.length;
    const q = ok(h.api('PATCH', '/leads/' + id, { token: t, body: { status: 'qualified', notes: 'Wants evening batch' } }));
    assert.equal(q.status, 'qualified');
    assert.equal(q.notes, 'Wants evening batch');
    assert.equal(q.signals.QualifiedLead.status, 'sent');
    assert.equal(meta.events[n0].event_name, 'QualifiedLead');
    assert.equal(meta.events[n0].event_id, 'ql_' + id);
    ok(h.api('PATCH', '/leads/' + id, { token: t, body: { status: 'contacted' } }));
    ok(h.api('PATCH', '/leads/' + id, { token: t, body: { status: 'qualified' } }));
    assert.equal(meta.events.filter((e) => e.event_name === 'QualifiedLead').length, 1, 'no second QualifiedLead');
    const c = ok(h.api('PATCH', '/leads/' + id, { token: t, body: { status: 'converted', valuePaise: 399900 } }));
    assert.equal(c.signals.Purchase.status, 'sent');
    const pur = meta.events.find((e) => e.event_name === 'Purchase');
    assert.equal(pur.custom_data.value, 3999);
    assert.equal(pur.custom_data.currency, 'INR');
    ok(h.api('PATCH', '/leads/' + id, { token: t, body: { status: 'converted' } }));
    assert.equal(meta.events.filter((e) => e.event_name === 'Purchase').length, 1);
    assert.equal(ok(h.api('GET', '/leads', { token: t, query: { status: 'converted' } })).items.length, 1);
    fail(h.api('PATCH', '/leads/' + id, { token: t, body: { status: 'nope' } }), 400, 'VALIDATION');
    fail(h.api('PATCH', '/leads/nope', { token: t, body: { status: 'lost' } }), 404, 'NOT_FOUND');
  });

  test('delete', () => {
    const id = ok(h.api('GET', '/leads', { token: t, query: { q: 'spam' } })).items[0]._id;
    ok(h.api('DELETE', '/leads/' + id, { token: t }));
    assert.ok(!ok(h.api('GET', '/leads', { token: t })).items.some((x) => x._id === id));
  });
});

describe('Meta not connected / failing', () => {
  test('without Meta settings: everything works, signals recorded as off, re-send explains setup', () => {
    const h = ready({ mock: true });
    const t = h.login();
    assert.equal(ok(h.get('/offer/config')).pixelId, null);
    ok(h.api('POST', '/leads', { body: { name: 'Anu', phone: '9000000001' } }), 201);
    const l = ok(h.api('GET', '/leads', { token: t })).items[0];
    assert.equal(l.signals.Lead.status, 'off');
    fail(h.api('POST', '/leads/' + l._id + '/signal', { token: t, body: { event: 'Lead' } }), 503, 'SETUP_REQUIRED');
    assert.ok(!h.backend.fetchLog.some((f) => f.url.includes('graph.facebook.com')));
  });

  test('Meta down: the lead is still saved; error recorded; re-send works later', () => {
    const h = harness();
    const meta = fakeMeta(h);
    const t = h.login();
    meta.mode = 'down';
    ok(h.api('POST', '/leads', { body: { name: 'Ravi', phone: '9000000002', eventId: 'lead_ravi000001' } }), 201);
    let l = ok(h.api('GET', '/leads', { token: t })).items[0];
    assert.equal(l.signals.Lead.status, 'error');
    meta.mode = 'ok';
    l = ok(h.api('POST', '/leads/' + l._id + '/signal', { token: t, body: { event: 'Lead' } }));
    assert.equal(l.signals.Lead.status, 'sent');
    assert.equal(meta.events[0].event_id, 'lead_ravi000001', 'same event id as the browser Pixel');
    fail(h.api('POST', '/leads/' + l._id + '/signal', { token: t, body: { event: 'Lead' } }), 409, 'CONFLICT');
    fail(h.api('POST', '/leads/' + l._id + '/signal', { token: t, body: { event: 'Purchase' } }), 409, 'CONFLICT');
  });
});

describe('offer checkout', () => {
  const buyer = { name: 'Meera Iyer', phone: '9123456789', email: 'meera@example.com', batch: '6:30 PM' };

  test('mock mode: order at offer price → verify → booking + lead paid; Purchase not sent for test payments', () => {
    const h = harness();
    const meta = fakeMeta(h);
    const t = h.login();
    fail(h.api('POST', '/offer/create-order', { body: { plan: '3-month', expectedAmountPaise: 399900, ...buyer, batch: '9:00 PM' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/offer/create-order', { body: { plan: '3-month', expectedAmountPaise: 500000, ...buyer } }), 409, 'PRICE_CHANGED');
    const o = ok(h.api('POST', '/offer/create-order', { body: { plan: '3-month', expectedAmountPaise: 399900, eventId: 'ic_meera00001', ...buyer, ...track } }), 201);
    assert.equal(o.amount, 399900);
    assert.equal(o.prefill.contact, '+919123456789');
    assert.equal(meta.events.at(-1).event_name, 'InitiateCheckout');
    assert.equal(meta.events.at(-1).custom_data.value, 3999);
    let l = ok(h.api('GET', '/leads', { token: t })).items[0];
    assert.equal(l.status, 'checkout');
    const v = ok(h.api('POST', '/offer/verify', { body: { razorpay_order_id: o.id, razorpay_payment_id: o.mockPaymentId, razorpay_signature: o.mockSignature } }), 201);
    assert.equal(v.amountPaise, 399900);
    assert.equal(v.planTitle, '3 Months');
    const again = ok(h.api('POST', '/offer/verify', { body: { razorpay_order_id: o.id, razorpay_payment_id: o.mockPaymentId, razorpay_signature: o.mockSignature } }), 200);
    assert.equal(again.duplicate, true);
    const bookings = ok(h.api('GET', '/bookings', { token: t, query: { includeMock: 'true' } })).items;
    assert.equal(bookings.length, 1);
    assert.equal(bookings[0].source, 'offer-page');
    assert.equal(bookings[0].batch, '6:30 PM');
    assert.equal(bookings[0].whatsapp, '+91 9123456789');
    l = ok(h.api('GET', '/leads', { token: t })).items[0];
    assert.equal(l.status, 'paid');
    assert.equal(l.valuePaise, 399900);
    assert.ok(!meta.events.some((e) => e.event_name === 'Purchase'), 'test payment is never reported to Meta');
    fail(h.api('POST', '/offer/verify', { body: { razorpay_order_id: o.id, razorpay_payment_id: o.mockPaymentId, razorpay_signature: 'a'.repeat(64) } }), 400, 'SIGNATURE_INVALID');
  });

  test('payments off → 503, lead form still works', () => {
    const h = createHarness({ props: META });
    h.setup();
    fakeMeta(h);
    fail(h.api('POST', '/offer/create-order', { body: { plan: 'demo', expectedAmountPaise: 29900, ...buyer } }), 503, 'PAYMENTS_DISABLED');
    ok(h.api('POST', '/leads', { body: { name: 'X Y', phone: '9876500000' } }), 201);
  });

  test('Razorpay (test keys): verify checks the payment; Purchase sent once with the payment id; website orders cannot be used here', () => {
    const h = harness({}, false);
    const meta = fakeMeta(h);
    const t = h.login();
    const o = ok(h.api('POST', '/offer/create-order', { body: { plan: 'demo', expectedAmountPaise: 29900, eventId: 'ic_demo000001', ...buyer, ...track } }), 201);
    assert.equal(o.amount, 29900);
    const paid = h.razorpay.pay(o.id, { status: 'captured' });
    const v = ok(h.api('POST', '/offer/verify', { body: paid }), 201);
    assert.equal(v.purchaseEventId, 'pur_' + paid.razorpay_payment_id);
    const pur = meta.events.filter((e) => e.event_name === 'Purchase');
    assert.equal(pur.length, 1);
    assert.equal(pur[0].event_id, 'pur_' + paid.razorpay_payment_id);
    assert.equal(pur[0].custom_data.value, 299);
    ok(h.api('POST', '/offer/verify', { body: paid }), 200);
    assert.equal(meta.events.filter((e) => e.event_name === 'Purchase').length, 1);
    const l = ok(h.api('GET', '/leads', { token: t })).items[0];
    assert.equal(l.status, 'paid');
    assert.equal(l.paymentId, paid.razorpay_payment_id);
    // a normal website order cannot be confirmed through the offer endpoint
    const site = ok(h.get('/site-content'));
    const amt = site.pricing.plans.find((p) => p.planId === '1-month').amountPaise;
    const wo = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: amt } }), 201);
    fail(h.api('POST', '/offer/verify', { body: h.razorpay.pay(wo.id, { status: 'captured' }) }), 409, 'CONFLICT');
  });

  test('browser closed after paying → reconcile books it, lead paid, Purchase sent', () => {
    const h = harness({}, false);
    const meta = fakeMeta(h);
    const t = h.login();
    const o = ok(h.api('POST', '/offer/create-order', { body: { plan: '6-month', expectedAmountPaise: 599900, ...buyer, ...track } }), 201);
    h.razorpay.pay(o.id, { status: 'captured' });
    h.advance(3 * 60 * 1000);
    assert.match(h.reconcile(), /1 booked/);
    const l = ok(h.api('GET', '/leads', { token: t })).items[0];
    assert.equal(l.status, 'paid');
    assert.equal(meta.events.filter((e) => e.event_name === 'Purchase').length, 1);
    const b = ok(h.api('GET', '/bookings', { token: t })).items[0];
    assert.equal(b.amountPaise, 599900);
  });

  test('setup creates the Leads tab and checkSetup passes it', () => {
    const h = harness();
    assert.match(h.checkSetup(), /"Leads": 0 row\(s\)/);
  });
});

describe('main-website booking auto-converts a matching offer-page lead', () => {
  test('ad lead → books on the website (same phone) → marked joined + Meta Purchase, once', () => {
    const h = harness({}, false); // real (fake-Razorpay) keys, so Purchase is reported
    const meta = fakeMeta(h);
    const t = h.login();
    // an ad lead leaves a call-back request on the offer page
    ok(h.api('POST', '/leads', { body: { name: 'Divya Rao', phone: '9876500011', eventId: 'lead_divya0001', ...track } }), 201);
    assert.equal(meta.events.at(-1).event_name, 'Lead');
    // later she books on the MAIN website checkout with the same WhatsApp number (different format)
    const booking = rzpBook(h, { plan: '3-month', over: { whatsapp: '+91 98765 00011' } }).booking;
    ok(booking, 201);
    const lead = ok(h.api('GET', '/leads', { token: t })).items.find((l) => l.phone === '9876500011');
    assert.equal(lead.status, 'converted');
    assert.equal(lead.bookingId, booking.data.bookingId);
    assert.ok(lead.valuePaise > 0);
    const pur = meta.events.filter((e) => e.event_name === 'Purchase');
    assert.equal(pur.length, 1, 'exactly one Purchase');
    assert.equal(pur[0].event_id, 'pur_' + booking.data.paymentId);
    assert.equal(pur[0].user_data.fbc, track.fbc, 'ad attribution carried from the first click');
    // a second booking by the same person does not double-count
    rzpBook(h, { plan: '1-month', over: { whatsapp: '9876500011', email: 'divya2@example.com' } });
    assert.equal(meta.events.filter((e) => e.event_name === 'Purchase').length, 1, 'no second Purchase');
  });

  test('a website booking with no matching lead does nothing (no Purchase)', () => {
    const h = harness({}, false);
    const meta = fakeMeta(h);
    rzpBook(h, { plan: '1-month', over: { whatsapp: '9999900000' } });
    assert.ok(!meta.events.some((e) => e.event_name === 'Purchase'));
  });

  test('offer-page payment does not also fire from the website path (test mode never reports)', () => {
    const h = harness(); // mock payments
    const meta = fakeMeta(h);
    const t = h.login();
    const o = ok(h.api('POST', '/offer/create-order', { body: { plan: '3-month', expectedAmountPaise: 399900, name: 'Meera Rao', phone: '9876500022', email: 'meera@example.com', batch: '6:30 PM', ...track } }), 201);
    ok(h.api('POST', '/offer/verify', { body: { razorpay_order_id: o.id, razorpay_payment_id: o.mockPaymentId, razorpay_signature: o.mockSignature } }), 201);
    const lead = ok(h.api('GET', '/leads', { token: t })).items.find((l) => l.phone === '9876500022');
    assert.equal(lead.status, 'paid');
    assert.ok(!meta.events.some((e) => e.event_name === 'Purchase'), 'test payment never reported');
  });

  test('reconcile path: website booking finalized by the trigger also converts the lead', () => {
    const h = harness({}, false);
    const meta = fakeMeta(h);
    const t = h.login();
    ok(h.api('POST', '/leads', { body: { name: 'Anita K', phone: '9876500033', eventId: 'lead_anita0001', ...track } }), 201);
    const content = ok(h.get('/site-content'));
    const amt = content.pricing.plans.find((p) => p.planId === '3-month').amountPaise;
    const order = ok(h.api('POST', '/payment/create-order', { body: { plan: '3-month', expectedAmountPaise: amt, intake: intake({ whatsapp: '9876500033' }) } }), 201);
    h.razorpay.pay(order.id, { status: 'captured' }); // customer paid but the browser closed
    h.advance(3 * 60 * 1000);
    assert.match(h.reconcile(), /1 booked/);
    const lead = ok(h.api('GET', '/leads', { token: t })).items.find((l) => l.phone === '9876500033');
    assert.equal(lead.status, 'converted');
    assert.equal(meta.events.filter((e) => e.event_name === 'Purchase').length, 1);
  });
});
