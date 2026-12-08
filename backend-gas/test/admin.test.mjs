/**
 * Admin CRUD (testimonials, FAQs, blog, Instagram, schedule, pricing, offers,
 * heroes, popup, uploads), bookings list / filters / stats / CSV, summary.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { createCoupon, fail, intake, istDay, mockBook, ok, ready, rzpBook } from './helpers.mjs';

const seed = JSON.parse(readFileSync(new URL('../../research/seed-data.json', import.meta.url), 'utf8'));

describe('testimonials', () => {
  const h = ready({ mock: true });
  const t = h.login();

  test('create (201, newest first), partial update, validation', () => {
    const c = ok(h.api('POST', '/testimonials', { token: t, body: { author: 'Meera', city: 'Chennai', text: 'Lovely classes.\nThank you!' } }), 201);
    assert.equal(c.removedAt, null);
    assert.equal(c.text, 'Lovely classes.\nThank you!');
    assert.equal(ok(h.get('/testimonials'))[0]._id, c._id);
    const u = ok(h.api('PUT', '/testimonials/' + c._id, { token: t, body: { city: 'Madurai' } }));
    assert.equal(u.city, 'Madurai');
    assert.equal(u.author, 'Meera');
    fail(h.api('POST', '/testimonials', { token: t, body: { author: 'X' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/testimonials', { token: t, body: { author: 'X', text: 'y'.repeat(2001) } }), 400, 'VALIDATION');
    fail(h.api('POST', '/testimonials', { token: t, body: { author: 'X', text: 'ok', image: 'javascript:1' } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/testimonials/' + c._id, { token: t, body: { text: '' } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/testimonials/nope', { token: t, body: { city: 'x' } }), 404, 'NOT_FOUND');
  });

  test('soft delete hides publicly, includeRemoved shows it (admin only), restore brings it back', () => {
    const id = seed.testimonials[0]._id;
    ok(h.api('DELETE', '/testimonials/' + id, { token: t }));
    assert.ok(!ok(h.get('/testimonials')).some((x) => x._id === id));
    fail(h.get('/testimonials', { includeRemoved: 'true' }), 401, 'UNAUTHORIZED');
    const all = ok(h.api('GET', '/testimonials', { token: t, query: { includeRemoved: 'true' } }));
    assert.ok(all.find((x) => x._id === id).removedAt);
    const r = ok(h.api('POST', '/testimonials/' + id + '/restore', { token: t }));
    assert.equal(r.removedAt, null);
    assert.ok(ok(h.get('/testimonials')).some((x) => x._id === id));
    fail(h.api('POST', '/testimonials/nope/restore', { token: t }), 404, 'NOT_FOUND');
  });

  test('reorder sets order = index; unknown or duplicate ids → 400', () => {
    const ids = ok(h.get('/testimonials')).map((x) => x._id);
    const wanted = [ids[5], ids[2], ids[0]];
    ok(h.api('PUT', '/testimonials/reorder', { token: t, body: { ids: ids.slice().reverse() } }));
    assert.deepEqual(ok(h.get('/testimonials')).map((x) => x._id), ids.slice().reverse());
    fail(h.api('PUT', '/testimonials/reorder', { token: t, body: { ids: [...wanted, 'nope'] } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/testimonials/reorder', { token: t, body: { ids: [ids[0], ids[0]] } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/testimonials/reorder', { token: t, body: { ids: [] } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/testimonials/reorder', { token: t, body: { ids: 'abc' } }), 400, 'VALIDATION');
  });
});

describe('FAQs, blog, Instagram', () => {
  const h = ready({ mock: true });
  const t = h.login();

  test('FAQ CRUD + reorder', () => {
    const f = ok(h.api('POST', '/faqs', { token: t, body: { question: 'Is it online?', answer: 'Yes, on Zoom.' } }), 201);
    assert.equal(ok(h.get('/faqs')).at(-1)._id, f._id);
    ok(h.api('PUT', '/faqs/' + f._id, { token: t, body: { order: 0 } }));
    assert.equal(ok(h.get('/faqs'))[0]._id, f._id);
    ok(h.api('DELETE', '/faqs/' + f._id, { token: t }));
    assert.equal(ok(h.get('/faqs')).length, 13);
    fail(h.api('POST', '/faqs', { token: t, body: { question: '', answer: 'x' } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/faqs/reorder', { token: t, body: { ids: ['x'] } }), 400, 'VALIDATION');
  });

  test('blog: defaults, createdAt settable, update, delete trashes its Drive image', () => {
    const up = ok(h.api('POST', '/uploads', { token: t, body: { filename: 'cover.png', mimeType: 'image/png', dataBase64: PNG_B64, folder: 'blog' } }), 201);
    const b = ok(h.api('POST', '/blog', { token: t, body: { title: 'Breath', excerpt: 'Short', content: 'Para 1\n\nPara 2', image: up.url, imagePublicId: up.publicId, createdAt: '2026-11-01T10:00:00.000Z' } }), 201);
    assert.equal(b.author, 'Sakshi Dubey');
    assert.equal(b.category, 'Meditation');
    assert.equal(b.createdAt, '2026-11-01T10:00:00.000Z');
    assert.deepEqual(ok(h.get('/blog')).map((x) => x._id), [b._id, seed.blog[0]._id], 'createdAt desc');
    ok(h.api('PUT', '/blog/' + b._id, { token: t, body: { category: 'Breathwork' } }));
    assert.equal(ok(h.get('/blog/' + b._id)).category, 'Breathwork');
    ok(h.api('DELETE', '/blog/' + b._id, { token: t }));
    assert.equal(h.backend.drive.files.get(up.fileId).trashed, true);
    fail(h.get('/blog/' + b._id), 404);
    fail(h.api('POST', '/blog', { token: t, body: { title: 'x', excerpt: 'x', content: 'x'.repeat(40001) } }), 400, 'VALIDATION');
    fail(h.api('POST', '/blog', { token: t, body: { title: 'x', excerpt: 'x', content: 'x', createdAt: 'yesterday' } }), 400, 'VALIDATION');
  });

  test('Instagram: url must be instagram.com, admin list unlimited, public feed max 6', () => {
    fail(h.api('POST', '/instagram', { token: t, body: { url: 'https://evil.com/p/1', image: 'https://x.y/a.jpg' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/instagram', { token: t, body: { url: 'https://www.instagram.com/p/1/' } }), 400, 'VALIDATION');
    const p = ok(h.api('POST', '/instagram', { token: t, body: { url: 'https://www.instagram.com/p/NEW/', image: 'https://behold.pictures/x.jpg', alt: 'New' } }), 201);
    assert.equal(p.order, 6);
    assert.equal(ok(h.api('GET', '/instagram', { token: t })).length, 7);
    assert.equal(ok(h.get('/instagram/feed')).length, 6);
    const igIds = ok(h.api('GET', '/instagram', { token: t })).map((x) => x._id);
    ok(h.api('PUT', '/instagram/reorder', { token: t, body: { ids: [p._id, ...igIds.filter((x) => x !== p._id)] } }));
    assert.equal(ok(h.get('/instagram/feed'))[0]._id, p._id);
    ok(h.api('DELETE', '/instagram/' + p._id, { token: t }));
    assert.equal(ok(h.api('GET', '/instagram', { token: t })).length, 6);
  });
});

describe('schedule, pricing, offers, heroes, popup', () => {
  test('schedule PUT: replace, validation (1–8 batches, unique times, weekdays)', () => {
    const h = ready({ mock: true });
    const t = h.login();
    const body = { days: ['Friday', 'Monday'], batches: [{ time: '5:30 AM', info: 'Certified Yoga Instructor', slot: '5:30 - 6:30 AM' }, { time: '6:30 PM', info: 'Sakshi', slot: '6:30 - 7:30 PM' }] };
    const d = ok(h.api('PUT', '/class-schedule/group', { token: t, body }));
    assert.deepEqual(d.days, ['Monday', 'Friday']);
    assert.deepEqual(d.batches, body.batches);
    assert.deepEqual(ok(h.get('/class-schedule/group')).batches, body.batches);
    assert.equal(h.backend.records('Schedule').length, 2);
    assert.equal(h.backend.records('Schedule')[0].time !== undefined, true);
    for (const bad of [
      { days: [], batches: body.batches }, { days: ['Funday'], batches: body.batches }, { days: ['Monday'], batches: [] },
      { days: ['Monday'], batches: Array.from({ length: 9 }, (_, i) => ({ time: i + ':00 AM', info: '', slot: 'x' })) },
      { days: ['Monday'], batches: [body.batches[0], body.batches[0]] }, { days: ['Monday'], batches: [{ time: '', slot: 'x' }] },
    ]) fail(h.api('PUT', '/class-schedule/group', { token: t, body: bad }), 400, 'VALIDATION');
  });

  test('pricing PUT: exactly 3 plans, ≥ ₹1, now derived, bonuses', () => {
    const h = ready({ mock: true });
    const t = h.login();
    const cfg = ok(h.api('GET', '/pricing/config', { token: t }));
    assert.deepEqual(cfg, seed.siteContent.pricing);
    const input = { bestValueLabel: 'Most loved', plans: cfg.plans.map(({ now, ...p }) => ({ ...p, amountPaise: p.amountPaise + 100050 })), bonuses: { ...cfg.bonuses, planIds: ['6-month'] } };
    const d = ok(h.api('PUT', '/pricing', { token: t, body: input }));
    assert.equal(d.plans[0].now, '₹4,999.50');
    assert.equal(d.plans[2].now, '₹18,999.50');
    assert.equal(ok(h.get('/site-content')).pricing.bestValueLabel, 'Most loved');
    assert.equal(ok(h.get('/pricing'))[1].now, '₹10,999.50');
    for (const bad of [
      { ...input, plans: input.plans.slice(0, 2) }, { ...input, plans: [input.plans[0], input.plans[0], input.plans[1]] },
      { ...input, plans: input.plans.map((p) => ({ ...p, amountPaise: 99 })) }, { ...input, plans: input.plans.map((p) => ({ ...p, amountPaise: 1000.5 })) },
      { ...input, bonuses: { ...input.bonuses, planIds: ['9-month'] } }, { ...input, bestValueLabel: '' },
    ]) fail(h.api('PUT', '/pricing', { token: t, body: bad }), 400, 'VALIDATION');
  });

  test('offer PUT: 3 plans in 1/3/6 order, extraMonths 0–12, endsAt > startsAt, strip link', () => {
    const h = ready({ mock: true });
    const t = h.login();
    const off = ok(h.api('GET', '/pricing-offers', { token: t }));
    assert.equal(off.active, false);
    const body = { ...off, active: true, name: 'Diwali', plans: [off.plans[2], off.plans[0], { ...off.plans[1], extraMonths: 2 }], strip: { ...off.strip, desktopImage: '/images/strip.webp', linkUrl: '/checkout#your-details' } };
    const d = ok(h.api('PUT', '/pricing-offers', { token: t, body }));
    assert.deepEqual(d.plans.map((p) => p.planId), ['1-month', '3-month', '6-month']);
    assert.equal(d.plans[1].extraMonths, 2);
    assert.equal(ok(h.get('/site-content')).offers.strip.desktopImage, '/images/strip.webp');
    for (const bad of [
      { ...body, plans: body.plans.slice(0, 2) }, { ...body, plans: body.plans.map((p) => ({ ...p, extraMonths: 13 })) },
      { ...body, startsAt: '2027-01-02T00:00:00Z', endsAt: '2027-01-01T00:00:00Z' }, { ...body, strip: { ...body.strip, linkUrl: 'javascript:alert(1)' } },
      { ...body, active: 'yes' }, { ...body, agreedExtraMonths: -1 },
    ]) fail(h.api('PUT', '/pricing-offers', { token: t, body: bad }), 400, 'VALIDATION');
  });

  test('heroes: custom recomputed, 1–8 slides; popup: enabled needs a desktop image', () => {
    const h = ready({ mock: true });
    const t = h.login();
    const cur = ok(h.api('GET', '/site-content/heroes', { token: t }));
    assert.deepEqual(cur, seed.siteContent.heroes);
    const body = { ...cur, homeHero: { image: '/uploads/new.webp', alt: 'New', custom: false }, classesSlides: cur.classesSlides.slice(0, 2) };
    const d = ok(h.api('PUT', '/site-content/heroes', { token: t, body }));
    assert.equal(d.homeHero.custom, true);
    assert.equal(d.checkoutHero.custom, false);
    assert.equal(d.classesSlides.length, 2);
    fail(h.api('PUT', '/site-content/heroes', { token: t, body: { ...body, classesSlides: [] } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/site-content/heroes', { token: t, body: { ...body, homeHero: { image: '' } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/popup-banner', { token: t, body: { ...seed.popupBanner, enabled: true, desktopImage: '' } }), 400, 'VALIDATION');
    const p = ok(h.api('PUT', '/popup-banner', { token: t, body: { ...seed.popupBanner, enabled: true, showWith: 'offer', desktopImage: '/images/p.webp', mobileImage: '/images/pm.webp' } }));
    assert.equal(p.enabled, true);
    assert.deepEqual(ok(h.get('/popup-banner')), p);
    fail(h.api('PUT', '/popup-banner', { token: t, body: { ...p, showWith: 'never' } }), 400, 'VALIDATION');
  });
});

const PNG_B64 = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 7)]).toString('base64');

describe('uploads (Drive)', () => {
  test('stores in the uploads folder, shared by link, returns lh3 url + fileId', () => {
    const h = ready({ mock: true });
    const t = h.login();
    for (const path of ['/uploads', '/uploads/image']) {
      const d = ok(h.api('POST', path, { token: t, body: { filename: 'My Photo (1).PNG', mimeType: 'image/png', dataBase64: PNG_B64, folder: 'testimonials' } }), 201);
      assert.match(d.url, /^https:\/\/lh3\.googleusercontent\.com\/d\/[A-Za-z0-9_-]+$/);
      assert.equal(d.publicId, 'drive:' + d.fileId);
      assert.equal(d.bytes, 48);
      const f = h.backend.drive.files.get(d.fileId);
      assert.deepEqual(f.sharing, { access: 'ANYONE_WITH_LINK', permission: 'VIEW' });
      assert.equal(f.folderId, h.backend.props.get('UPLOADS_FOLDER_ID'));
      assert.match(f.name, /^testimonials-\d{8}-[0-9a-f]{6}-My-Photo-1-\.png$/);
      ok(h.api('DELETE', '/uploads/image', { token: t, body: { publicId: d.publicId } }));
      assert.equal(f.trashed, true);
    }
  });

  test('rejects wrong types, bad base64, mismatched content and big files', () => {
    const h = ready({ mock: true });
    const t = h.login();
    fail(h.api('POST', '/uploads', { token: t, body: { filename: 'x.svg', mimeType: 'image/svg+xml', dataBase64: PNG_B64 } }), 400, 'VALIDATION');
    fail(h.api('POST', '/uploads', { token: t, body: { filename: 'x.png', mimeType: 'image/png', dataBase64: '@@@' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/uploads', { token: t, body: { filename: 'x.jpg', mimeType: 'image/jpeg', dataBase64: PNG_B64 } }), 400, 'VALIDATION');
    fail(h.api('POST', '/uploads', { token: t, body: { filename: 'x.png', mimeType: 'image/png' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/uploads', { token: t, body: { filename: 'x.png', mimeType: 'image/png', dataBase64: PNG_B64, folder: '../etc' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/uploads', { token: t, body: { filename: 'x.png', mimeType: 'image/png', dataBase64: 'A'.repeat(9.6 * 1024 * 1024) } }), 413, 'PAYLOAD_TOO_LARGE');
    assert.equal(h.backend.drive.files.size, 0);
  });

  test('http://localhost image refs only with DEV_ALLOW_HTTP_LOCALHOST (dev server); production is https-only', () => {
    const h = ready({ mock: true, props: { UPLOADS_URL_BASE: 'http://localhost:5000/__drive/' } });
    const t = h.login();
    const up = ok(h.api('POST', '/uploads', { token: t, body: { filename: 'a.png', mimeType: 'image/png', dataBase64: PNG_B64, folder: 'testimonials' } }), 201);
    assert.match(up.url, /^http:\/\/localhost:5000\/__drive\//);
    const body = { author: 'Dev', text: 'Uploaded photo', image: up.url };
    fail(h.api('POST', '/testimonials', { token: t, body }), 400, 'VALIDATION');
    h.backend.props.set('DEV_ALLOW_HTTP_LOCALHOST', 'true');
    assert.equal(ok(h.api('POST', '/testimonials', { token: t, body }), 201).image, up.url);
    ok(h.api('PUT', '/page-content/home', { token: t, body: { images: { founder: up.url, b: 'http://127.0.0.1:5000/__drive/x' } } }));
    for (const bad of ['http://evil.com/x.png', 'http://localhost.evil.com/x.png', 'http://localhost']) {
      fail(h.api('PUT', '/page-content/home', { token: t, body: { images: { a: bad } } }), 400, 'VALIDATION');
    }
  });

  test('uploads folder recreated if deleted', () => {
    const h = ready({ mock: true });
    const t = h.login();
    h.backend.drive.folders.get(h.backend.props.get('UPLOADS_FOLDER_ID')).trashed = true;
    ok(h.api('POST', '/uploads', { token: t, body: { filename: 'a.png', mimeType: 'image/png', dataBase64: PNG_B64 } }), 201);
  });
});

describe('admin bookings: list, filters, stats, CSV, summary', () => {
  function withBookings() {
    const h = ready({ mock: true });
    const t = h.login();
    mockBook(h, { plan: '1-month', over: { name: 'Anil Kumar', email: 'anil@x.io', batch: '7:00 AM' } });
    h.advance(1000);
    mockBook(h, { plan: '3-month', over: { name: 'Bina "B" Shah', email: 'bina@x.io', message: 'Line 1\nLine, 2', cityState: '=cmd|calc' } });
    h.advance(1000);
    const o = ok(h.api('POST', '/payment/create-agreed-order', { body: { amountPaise: 250050 } }), 201);
    ok(h.api('POST', '/bookings/agreed', { body: { ...intake({ name: 'Chitra', email: 'chitra@x.io', batch: '6:30 PM' }), razorpay_order_id: o.id, razorpay_payment_id: o.mockPaymentId, razorpay_signature: o.mockSignature } }), 201);
    return { h, t };
  }

  test('mock bookings hidden unless includeMock=true; stats over the whole filter', () => {
    const { h, t } = withBookings();
    assert.equal(ok(h.api('GET', '/bookings', { token: t })).total, 0);
    const all = ok(h.api('GET', '/bookings', { token: t, query: { includeMock: 'true', limit: 2 } }));
    assert.equal(all.total, 3);
    assert.equal(all.items.length, 2);
    assert.deepEqual(all.stats, { count: 3, totalPaise: 399900 + 999900 + 250050 });
    assert.equal(all.items[0].name, 'Chitra', 'newest first');
    assert.equal(all.items[0].mock, true);
    const page2 = ok(h.api('GET', '/bookings', { token: t, query: { includeMock: true, limit: 2, page: 2 } }));
    assert.equal(page2.items.length, 1);
    assert.equal(page2.stats.count, 3);
  });

  test('filters: plan, agreed, batch, q (name/email/receipt/payment id), from/to (IST days)', () => {
    const { h, t } = withBookings();
    const q = (query) => ok(h.api('GET', '/bookings', { token: t, query: { includeMock: 'true', ...query } }));
    assert.equal(q({ plan: '3-month' }).total, 1);
    assert.equal(q({ plan: 'agreed' }).items[0].name, 'Chitra');
    assert.equal(q({ batch: '7:00 am' }).items[0].name, 'Anil Kumar');
    assert.equal(q({ q: 'BINA@X' }).total, 1);
    const receipt = q({ q: 'anil' }).items[0].receipt;
    assert.equal(q({ q: receipt.toLowerCase() }).total, 1);
    const pay = q({ q: 'chitra' }).items[0].razorpayPaymentId;
    assert.equal(q({ q: pay }).total, 1);
    assert.equal(q({ from: istDay(0), to: istDay(0) }).total, 3);
    assert.equal(q({ from: istDay(1) }).total, 0);
    assert.equal(q({ to: istDay(-1) }).total, 0);
    fail(h.api('GET', '/bookings', { token: t, query: { from: '07/12/2026' } }), 400, 'VALIDATION');
    fail(h.api('GET', '/bookings', { token: t, query: { plan: 'gold' } }), 400, 'VALIDATION');
    fail(h.api('GET', '/bookings', { token: t, query: { page: 'x' } }), 400, 'VALIDATION');
    const id = q({}).items[0]._id;
    assert.equal(ok(h.api('GET', '/bookings/' + id, { token: t }))._id, id);
    fail(h.api('GET', '/bookings/nope', { token: t }), 404, 'NOT_FOUND');
  });

  test('CSV: BOM, CRLF, IST time, rupees, quoting, formula guard, same filters', () => {
    const { h, t } = withBookings();
    // GET (apiDownload default) and POST both work
    const viaGet = ok(h.api('GET', '/bookings/export.csv', { token: t, query: { includeMock: 'true' } }));
    const d = ok(h.api('POST', '/bookings/export.csv', { token: t, query: { includeMock: 'true' } }));
    assert.equal(viaGet.content, d.content);
    assert.equal(d.mimeType, 'text/csv');
    assert.equal(d.filename, 'bookings-' + istDay(0) + '.csv');
    assert.equal(d.content.charCodeAt(0), 0xfeff);
    const body = d.content.slice(1);
    assert.ok(body.endsWith('\r\n'));
    const header = body.split('\r\n')[0].split(',');
    assert.equal(header[0], 'Receipt');
    assert.ok(header.includes('Paid (₹)'));
    assert.ok(body.includes('"Bina ""B"" Shah"'), 'quotes doubled');
    assert.ok(body.includes('"Line 1\nLine, 2"'), 'newline + comma quoted');
    assert.ok(body.includes(",'=cmd|calc,"), 'formula guard');
    assert.ok(body.includes(",'+91 98765 43210,"), '+ prefixed cell guarded');
    assert.ok(body.includes(',2500.50,'), 'rupees with paise');
    assert.ok(body.includes(',9999.00,'));
    assert.match(body, /,\d{4}-\d{2}-\d{2} \d{2}:\d{2},/);
    const istNow = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 13).replace('T', ' ');
    assert.ok(body.includes(istNow), 'timestamps are IST');
    const filtered = ok(h.api('POST', '/bookings/export.csv', { token: t, query: { includeMock: 'true', plan: 'agreed' } }));
    assert.equal(filtered.count, 1);
    assert.equal(filtered.content.slice(1).trim().split('\r\n').length, 2);
  });

  test('coupon filter: list, stats and CSV', () => {
    const h = ready({ mock: true });
    const t = h.login();
    createCoupon(h, t, { code: 'YOGA20', value: 20 });
    mockBook(h, { plan: '1-month', coupon: 'yoga20', over: { name: 'With Coupon' } });
    mockBook(h, { plan: '1-month', over: { name: 'No Coupon' } });
    const l = ok(h.api('GET', '/bookings', { token: t, query: { includeMock: 'true', coupon: 'yoga20' } }));
    assert.equal(l.total, 1);
    assert.equal(l.items[0].name, 'With Coupon');
    assert.deepEqual(l.stats, { count: 1, totalPaise: 399900 - 79980 });
    const csv = ok(h.api('POST', '/bookings/export.csv', { token: t, query: { includeMock: 'true', coupon: 'YOGA20' } }));
    assert.equal(csv.count, 1);
    assert.ok(csv.content.includes('With Coupon') && !csv.content.includes('No Coupon'));
    assert.equal(ok(h.api('GET', '/bookings', { token: t, query: { includeMock: 'true', coupon: 'NOPE' } })).total, 0);
  });

  test('summary: today / 7 / 30 days on IST day boundaries, offer, active coupons', () => {
    const h = ready({ razorpay: true });
    const DAY = 86400000;
    // bookings created 35, 10, 3 days ago and today (clock moves forward between them)
    const istMidnight = (ms) => Math.floor((ms + 330 * 60000) / DAY) * DAY - 330 * 60000;
    const start = Date.now();
    h.advance(istMidnight(start) + DAY + 60 * 60000 - start); // tomorrow 01:00 IST
    const plan = [[35, '1-month'], [10, '3-month'], [3, '6-month'], [0, '1-month']];
    h.advance(-35 * DAY);
    let prev = 35;
    for (const [daysAgo, p] of plan) {
      h.advance((prev - daysAgo) * DAY);
      prev = daysAgo;
      ok(rzpBook(h, { plan: p }).booking, 201);
    }
    const t = h.login();
    createCoupon(h, t, { code: 'LIVE1' });
    createCoupon(h, t, { code: 'OFF1', active: false });
    createCoupon(h, t, { code: 'FUTURE', startsAt: new Date(h.backend.now() + DAY).toISOString() }); // harness clock, not the real one
    createCoupon(h, t, { code: 'DONE', maxUses: 1 });
    ok(rzpBook(h, { plan: '1-month', coupon: 'DONE' }).booking, 201); // also a booking today
    const off = ok(h.api('GET', '/pricing-offers', { token: t }));
    ok(h.api('PUT', '/pricing-offers', { token: t, body: { ...off, active: true, name: 'Year-End Reset', label: 'Year-end offer' } }));
    ok(h.api('POST', '/enquiries', { body: { name: 'E', email: 'e@x.io', message: 'hello' } }), 201);
    const s = ok(h.api('GET', '/admin/summary', { token: t }));
    const dis = 399900 - 39990;
    assert.deepEqual(s.bookings, {
      total: 5, today: 2, revenuePaiseToday: 399900 + dis, last7Days: 3, revenuePaise7Days: 399900 + dis + 1799900,
      last30Days: 4, revenuePaise30Days: 399900 + dis + 1799900 + 999900,
    });
    assert.deepEqual(s.offer, { active: true, name: 'Year-End Reset', label: 'Year-end offer' });
    assert.equal(s.offerActive, true);
    assert.equal(s.activeCoupons, 1);
    assert.equal(s.enquiries.new, 1);
    // 23 hours later it is the next IST day: "today" resets
    h.advance(23 * 3600000);
    const s2 = ok(h.api('GET', '/admin/summary', { token: h.login() })); // tokens last 6 h
    assert.equal(s2.bookings.today, 0);
    assert.equal(s2.bookings.last7Days, 3);
  });

  test('summary', () => {
    const { h, t } = withBookings();
    ok(h.api('POST', '/enquiries', { body: { name: 'E', email: 'e@x.io', message: 'hi there' } }), 201);
    const s = ok(h.api('GET', '/admin/summary', { token: t }));
    assert.deepEqual(s.bookings, { total: 0, today: 0, revenuePaiseToday: 0, last7Days: 0, revenuePaise7Days: 0, last30Days: 0, revenuePaise30Days: 0 }, 'mock bookings excluded');
    assert.deepEqual(s.enquiries, { new: 1, total: 1 });
    assert.equal(s.testimonials, 23);
    assert.equal(s.faqs, 13);
    assert.equal(s.blogPosts, 1);
    assert.equal(s.offerActive, false);
    assert.equal(s.paymentMode, 'mock');
    assert.equal(s.paidWithoutBooking, 0);
    assert.equal(typeof s.emailQuotaRemaining, 'number');
  });
});
