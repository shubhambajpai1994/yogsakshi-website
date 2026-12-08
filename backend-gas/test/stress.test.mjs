/**
 * Stress tests. Concurrency runs through a pool of 30 worker threads (Apps Script's
 * simultaneous-execution limit) whose Sheet / Cache / Lock calls are synchronous RPCs
 * into one shared in-memory Google backend, so executions interleave at every
 * service call exactly where real concurrent Apps Script executions would.
 * Prints a numbers report at the end.
 */
import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';
import { ADMIN, createCoupon, createHarness, intake, istDay, ok, ready } from './helpers.mjs';

const report = [];
const pct = (arr, p) => {
  const s = [...arr].sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] : 0;
};
const fmt = (n) => (n >= 100 ? n.toFixed(0) : n.toFixed(1));
const envOf = (h, r) => {
  assert.equal(r.escaped, null, 'exception escaped doPost/doGet: ' + r.escaped);
  const env = h.parseEnvelope(r.result);
  assert.equal(typeof env.ok, 'boolean');
  assert.equal(typeof env.status, 'number');
  if (env.ok) assert.ok('data' in env);
  else {
    assert.equal(typeof env.error, 'string');
    assert.equal(typeof env.code, 'string');
  }
  return env;
};

after(() => {
  console.log('\n================ STRESS REPORT ================');
  for (const line of report) console.log(line);
  console.log('===============================================\n');
});

describe('concurrency through the script lock (30 parallel executions)', { timeout: 300000 }, () => {
  const h = ready({ razorpay: true });
  h.backend.latency = () => (Math.random() < 0.3 ? 1 : 0); // jitter to shake interleavings
  const token = h.login();
  createCoupon(h, token, { code: 'LIMITED10', maxUses: 10 });
  const post = (tag, payload) => ({ tag, fn: 'doPost', arg: h.postEvent(payload) });
  const get = (tag, path) => ({ tag, fn: 'doGet', arg: h.getEvent(path) });
  const all = [];

  after(() => h.close());

  test('wave 1: 330 mixed executions (orders, coupon race, enquiries, public reads, admin edits)', async () => {
    const jobs = [];
    for (let i = 0; i < 80; i++) jobs.push(post('order', { method: 'POST', path: '/payment/create-order', body: { plan: '3-month', expectedAmountPaise: 999900, intake: intake({ name: 'Client ' + i }) } }));
    for (let i = 0; i < 40; i++) jobs.push(post('coupon-order', { method: 'POST', path: '/payment/create-order', body: { plan: '1-month', expectedAmountPaise: 359910, couponCode: 'LIMITED10' } }));
    for (let i = 0; i < 100; i++) jobs.push(post('enquiry', { method: 'POST', path: '/enquiries', body: { name: 'Enq ' + i, email: `enq${i}@x.io`, message: 'Concurrent message ' + i } }));
    const paths = ['/site-content', '/testimonials', '/faqs', '/blog', '/instagram/feed', '/class-schedule/group', '/pricing', '/popup-banner'];
    for (let i = 0; i < 80; i++) jobs.push(get('read', paths[i % paths.length]));
    for (let i = 0; i < 30; i++) jobs.push(post('faq-create', { method: 'POST', path: '/faqs', token, body: { question: 'Concurrent FAQ ' + i + '?', answer: 'A' + i } }));
    jobs.sort(() => Math.random() - 0.5);
    const t0 = performance.now();
    const res = await h.concurrent(jobs);
    const wall = performance.now() - t0;
    all.push(...res);
    const envs = res.map((r) => ({ tag: r.tag, env: envOf(h, r), r }));
    const by = (tag) => envs.filter((e) => e.tag === tag);
    // no lost writes
    const enq201 = by('enquiry').filter((e) => e.env.status === 201).length;
    assert.equal(enq201, 100, JSON.stringify(by('enquiry').find((e) => e.env.status !== 201)?.env));
    assert.equal(h.backend.records('Enquiries').length, 100);
    assert.equal(new Set(h.backend.records('Enquiries').map((r) => r.id)).size, 100);
    assert.ok(by('faq-create').every((e) => e.env.status === 201));
    const faqs = h.backend.records('Faqs');
    assert.equal(faqs.length, 13 + 30);
    assert.equal(new Set(faqs.map((f) => f.id)).size, 43);
    assert.ok(by('order').every((e) => e.env.status === 201));
    assert.ok(by('read').every((e) => e.env.status === 200));
    // coupon race: at most maxUses holders
    const couponOk = by('coupon-order').filter((e) => e.env.status === 201);
    const couponRejected = by('coupon-order').filter((e) => e.env.code === 'COUPON_INVALID');
    assert.equal(couponOk.length + couponRejected.length, 40);
    assert.ok(couponOk.length <= 10, 'holds: ' + couponOk.length);
    assert.equal(couponOk.length, 10, 'exactly maxUses holds granted');
    assert.equal(h.backend.records('Orders').length, 80 + 10);
    assert.equal(envs.filter((e) => e.env.code === 'BUSY').length, 0);
    h.wave1 = { orders: by('order').map((e) => e.env.data), couponOrders: couponOk.map((e) => e.env.data) };
    report.push(`wave 1: ${res.length} executions in ${fmt(wall)} ms wall (30 workers); coupon race: ${couponOk.length}/40 got LIMITED10 (maxUses 10)`);
  });

  test('wave 2: 339 executions incl. the SAME payment fired 50× and all coupon orders paid', async () => {
    const { orders, couponOrders } = h.wave1;
    const jobs = [];
    const paidAll = [];
    for (const o of orders) {
      const p = h.razorpay.pay(o.id, { status: Math.random() < 0.3 ? 'authorized' : 'captured' });
      paidAll.push(p);
      jobs.push(post('book', { method: 'POST', path: '/bookings', body: { ...intake({ email: o.id + '@x.io' }), plan: '3-month', ...p } }));
    }
    const dupOrder = orders[0];
    const dupPay = paidAll[0];
    for (let i = 0; i < 49; i++) jobs.push(post('dup', { method: 'POST', path: '/bookings', body: { ...intake({ email: dupOrder.id + '@x.io' }), plan: '3-month', ...dupPay } }));
    for (const o of couponOrders) {
      const p = h.razorpay.pay(o.id);
      jobs.push(post('coupon-book', { method: 'POST', path: '/bookings', body: { ...intake(), plan: '1-month', couponCode: 'LIMITED10', ...p } }));
    }
    for (let i = 0; i < 40; i++) jobs.push(post('coupon-order-late', { method: 'POST', path: '/payment/create-order', body: { plan: '1-month', expectedAmountPaise: 359910, couponCode: 'LIMITED10' } }));
    for (let i = 0; i < 15; i++) jobs.push(post('enquiry', { method: 'POST', path: '/enquiries', body: { name: 'Late ' + i, phone: '98765' + String(10000 + i), message: 'Wave two' } }));
    for (let i = 0; i < 120; i++) jobs.push(get('read', ['/site-content', '/faqs', '/testimonials'][i % 3]));
    const ids = ok(h.get('/testimonials')).map((t) => t._id);
    for (let i = 0; i < 20; i++) jobs.push(post('admin-edit', { method: 'PUT', path: '/testimonials/' + ids[i], token, body: { city: 'City ' + i } }));
    for (let i = 0; i < 5; i++) jobs.push(post('admin-reorder', { method: 'PUT', path: '/faqs/reorder', token, body: { ids: ok(h.get('/faqs')).map((f) => f._id).reverse() } }));
    jobs.sort(() => Math.random() - 0.5);
    const t0 = performance.now();
    const res = await h.concurrent(jobs);
    const wall = performance.now() - t0;
    all.push(...res);
    const envs = res.map((r) => ({ tag: r.tag, env: envOf(h, r) }));
    const by = (tag) => envs.filter((e) => e.tag === tag);
    // bookings: one per payment, none lost
    assert.ok(by('book').every((e) => e.env.ok), JSON.stringify(by('book').find((e) => !e.env.ok)?.env));
    const bookings = h.backend.records('Bookings');
    assert.equal(bookings.length, orders.length + couponOrders.length);
    assert.equal(new Set(bookings.map((b) => b.razorpayPaymentId)).size, bookings.length, 'no duplicate payment ids');
    // the same payment fired 50×: exactly one 201, 49 duplicates, one booking id
    const dupEnvs = [...by('dup'), ...by('book').filter((e) => e.env.data.paymentId === dupPay.razorpay_payment_id)];
    assert.equal(dupEnvs.length, 50);
    assert.equal(dupEnvs.filter((e) => e.env.status === 201).length, 1);
    assert.equal(dupEnvs.filter((e) => e.env.status === 200 && e.env.data.duplicate === true).length, 49);
    assert.equal(new Set(dupEnvs.map((e) => e.env.data.bookingId)).size, 1);
    assert.equal(bookings.filter((b) => b.razorpayPaymentId === dupPay.razorpay_payment_id).length, 1);
    // authorized payments were all captured
    for (const p of paidAll) assert.equal(h.razorpay.payments.get(p.razorpay_payment_id).status, 'captured');
    // coupon never exceeds maxUses, late orders all refused
    assert.ok(by('coupon-book').every((e) => e.env.status === 201));
    assert.ok(by('coupon-order-late').every((e) => e.env.code === 'COUPON_INVALID'), 'no new holds once used up');
    const coupon = ok(h.api('GET', '/coupons', { token })).find((c) => c.code === 'LIMITED10');
    assert.equal(coupon.usedCount, 10);
    assert.ok(bookings.filter((b) => b.couponCode === 'LIMITED10').length <= 10);
    // other writes
    assert.equal(h.backend.records('Enquiries').length, 115);
    assert.ok(by('admin-edit').every((e) => e.env.status === 200));
    const tl = ok(h.get('/testimonials'));
    for (let i = 0; i < 20; i++) assert.equal(tl.find((t) => t._id === ids[i]).city, 'City ' + i);
    assert.equal(envs.filter((e) => e.env.code === 'BUSY').length, 0);
    assert.equal(h.escapedErrors.length, 0);
    report.push(`wave 2: ${res.length} executions in ${fmt(wall)} ms wall; ${bookings.length} bookings, 0 duplicates (same payment fired 50×), LIMITED10 usedCount ${coupon.usedCount}/10`);
  });

  test('latency numbers', () => {
    const wall = all.map((r) => r.wallMs);
    const exec = all.map((r) => r.ms);
    const calls = all.map((r) => r.calls.total);
    const byTag = {};
    for (const r of all) (byTag[r.tag] ||= []).push(r.ms);
    report.push(`executions: ${all.length} · exec ms p50 ${fmt(pct(exec, 50))} p95 ${fmt(pct(exec, 95))} max ${fmt(Math.max(...exec))} · queued+exec p95 ${fmt(pct(wall, 95))} ms`);
    report.push('per kind exec p95 (ms): ' + Object.entries(byTag).map(([k, v]) => `${k} ${fmt(pct(v, 95))}`).join(', '));
    report.push(`service calls per execution: p50 ${pct(calls, 50)} p95 ${pct(calls, 95)} max ${Math.max(...calls)}`);
    assert.ok(pct(exec, 95) < 5000, 'p95 execution time in the harness should stay well under 5 s');
  });
});

describe('large data (5,000 bookings, 2,000 enquiries)', { timeout: 300000 }, () => {
  const h = ready({ mock: true });
  const token = h.login();
  const b = h.backend;
  const plans = [['1-month', '1 Month Plan', 1, 399900], ['3-month', '3 Month Plan', 3, 999900], ['6-month', '6 Month Plan', 6, 1799900]];
  const batches = ['6:00 AM', '7:00 AM', '8:30 AM', '6:30 PM'];
  const esc = (s) => (typeof s === 'string' && /^[=+\-@']|^\d|^(true|false)$/i.test(s) ? "'" + s : s);
  const now = Date.now();
  const expected = [];

  test('bulk-load rows the way the bundle writes them', () => {
    const headers = b.rows('Bookings')[0];
    const rows = [];
    for (let i = 0; i < 5000; i++) {
      const agreed = i % 10 === 9;
      const [planId, title, months, price] = plans[i % 3];
      const amount = agreed ? 200000 + i : price - (i % 7 === 0 ? 10000 : 0);
      const rec = {
        id: 'bk' + String(i).padStart(22, '0'), createdAt: new Date(now - i * 3600 * 1000).toISOString(), receipt: 'YS-20260101-' + String(i).padStart(6, '0'),
        status: 'confirmed', name: i === 42 ? 'Zed "Quote", Esq.' : 'Client ' + i, email: `c${i}@x.io`, whatsapp: '+91 90000 ' + String(i).padStart(5, '0'),
        instagram: '@c' + i, plan: agreed ? '' : planId, planTitle: agreed ? 'Agreed amount' : title, kind: agreed ? 'agreed' : 'plan',
        months: agreed ? '' : months, extraMonths: 0, batch: batches[i % 4], joiningDate: '2026-12-20', amountPaise: amount, basePaise: agreed ? amount : price,
        discountPaise: agreed ? 0 : price - amount, couponCode: '', currency: 'INR', age: 20 + (i % 40), weightKg: '', gender: i % 2 ? 'Male' : 'Female',
        cityState: 'City ' + (i % 50), yogaType: 'Online Group Yoga', practicedBefore: 'No', suryaNamaskar: 'Yes', metabolic: 'No', endocrine: 'No',
        otherHealth: '', message: i === 7 ? 'multi\nline, message' : '', agreeTerms: true, razorpayOrderId: 'order_' + String(i).padStart(14, 'A'),
        razorpayPaymentId: 'pay_' + String(i).padStart(14, 'B'), emailStatus: 'sent', mock: i % 25 === 0, source: 'checkout', updatedAt: '',
      };
      rows.push(headers.map((hd) => esc(rec[hd] ?? '')));
      expected.push(rec);
    }
    const s = b.sheet('Bookings');
    b.dispatch('sh.insertRowsAfter', { name: 'Bookings', after: s.maxRows, n: 5000 });
    b.dispatch('rg.setValues', { name: 'Bookings', r: 2, c: 1, nr: rows.length, nc: headers.length, values: rows });
    const eh = b.rows('Enquiries')[0];
    const erows = [];
    for (let i = 0; i < 2000; i++) {
      const rec = { id: 'eq' + String(i).padStart(22, '0'), createdAt: new Date(now - i * 60000).toISOString(), status: ['new', 'read', 'replied', 'archived'][i % 4], name: 'Person ' + i, phone: '', email: `p${i}@y.io`, message: i % 100 === 0 ? 'needle in a haystack' : 'hello', updatedAt: '' };
      erows.push(eh.map((hd) => esc(rec[hd] ?? '')));
    }
    b.dispatch('sh.insertRowsAfter', { name: 'Enquiries', after: b.sheet('Enquiries').maxRows, n: 2000 });
    b.dispatch('rg.setValues', { name: 'Enquiries', r: 2, c: 1, nr: erows.length, nc: eh.length, values: erows });
    assert.equal(b.records('Bookings').length, 5000);
  });

  test('list / filter / stats / pagination are exact', () => {
    const t0 = performance.now();
    const all = h.api('GET', '/bookings', { token, query: { includeMock: 'true', limit: 200, page: 25 } });
    const ms = performance.now() - t0;
    const d = ok(all);
    assert.equal(d.total, 5000);
    assert.equal(d.items.length, 200);
    assert.equal(d.items[199].receipt, expected[4999].receipt, 'createdAt desc, last page');
    assert.equal(d.stats.totalPaise, expected.reduce((n, r) => n + r.amountPaise, 0));
    const nonMock = expected.filter((r) => !r.mock);
    assert.equal(ok(h.api('GET', '/bookings', { token })).stats.count, nonMock.length);
    const sixAm3m = nonMock.filter((r) => r.plan === '3-month' && r.batch === '6:00 AM');
    const f = ok(h.api('GET', '/bookings', { token, query: { plan: '3-month', batch: '6:00 AM' } }));
    assert.equal(f.total, sixAm3m.length);
    assert.equal(f.stats.totalPaise, sixAm3m.reduce((n, r) => n + r.amountPaise, 0));
    assert.equal(ok(h.api('GET', '/bookings', { token, query: { plan: 'agreed', includeMock: 'true' } })).total, 500);
    assert.equal(ok(h.api('GET', '/bookings', { token, query: { q: 'pay_' + String(1234).padStart(14, 'B') } })).items[0].name, 'Client 1234');
    const from = istDay(-10, now);
    const to = istDay(-5, now);
    const inRange = nonMock.filter((r) => {
      const day = new Date(Date.parse(r.createdAt) + 330 * 60000).toISOString().slice(0, 10);
      return day >= from && day <= to;
    });
    assert.equal(ok(h.api('GET', '/bookings', { token, query: { from, to } })).total, inRange.length);
    report.push(`5,000 bookings: list+filter+stats in ${fmt(ms)} ms (harness), ${all._meta.calls.sheet} Sheet calls`);
  });

  test('CSV of 5,000 rows: every row present, parseable, quoting intact', () => {
    const t0 = performance.now();
    const env = h.api('POST', '/bookings/export.csv', { token, query: { includeMock: 'true' } });
    const ms = performance.now() - t0;
    const d = ok(env);
    assert.equal(d.count, 5000);
    const rows = parseCsv(d.content.slice(1));
    assert.equal(rows.length, 5001);
    assert.ok(rows.every((r) => r.length === rows[0].length), 'every row has the same number of cells');
    const receiptCol = rows[0].indexOf('Receipt');
    assert.deepEqual(new Set(rows.slice(1).map((r) => r[receiptCol])).size, 5000);
    const zed = rows.find((r) => r.includes('Zed "Quote", Esq.'));
    assert.ok(zed, 'quoted name round-trips');
    assert.ok(rows.find((r) => r.includes('multi\nline, message')));
    assert.ok(rows.slice(1).every((r) => r[rows[0].indexOf('WhatsApp')].startsWith("'+91")));
    report.push(`CSV export of 5,000 bookings: ${fmt(ms)} ms, ${(d.content.length / 1024).toFixed(0)} KB, ${env._meta.calls.sheet} Sheet calls`);
  });

  test('2,000 enquiries: search, status filter, pagination', () => {
    const t0 = performance.now();
    const d = ok(h.api('GET', '/enquiries', { token, query: { q: 'needle', limit: 200 } }));
    const ms = performance.now() - t0;
    assert.equal(d.total, 20);
    assert.equal(ok(h.api('GET', '/enquiries', { token, query: { status: 'replied' } })).total, 500);
    const last = ok(h.api('GET', '/enquiries', { token, query: { page: 40, limit: 50 } }));
    assert.equal(last.items.length, 50);
    assert.equal(last.items[49].name, 'Person 1999');
    report.push(`2,000 enquiries: search in ${fmt(ms)} ms (harness)`);
  });

  test('a new booking on top of 5,000 rows stays cheap (column lookups, no full scans)', () => {
    const o = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    const env = h.api('POST', '/bookings', { body: { ...intake(), plan: '1-month', razorpay_order_id: o.id, razorpay_payment_id: o.mockPaymentId, razorpay_signature: o.mockSignature } });
    ok(env, 201);
    const ops = env._meta.calls.ops;
    report.push(`booking with 5,000 existing rows: ${env._meta.calls.sheet} Sheet calls, ${fmt(env._meta.ms)} ms (getDataRange: ${ops['sh.getDataRange'] || 0})`);
    assert.equal(ops['sh.getDataRange'] || 0, 0, 'no full-table read in the booking path');
  });
});

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\r' && text[i + 1] === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}

describe('fuzz: every endpoint × malformed / oversized / wrong-type input', { timeout: 300000 }, () => {
  test('never throws, never 500, always a valid envelope', () => {
    const h = createHarness({ mock: true, allowEscape: true });
    h.setup();
    const token = h.login();
    const routes = [
      ['GET', '/health'], ['GET', '/site-content'], ['GET', '/site-content/heroes'], ['PUT', '/site-content/heroes'], ['GET', '/pricing'], ['PUT', '/pricing'],
      ['GET', '/pricing/config'], ['GET', '/pricing-offers'], ['PUT', '/pricing-offers'], ['GET', '/class-schedule/group'], ['PUT', '/class-schedule/group'],
      ['GET', '/popup-banner'], ['PUT', '/popup-banner'], ['GET', '/testimonials'], ['POST', '/testimonials'], ['PUT', '/testimonials/reorder'],
      ['PUT', '/testimonials/ID'], ['DELETE', '/testimonials/ID'], ['POST', '/testimonials/ID/restore'], ['GET', '/faqs'], ['POST', '/faqs'],
      ['PUT', '/faqs/reorder'], ['PUT', '/faqs/ID'], ['DELETE', '/faqs/ID'], ['GET', '/blog'], ['POST', '/blog'], ['GET', '/blog/ID'], ['PUT', '/blog/ID'],
      ['DELETE', '/blog/ID'], ['GET', '/instagram/feed'], ['GET', '/instagram'], ['POST', '/instagram'], ['PUT', '/instagram/reorder'], ['PUT', '/instagram/ID'],
      ['DELETE', '/instagram/ID'], ['GET', '/payment/config'], ['POST', '/payment/check-coupon'], ['POST', '/payment/create-order'],
      ['POST', '/payment/create-agreed-order'], ['POST', '/bookings'], ['POST', '/bookings/agreed'], ['GET', '/bookings'], ['GET', '/bookings/export.csv'],
      ['POST', '/bookings/export.csv'], ['GET', '/bookings/ID'], ['POST', '/enquiries'], ['GET', '/enquiries'], ['PATCH', '/enquiries/ID'],
      ['DELETE', '/enquiries/ID'], ['GET', '/coupons'], ['POST', '/coupons'], ['PUT', '/coupons/ID'], ['DELETE', '/coupons/ID'], ['GET', '/page-content/home'],
      ['PUT', '/page-content/home'], ['PUT', '/page-content/site'], ['GET', '/content-history'], ['GET', '/content-history/ID'], ['POST', '/content-history/ID/restore'],
      ['POST', '/auth/login'], ['POST', '/auth/portal'], ['POST', '/auth/logout'], ['GET', '/auth/me'], ['GET', '/admin/summary'], ['POST', '/admin/refresh-cache'], ['POST', '/uploads'],
      ['POST', '/uploads/image'], ['DELETE', '/uploads/image'],
    ];
    const big = 'x'.repeat(200000);
    const nested = JSON.parse('['.repeat(500) + ']'.repeat(500));
    const proto = JSON.parse('{"__proto__":{"admin":true},"constructor":{"prototype":{"x":1}},"name":"p"}');
    const keys = ['name', 'email', 'message', 'phone', 'plan', 'code', 'expectedAmountPaise', 'amountPaise', 'question', 'answer', 'author', 'text', 'title', 'excerpt', 'content', 'url', 'image', 'ids', 'days', 'batches', 'plans', 'bonuses', 'active', 'type', 'value', 'status', 'password', 'images', 'galleries', 'offerText', 'contact', 'homeHero', 'classesSlides', 'enabled', 'filename', 'mimeType', 'dataBase64', 'publicId', 'razorpay_order_id', 'razorpay_payment_id', 'razorpay_signature', 'agreeTerms', 'joiningDate', 'metabolic', 'website'];
    const weird = [null, true, false, 0, -1, 1e308, 3.14, '', ' ', big, '=cmd|calc', '<script>', [], [null], {}, { a: { b: { c: [] } } }, '0x10', 'NaN', '\u0000\u0001', '💥'.repeat(1000)];
    const bodies = [undefined, null, [], 'str', 42, true, {}, nested, proto];
    for (const w of weird) bodies.push(Object.fromEntries(keys.map((k) => [k, w])));
    for (let i = 0; i < 25; i++) bodies.push(Object.fromEntries(keys.filter(() => Math.random() < 0.4).map((k) => [k, weird[Math.floor(Math.random() * weird.length)]])));
    let n = 0;
    const statuses = {};
    const t0 = performance.now();
    for (const [method, rawPath] of routes) {
      const path = rawPath.replace('ID', ['nope', '..%2F..', 'a'.repeat(300), '%E0%A4%A'][n % 4]);
      for (const body of bodies) {
        for (const tok of [undefined, token]) {
          const payload = { method, path };
          if (body !== undefined) payload.body = body;
          if (tok) payload.token = tok;
          const env = h.post(payload);
          n++;
          statuses[env.status] = (statuses[env.status] || 0) + 1;
          assert.notEqual(env.status, 500, `${method} ${path} → 500 for body ${JSON.stringify(body)?.slice(0, 120)}: ${env.error}`);
          if (!env.ok) assert.ok(env.status >= 400 && env.status < 600 && typeof env.code === 'string');
        }
      }
      // query fuzz
      for (const query of [{ page: 'x' }, { page: -5, limit: 1e9 }, { from: 'yesterday' }, { a: { b: 1 } }, { includeRemoved: 'true' }, { q: big }]) {
        const env = h.post({ method, path, query, token });
        n++;
        assert.notEqual(env.status, 500, `${method} ${path} query ${JSON.stringify(query).slice(0, 80)} → 500: ${env.error}`);
      }
      // GET transport with junk
      const g = h.get(path + '?x=%ZZ&y=' + 'q'.repeat(2000));
      n++;
      assert.notEqual(g.status, 500);
    }
    for (const p of ['', 'faqs', '//', '/' + 'a/'.repeat(400), '/../../etc/passwd', '/blog/%', '\u0000']) {
      const env = h.post({ method: 'GET', path: p });
      n++;
      assert.ok(!env.ok && env.status < 500, p);
    }
    for (const raw of ['', 'null', '"str"', '{"method":1,"path":2}', '{"method":"GET","path":"/faqs","query":[1]}', '{"method":"GET","path":"/faqs","query":"x"}', '{'.repeat(10000)]) {
      const env = h.post(raw);
      n++;
      assert.ok(env.status < 500, raw.slice(0, 40));
    }
    const ms = performance.now() - t0;
    assert.equal(h.escapedErrors.length, 0, String(h.escapedErrors[0]));
    report.push(`fuzz: ${n} requests over ${routes.length} routes in ${fmt(ms)} ms: 0 exceptions, 0 × 500; statuses ${JSON.stringify(statuses)}`);
    void ADMIN;
  });
});
