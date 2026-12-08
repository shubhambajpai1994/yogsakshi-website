/**
 * The Sheet as a database: owner hand edits, column order, extra columns,
 * formulas, blank / garbage rows, setup idempotency, caps, lock contention,
 * and sanity checks that the mocks enforce Apps Script limits.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { GoogleBackend } from './lib/backend.mjs';
import { createCoupon, createHarness, fail, mockBook, ok, ready } from './helpers.mjs';

describe('owner hand edits', () => {
  test('re-ordered columns and renamed header case still map correctly; writes land in the right columns', () => {
    const h = ready({ mock: true });
    const b = h.backend;
    b.ownerMoveColumn('Faqs', b.headerIndex('Faqs', 'question'), 6);
    b.ownerSet('Faqs', 1, b.headerIndex('Faqs', 'answer'), 'Answer'); // header renamed (case)
    h.run('refreshCache');
    const faqs = ok(h.get('/faqs'));
    assert.equal(faqs.length, 13);
    assert.equal(faqs[0].question, 'What is yoga, and why should I practice it?');
    const t = h.login();
    ok(h.api('PUT', '/faqs/' + faqs[0]._id, { token: t, body: { question: 'Moved column works?' } }));
    const row = b.records('Faqs').find((r) => r.id === faqs[0]._id);
    assert.equal(row.question, 'Moved column works?');
    assert.equal(row.Answer, faqs[0].answer);
  });

  test('extra owner columns and formulas are preserved on updates', () => {
    const h = ready({ mock: true });
    const b = h.backend;
    ok(h.api('POST', '/enquiries', { body: { name: 'Neha', email: 'neha@x.io', message: 'Batch timings?' } }), 201);
    b.ownerInsertColumnAt('Enquiries', 2, 'Owner notes');
    b.ownerSet('Enquiries', 2, 2, 'Called back on Monday');
    const last = b.sheet('Enquiries').lastCol() + 1;
    b.dispatch('sh.insertColumnsAfter', { name: 'Enquiries', after: b.sheet('Enquiries').maxCols, n: 1 });
    b.ownerSet('Enquiries', 1, last, 'Name length');
    b.ownerSet('Enquiries', 2, last, '=LEN(E2)');
    const t = h.login();
    const id = ok(h.api('GET', '/enquiries', { token: t })).items[0]._id;
    ok(h.api('PATCH', '/enquiries/' + id, { token: t, body: { status: 'replied' } }));
    const rec = b.records('Enquiries')[0];
    assert.equal(rec['Owner notes'], 'Called back on Monday');
    assert.equal(rec.status, 'replied');
    assert.equal(b.sheet('Enquiries').formulas[1][last - 1], '=LEN(E2)', 'formula kept');
    // a new record leaves owner columns empty
    ok(h.api('POST', '/enquiries', { body: { name: 'Ravi', email: 'ravi@x.io', message: 'Price?' } }), 201);
    assert.equal(b.records('Enquiries')[1]['Owner notes'], '');
  });

  test('blank rows, garbage rows and half-filled rows are skipped; hand-added rows get ids', () => {
    const h = ready({ mock: true });
    const b = h.backend;
    const last = b.sheet('Testimonials').lastRow();
    b.ownerSet('Testimonials', last + 2, b.headerIndex('Testimonials', 'author'), 'No text here'); // garbage (no text)
    b.ownerSet('Testimonials', last + 3, 1, '   '); // whitespace only
    b.ownerSet('Testimonials', last + 4, b.headerIndex('Testimonials', 'author'), 'Hand Added');
    b.ownerSet('Testimonials', last + 4, b.headerIndex('Testimonials', 'text'), 'Typed straight into the Sheet');
    b.ownerSet('Testimonials', last + 4, b.headerIndex('Testimonials', 'removedAt'), 'not a date');
    b.ownerSet('Testimonials', last + 5, b.headerIndex('Testimonials', 'order'), 'abc');
    h.run('refreshCache');
    const list = ok(h.get('/testimonials'));
    assert.equal(list.length, 24);
    const added = list.find((x) => x.author === 'Hand Added');
    assert.match(added._id, /^[0-9a-f]{24}$/, 'id written back');
    assert.equal(added.removedAt, null);
    assert.equal(b.records('Testimonials').find((r) => r.author === 'Hand Added').id, added._id);
    const t = h.login();
    ok(h.api('PUT', '/testimonials/' + added._id, { token: t, body: { city: 'Agra' } }));
    // FAQ typed by hand with order as text and a date typed into createdAt
    const fl = b.sheet('Faqs').lastRow() + 1;
    b.ownerSet('Faqs', fl, b.headerIndex('Faqs', 'question'), 'Hand FAQ?');
    b.ownerSet('Faqs', fl, b.headerIndex('Faqs', 'answer'), 'Yes');
    b.ownerSet('Faqs', fl, b.headerIndex('Faqs', 'order'), '0');
    b.ownerSet('Faqs', fl, b.headerIndex('Faqs', 'createdAt'), '2026-12-01');
    h.run('refreshCache');
    const faqs = ok(h.get('/faqs'));
    assert.equal(faqs[0].question, 'Hand FAQ?');
    assert.equal(faqs[0].createdAt, '2026-11-30T18:30:00.000Z', 'Sheet date (IST midnight) read as ISO');
  });

  test('values the owner types are coerced: TRUE, numbers with commas, times, dates, day lists', () => {
    const h = ready({ mock: true });
    const b = h.backend;
    const t = h.login();
    // hand-made coupon row
    const r = b.sheet('Coupons').lastRow() + 1;
    const set = (col, v) => b.ownerSet('Coupons', r, b.headerIndex('Coupons', col), v);
    set('code', 'handmade'); set('type', 'flat'); set('value', '50,000'); set('active', 'TRUE'); set('appliesTo', '3-month, 6-month'); set('maxUses', '3');
    const c = ok(h.api('POST', '/payment/check-coupon', { body: { code: 'HANDMADE', plan: '3-month' } }));
    assert.equal(c.valid, true);
    assert.equal(c.discountPaise, 50000);
    assert.equal(ok(h.api('POST', '/payment/check-coupon', { body: { code: 'HANDMADE', plan: '1-month' } })).valid, false);
    // schedule time typed into a column whose text format was removed → Sheets turns it into a time value
    const sh = b.sheet('Schedule');
    const timeCol = b.headerIndex('Schedule', 'time') - 1;
    delete sh.colFormats[timeCol];
    b.ownerSet('Schedule', 2, timeCol + 1, '5:45 AM');
    assert.ok(sh.values[1][timeCol] instanceof Date, 'the mock really stored a time value');
    // days typed as plain text
    const srow = b.records('Settings').findIndex((x) => x.key === 'scheduleDays') + 2;
    b.ownerSet('Settings', srow, b.headerIndex('Settings', 'value'), 'monday, Wednesday , friday');
    h.run('refreshCache');
    const s = ok(h.get('/class-schedule/group'));
    assert.equal(s.batches[0].time, '5:45 AM');
    assert.deepEqual(s.days, ['Monday', 'Wednesday', 'Friday']);
    void t;
  });

  test('a deleted column is re-added on the next write; a deleted tab gives a clear 503 until setup()', () => {
    const h = ready({ mock: true });
    const b = h.backend;
    const s = b.sheet('Enquiries');
    const col = b.headerIndex('Enquiries', 'phone') - 1;
    for (const row of s.values) row.splice(col, 1), row.push('');
    ok(h.api('POST', '/enquiries', { body: { name: 'P', phone: '9876543210', message: 'hello' } }), 201);
    assert.equal(b.records('Enquiries')[0].phone, '9876543210');
    b.dispatch('ss.deleteSheet', { name: 'Coupons' });
    fail(h.api('POST', '/payment/check-coupon', { body: { code: 'ABC', plan: '1-month' } }), 503, 'SETUP_REQUIRED');
    h.setup();
    assert.equal(ok(h.api('POST', '/payment/check-coupon', { body: { code: 'ABC', plan: '1-month' } })).valid, false);
  });
});

describe('setup()', () => {
  test('idempotent: re-running never duplicates and never resurrects rows the owner deleted', () => {
    const h = ready({ mock: true });
    const b = h.backend;
    const counts = () => Object.fromEntries(b.sheets.map((s) => [s.name, b.records(s.name).length]));
    const before = counts();
    const report = h.setup();
    assert.match(report, /already seeded/);
    assert.deepEqual(counts(), before);
    b.dispatch('sh.deleteRow', { name: 'Testimonials', row: 2 });
    h.setup();
    assert.equal(b.records('Testimonials').length, 22);
    assert.equal(b.triggers.length, 1);
    assert.equal(b.drive.folders.size, 1);
    assert.equal(b.sheet('Sheet1'), null);
  });

  test('Bookings (38 columns) fits by inserting columns; headers frozen; text columns formatted', () => {
    const h = ready({ mock: true });
    const s = h.backend.sheet('Bookings');
    assert.ok(s.maxCols >= 38);
    assert.equal(s.frozen, 1);
    assert.equal(s.colFormats[h.backend.headerIndex('Bookings', 'whatsapp') - 1], '@');
    assert.equal(s.colFormats[h.backend.headerIndex('Bookings', 'amountPaise') - 1], undefined);
  });

  test('checkSetup reports problems in plain words', () => {
    const h = createHarness({ props: { ADMIN_PASSWORD: 'ChangeMe123!' } });
    const r1 = h.checkSetup();
    assert.match(r1, /PROBLEM .*Tab "Bookings" is missing/);
    h.setup();
    const r2 = h.checkSetup();
    assert.match(r2, /example password/);
    assert.match(r2, /Online payments are OFF/);
    assert.match(r2, /problem\(s\) to fix/);
  });
});

describe('caps, limits and contention', () => {
  test('Log tab is capped near 1,000 rows', () => {
    const h = ready({ mock: true });
    for (let i = 0; i < 1100; i++) h.get('/blog/missing-' + i); // 404s are not logged…
    for (let i = 0; i < 1100; i++) h.api('POST', '/auth/login', { body: { email: `x${i}@y.z`, password: 'nope' } }); // …failed logins are
    const n = h.backend.records('Log').length;
    assert.ok(n <= 1051 && n >= 1000, 'log rows: ' + n);
  });

  test('ContentHistory is capped near 2,000 rows', () => {
    const h = ready({ mock: true });
    const t = h.login();
    const id = ok(h.get('/faqs'))[0]._id;
    for (let i = 0; i < 2250; i++) h.api('PUT', '/faqs/' + id, { token: t, body: { answer: 'v' + i } });
    const n = h.backend.records('ContentHistory').length;
    assert.ok(n <= 2201 && n >= 2000, 'history rows: ' + n);
  });

  test('page content too big for one cell → 400, nothing written', () => {
    const h = ready({ mock: true });
    const t = h.login();
    const galleries = {};
    for (let g = 0; g < 20; g++) galleries['g' + g] = Array.from({ length: 60 }, (_, i) => ({ src: '/images/' + 'x'.repeat(40) + i + '.webp', alt: 'a'.repeat(100) }));
    fail(h.api('PUT', '/page-content/about', { token: t, body: { galleries } }), 400, 'VALIDATION');
    assert.deepEqual(ok(h.get('/site-content')).pages.about.galleries, {});
  });

  test('script lock busy → writes answer 503 BUSY; public reads keep working', () => {
    const h = ready({ mock: true });
    h.get('/faqs');
    h.backend.lock.holder = 'another-execution';
    fail(h.api('POST', '/enquiries', { body: { name: 'A', email: 'a@b.co', message: 'hello' } }), 503, 'BUSY');
    const t = h.login();
    fail(h.api('POST', '/faqs', { token: t, body: { question: 'q', answer: 'a' } }), 503, 'BUSY');
    assert.equal(ok(h.get('/faqs')).length, 13);
    h.backend.lock.holder = null;
    ok(h.api('POST', '/enquiries', { body: { name: 'A', email: 'a@b.co', message: 'hello' } }), 201);
  });

  test('locks are released when an execution ends', () => {
    const h = ready({ mock: true });
    mockBook(h);
    assert.equal(h.backend.lock.holder, null);
  });
});

describe('mock fidelity (Apps Script limits are enforced so bugs surface)', () => {
  const b = new GoogleBackend();
  test('Sheets: 50,000 chars per cell, range bounds, setValues shape, formulas, apostrophes, text format', () => {
    b.dispatch('ss.insertSheet', { name: 'T' });
    assert.throws(() => b.dispatch('rg.setValues', { name: 'T', r: 1, c: 1, nr: 1, nc: 1, values: [['x'.repeat(50001)]] }), /50000 characters/);
    assert.throws(() => b.dispatch('rg.getValues', { name: 'T', r: 1, c: 27, nr: 1, nc: 1 }), /outside the dimensions/);
    assert.throws(() => b.dispatch('rg.setValues', { name: 'T', r: 1, c: 1, nr: 2, nc: 1, values: [['a']] }), /number of rows in the data/);
    assert.throws(() => b.dispatch('sh.appendRow', { name: 'T', row: new Array(27).fill('x') }), /outside/);
    b.dispatch('rg.setValues', { name: 'T', r: 1, c: 1, nr: 1, nc: 6, values: [['=1+1', "'=1+1", '+91 98', '2026-12-01', '6:00 AM', '1,234']] });
    const v = b.dispatch('rg.getValues', { name: 'T', r: 1, c: 1, nr: 1, nc: 6 })[0];
    assert.equal(v[0], '#ERROR!');
    assert.equal(v[1], '=1+1');
    assert.equal(v[2], '#ERROR!');
    assert.ok(v[3] instanceof Date);
    assert.ok(v[4] instanceof Date);
    assert.equal(v[5], 1234);
    assert.equal(b.dispatch('rg.getFormulas', { name: 'T', r: 1, c: 1, nr: 1, nc: 1 })[0][0], '=1+1');
  });
  test('Cache 100 KB / key 250 / TTL 6 h; Properties 9 KB', () => {
    assert.throws(() => b.cachePut('k', 'x'.repeat(102401), 60), /too large/);
    assert.throws(() => b.cachePut('k', '₹'.repeat(40000), 60), /too large/, 'bytes, not chars');
    assert.throws(() => b.cachePut('k'.repeat(251), 'x', 60), /too large/);
    assert.throws(() => b.cachePut('k', 'x', 21601), /21600/);
    assert.throws(() => b.dispatch('props.set', { key: 'P', value: 'x'.repeat(9 * 1024 + 1) }), /too large/);
  });
  test('Lock: async waiters are FIFO and time out', async () => {
    const g = new GoogleBackend();
    assert.equal(await g.acquireAsync('a', 10), true);
    const pB = g.acquireAsync('b', 1000);
    const pC = g.acquireAsync('c', 20);
    assert.equal(await pC, false, 'c timed out');
    g.release('a');
    assert.equal(await pB, true);
    assert.equal(g.lock.holder, 'b');
  });
});
