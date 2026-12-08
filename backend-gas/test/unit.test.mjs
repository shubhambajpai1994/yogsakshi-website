/**
 * Public reads, transport/router, enquiries, admin auth, page content (CMS),
 * content history, cache invalidation.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { ADMIN, createHarness, fail, ok, ready } from './helpers.mjs';

const seed = JSON.parse(readFileSync(new URL('../../research/seed-data.json', import.meta.url), 'utf8'));

describe('public reads (seeded from the live site)', () => {
  const h = ready({ mock: true });

  test('GET /site-content matches the live seed exactly', () => {
    const d = ok(h.get('/site-content'), 200);
    assert.deepEqual(d.pricing, seed.siteContent.pricing);
    for (const k of ['home', 'about', 'classes', 'checkout', 'contact', 'faq', 'blog', 'terms']) assert.deepEqual(d.pages[k], { images: {}, galleries: {}, text: {} });
    assert.deepEqual(d.site, seed.siteContent.site);
    assert.deepEqual(d.heroes, seed.siteContent.heroes);
    assert.equal(d.offers, undefined, 'no live offer → no offers key');
  });

  test('testimonials: all 23, live ids, removedAt null, createdAt desc', () => {
    const d = ok(h.get('/testimonials'));
    assert.equal(d.length, 23);
    const ids = new Set(seed.testimonials.map((t) => t._id));
    for (const t of d) {
      assert.ok(ids.has(t._id));
      assert.equal(t.removedAt, null);
    }
    const times = d.map((t) => Date.parse(t.createdAt));
    assert.deepEqual(times, [...times].sort((a, b) => b - a));
    const janani = d.find((t) => t._id === '6acb54061b7eb4b8d1b4a43e');
    const src = seed.testimonials.find((t) => t._id === janani._id);
    assert.equal(janani.text, src.text);
    assert.equal(janani.author, 'Janani');
  });

  test('FAQs (13, order asc), blog (live id), /blog/:id, instagram feed (6, order asc)', () => {
    const faqs = ok(h.get('/faqs'));
    assert.equal(faqs.length, 13);
    assert.deepEqual(faqs.map((f) => f._id), seed.faqs.map((f) => f._id));
    assert.deepEqual(faqs.map((f) => f.answer), seed.faqs.map((f) => f.answer));
    const blog = ok(h.get('/blog'));
    assert.equal(blog[0]._id, '69fd923440bb39d9a0f22c38');
    assert.equal(blog[0].content, seed.blog[0].content);
    assert.equal(blog[0].createdAt, seed.blog[0].createdAt);
    assert.deepEqual(ok(h.get('/blog/69fd923440bb39d9a0f22c38')), blog[0]);
    assert.deepEqual(ok(h.get('/blog/' + encodeURIComponent('69fd923440bb39d9a0f22c38'))), blog[0]);
    fail(h.get('/blog/doesnotexist'), 404, 'NOT_FOUND');
    const ig = ok(h.get('/instagram/feed'));
    assert.deepEqual(ig.map((p) => p._id), seed.instagram.map((p) => p._id));
    assert.equal(ig[0].url, seed.instagram[0].url);
  });

  test('schedule, legacy pricing, popup banner, payment config, health', () => {
    const s = ok(h.get('/class-schedule/group'));
    assert.deepEqual({ days: s.days, batches: s.batches }, seed.schedule);
    assert.deepEqual(ok(h.get('/pricing')), seed.pricing);
    const p = ok(h.get('/popup-banner'));
    assert.deepEqual(p, seed.popupBanner);
    assert.deepEqual(ok(h.get('/payment/config')), { mode: 'mock', keyId: '', agreedMinPaise: 199900, enabled: true });
    const health = ok(h.get('/health'));
    assert.equal(health.ok, true);
    assert.equal(health.paymentMode, 'mock');
    assert.match(health.version, /^1\.0\.0\+[0-9a-f]{10}$/);
  });

  test('public GETs are served from cache with zero Sheet calls', () => {
    h.get('/site-content');
    for (const p of ['/site-content', '/testimonials', '/faqs', '/blog', '/instagram/feed', '/class-schedule/group', '/pricing', '/popup-banner']) {
      h.get(p);
      const again = h.get(p);
      assert.equal(again._meta.calls.sheet, 0, p + ' should be cached: ' + JSON.stringify(again._meta.calls.ops));
    }
  });

  test('cache values over 100 KB are chunked (big testimonial list)', () => {
    const h2 = ready({ mock: true });
    const t = h2.login();
    for (let i = 0; i < 70; i++) ok(h2.api('POST', '/testimonials', { token: t, body: { author: 'Client ' + i, city: 'Delhi', text: 'नमस्ते ✨ '.repeat(150) + i } }), 201);
    const first = ok(h2.get('/testimonials'));
    assert.equal(first.length, 93);
    assert.ok(JSON.stringify(first).length > 100000);
    const cached = h2.get('/testimonials');
    assert.equal(cached._meta.calls.sheet, 0);
    assert.deepEqual(cached.data, first);
  });
});

describe('transport and router', () => {
  const h = ready({ mock: true });

  test('unknown path → 404, wrong method → 405, envelope shape', () => {
    fail(h.get('/nope'), 404, 'NOT_FOUND');
    fail(h.api('DELETE', '/faqs'), 405, 'METHOD_NOT_ALLOWED');
    fail(h.api('FETCH', '/faqs'), 405, 'METHOD_NOT_ALLOWED');
    fail(h.get('/enquiries'), 401, 'UNAUTHORIZED'); // admin read via GET has no token
    fail(h.get('/payment/create-order'), 405, 'METHOD_NOT_ALLOWED');
  });

  test('POST transport: bad JSON, non-object, missing path, oversized body', () => {
    fail(h.post('{not json'), 400, 'VALIDATION');
    fail(h.post('[1,2]'), 400, 'VALIDATION');
    fail(h.post({ method: 'GET' }), 400, 'VALIDATION');
    fail(h.post({ method: 'GET', path: '/faqs', token: 42 }), 400, 'VALIDATION');
    const big = JSON.stringify({ method: 'POST', path: '/enquiries', body: { message: 'x'.repeat(10 * 1024 * 1024) } });
    fail(h.post(big), 413, 'PAYLOAD_TOO_LARGE');
    const empty = h.run('doPost', { parameter: {} });
    const env = JSON.parse(empty.result);
    assert.equal(env.status, 400);
  });

  test('path forms: /api prefix, trailing slash, query inside path, GET without path = health', () => {
    assert.equal(ok(h.get('/api/faqs')).length, 13);
    assert.equal(ok(h.get('/faqs/')).length, 13);
    const t = h.login();
    const r = ok(h.api('GET', '/testimonials?includeRemoved=true', { token: t }));
    assert.equal(r.length, 23);
    const raw = h.run('doGet', { parameter: {} });
    assert.equal(JSON.parse(raw.result).data.ok, true);
  });

  test('unexpected exceptions become a 500 envelope and a Log row', () => {
    const h2 = ready({ mock: true });
    h2.backend.dispatch('ss.deleteSheet', { name: 'Faqs' });
    h2.run('refreshCache');
    const env = h2.get('/faqs');
    fail(env, 503, 'SETUP_REQUIRED');
    // a genuine crash: make the Sheet API throw on reads of the Enquiries tab
    const orig = h2.backend.dispatch.bind(h2.backend);
    h2.backend.dispatch = (op, a, id) => {
      if (op === 'rg.getValues' && a.name === 'Enquiries') throw new Error('Service Spreadsheets failed while accessing document');
      return orig(op, a, id);
    };
    const t = h2.login();
    const crash = h2.api('GET', '/enquiries', { token: t });
    fail(crash, 500, 'INTERNAL');
    h2.backend.dispatch = orig;
    const logs = h2.backend.records('Log');
    assert.ok(logs.some((l) => l.level === 'error' && /Service Spreadsheets failed/.test(l.message)), JSON.stringify(logs.slice(-3)));
  });
});

describe('enquiries', () => {
  test('happy path: 201, stored, studio notified', () => {
    const h = ready({ mock: true, props: { STUDIO_NOTIFY_EMAIL: 'studio@example.com' } });
    const d = ok(h.api('POST', '/enquiries', { body: { name: '  Riya  ', phone: '+91 78937 51525', email: '', message: 'Which batch suits beginners?', website: '' } }), 201);
    assert.equal(d.success, true);
    const rows = h.backend.records('Enquiries');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].name, 'Riya');
    assert.equal(rows[0].phone, '+91 78937 51525', 'leading + must not turn into a formula');
    assert.equal(rows[0].status, 'new');
    const mail = h.backend.mail.find((m) => m.to === 'studio@example.com');
    assert.ok(mail && /New enquiry: Riya/.test(mail.subject));
  });

  test('validation errors carry field paths the form understands', () => {
    const h = ready({ mock: true });
    let e = fail(h.api('POST', '/enquiries', { body: { name: '', message: '' } }), 400, 'VALIDATION');
    const paths = e.details.map((i) => i.path);
    assert.deepEqual(paths.sort(), ['contact', 'message', 'name']);
    e = fail(h.api('POST', '/enquiries', { body: { name: 'A', email: 'not-an-email', message: 'hi' } }), 400, 'VALIDATION');
    assert.equal(e.details[0].path, 'email');
    e = fail(h.api('POST', '/enquiries', { body: { name: 'A', phone: '12', message: 'hi' } }), 400, 'VALIDATION');
    assert.equal(e.details[0].path, 'phone');
    fail(h.api('POST', '/enquiries', { body: { name: 'A', email: 'a@b.co', message: 'x'.repeat(1001) } }), 400, 'VALIDATION');
    fail(h.api('POST', '/enquiries', { body: { name: 'x'.repeat(101), email: 'a@b.co', message: 'hi' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/enquiries', { body: { name: ['A'], email: 'a@b.co', message: 'hi' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/enquiries', { body: 'hello' }), 400, 'VALIDATION');
    assert.equal(h.backend.records('Enquiries').length, 0);
  });

  test('honeypot: 200, same body, nothing stored, no email', () => {
    const h = ready({ mock: true });
    const d = ok(h.api('POST', '/enquiries', { body: { name: 'Bot', email: 'bot@spam.io', message: 'buy now', website: 'http://spam' } }), 200);
    assert.equal(d.success, true);
    assert.equal(h.backend.records('Enquiries').length, 0);
    assert.equal(h.backend.mail.length, 0);
  });

  test('formula injection is neutralised in the Sheet', () => {
    const h = ready({ mock: true });
    ok(h.api('POST', '/enquiries', { body: { name: '=HYPERLINK("http://evil","x")', email: 'a@b.co', message: '+cmd|calc!A1' } }), 201);
    const row = h.backend.records('Enquiries')[0];
    assert.equal(row.name, '=HYPERLINK("http://evil","x")');
    assert.equal(row.message, '+cmd|calc!A1');
    const s = h.backend.sheet('Enquiries');
    assert.ok(!(s.formulas[1] || []).some(Boolean), 'no formulas stored');
  });

  test('rate limit: 5 per contact per 10 min → 429, resets after the window', () => {
    const h = ready({ mock: true });
    for (let i = 0; i < 5; i++) ok(h.api('POST', '/enquiries', { body: { name: 'A', email: 'same@b.co', message: 'msg ' + i } }), 201);
    fail(h.api('POST', '/enquiries', { body: { name: 'A', email: 'SAME@b.co', message: 'again' } }), 429, 'RATE_LIMITED');
    ok(h.api('POST', '/enquiries', { body: { name: 'B', email: 'other@b.co', message: 'different person' } }), 201);
    h.advance(11 * 60 * 1000);
    ok(h.api('POST', '/enquiries', { body: { name: 'A', email: 'same@b.co', message: 'later' } }), 201);
  });

  test('admin list / filter / search / paginate / patch / delete', () => {
    const h = ready({ mock: true });
    for (let i = 0; i < 7; i++) {
      ok(h.api('POST', '/enquiries', { body: { name: 'Person ' + i, email: `p${i}@x.io`, message: i % 2 ? 'about pricing' : 'about batches' } }), 201);
      h.advance(1000);
    }
    const t = h.login();
    const all = ok(h.api('GET', '/enquiries', { token: t }));
    assert.equal(all.total, 7);
    assert.equal(all.items[0].name, 'Person 6', 'createdAt desc');
    const page = ok(h.api('GET', '/enquiries', { token: t, query: { page: 2, limit: 3 } }));
    assert.deepEqual([page.total, page.page, page.limit, page.items.length], [7, 2, 3, 3]);
    assert.equal(ok(h.api('GET', '/enquiries', { token: t, query: { q: 'PRICING' } })).total, 3);
    const id = all.items[0]._id;
    const upd = ok(h.api('PATCH', '/enquiries/' + id, { token: t, body: { status: 'replied' } }));
    assert.equal(upd.status, 'replied');
    assert.equal(ok(h.api('GET', '/enquiries', { token: t, query: { status: 'replied' } })).total, 1);
    fail(h.api('PATCH', '/enquiries/' + id, { token: t, body: { status: 'done' } }), 400, 'VALIDATION');
    fail(h.api('PATCH', '/enquiries/nope', { token: t, body: { status: 'read' } }), 404, 'NOT_FOUND');
    fail(h.api('GET', '/enquiries', { token: t, query: { status: 'weird' } }), 400, 'VALIDATION');
    ok(h.api('DELETE', '/enquiries/' + id, { token: t }));
    fail(h.api('DELETE', '/enquiries/' + id, { token: t }), 404, 'NOT_FOUND');
    assert.equal(ok(h.api('GET', '/enquiries', { token: t })).total, 6);
  });
});

describe('admin auth', () => {
  test('login → token, me, logout; 401 without/with bad token', () => {
    const h = ready({ mock: true });
    const d = ok(h.api('POST', '/auth/login', { body: { email: ' ADMIN@yogsakshi.local ', password: ADMIN.password } }));
    assert.match(d.token, /^[a-f0-9]{64}$/);
    assert.equal(d.admin.email, ADMIN.email);
    assert.ok(Date.parse(d.expiresAt) > Date.now() + 5.9 * 3600 * 1000);
    assert.equal(ok(h.api('GET', '/auth/me', { token: d.token })).admin.email, ADMIN.email);
    fail(h.api('GET', '/auth/me'), 401, 'UNAUTHORIZED');
    fail(h.api('GET', '/auth/me', { token: 'f'.repeat(64) }), 401, 'UNAUTHORIZED');
    fail(h.api('GET', '/auth/me', { token: '../../etc' }), 401, 'UNAUTHORIZED');
    ok(h.api('POST', '/auth/logout', { token: d.token }));
    fail(h.api('GET', '/auth/me', { token: d.token }), 401, 'UNAUTHORIZED');
  });

  test('wrong email and wrong password give the same 401 message', () => {
    const h = ready({ mock: true });
    const a = fail(h.api('POST', '/auth/login', { body: { email: ADMIN.email, password: 'nope-nope' } }), 401, 'UNAUTHORIZED');
    const b = fail(h.api('POST', '/auth/login', { body: { email: 'x@y.z', password: ADMIN.password } }), 401, 'UNAUTHORIZED');
    assert.equal(a.error, 'Invalid email or password');
    assert.equal(a.error, b.error);
    fail(h.api('POST', '/auth/login', { body: { email: ADMIN.email } }), 400, 'VALIDATION');
  });

  test('token expires after 6 h', () => {
    const h = ready({ mock: true });
    const t = h.login();
    h.advance(5.9 * 3600 * 1000);
    ok(h.api('GET', '/auth/me', { token: t }));
    h.advance(0.2 * 3600 * 1000);
    fail(h.api('GET', '/auth/me', { token: t }), 401, 'UNAUTHORIZED');
  });

  test('changing ADMIN_PASSWORD invalidates existing tokens', () => {
    const h = ready({ mock: true });
    const t = h.login();
    h.backend.props.set('ADMIN_PASSWORD', 'A-brand-new-password-9');
    fail(h.api('GET', '/auth/me', { token: t }), 401, 'UNAUTHORIZED');
    ok(h.api('GET', '/auth/me', { token: h.login(ADMIN.email, 'A-brand-new-password-9') }));
  });

  test('login rate limit: 10 failures / 15 min per email → 429 even with the right password', () => {
    const h = ready({ mock: true });
    for (let i = 0; i < 10; i++) fail(h.api('POST', '/auth/login', { body: { email: ADMIN.email, password: 'wrong' + i } }), 401);
    fail(h.api('POST', '/auth/login', { body: { email: ADMIN.email, password: ADMIN.password } }), 429, 'RATE_LIMITED');
    h.advance(16 * 60 * 1000);
    ok(h.api('POST', '/auth/login', { body: { email: ADMIN.email, password: ADMIN.password } }));
  });

  test('login not configured → 503; every admin route needs a token', () => {
    const h = ready({ mock: true, props: { ADMIN_PASSWORD: '' } });
    fail(h.api('POST', '/auth/login', { body: { email: ADMIN.email, password: 'x' } }), 503, 'SETUP_REQUIRED');
    const adminRoutes = [
      ['GET', '/auth/me'], ['GET', '/admin/summary'], ['POST', '/admin/refresh-cache'], ['GET', '/enquiries'], ['PATCH', '/enquiries/x'],
      ['DELETE', '/enquiries/x'], ['GET', '/bookings'], ['GET', '/bookings/x'], ['POST', '/bookings/export.csv'], ['GET', '/coupons'],
      ['POST', '/coupons'], ['PUT', '/coupons/x'], ['DELETE', '/coupons/x'], ['POST', '/testimonials'], ['PUT', '/testimonials/reorder'],
      ['PUT', '/testimonials/x'], ['DELETE', '/testimonials/x'], ['POST', '/testimonials/x/restore'], ['POST', '/faqs'], ['PUT', '/faqs/reorder'],
      ['PUT', '/faqs/x'], ['DELETE', '/faqs/x'], ['POST', '/blog'], ['PUT', '/blog/x'], ['DELETE', '/blog/x'], ['GET', '/instagram'],
      ['POST', '/instagram'], ['PUT', '/instagram/reorder'], ['PUT', '/instagram/x'], ['DELETE', '/instagram/x'], ['PUT', '/class-schedule/group'],
      ['GET', '/pricing/config'], ['PUT', '/pricing'], ['GET', '/pricing-offers'], ['PUT', '/pricing-offers'], ['GET', '/page-content/home'],
      ['PUT', '/page-content/home'], ['GET', '/site-content/heroes'], ['PUT', '/site-content/heroes'], ['PUT', '/popup-banner'],
      ['GET', '/content-history'], ['GET', '/content-history/x'], ['POST', '/content-history/x/restore'], ['POST', '/uploads'],
      ['POST', '/uploads/image'], ['DELETE', '/uploads/image'], ['GET', '/testimonials?includeRemoved=true'],
    ];
    for (const [m, p] of adminRoutes) fail(h.api(m, p, { body: {} }), 401, 'UNAUTHORIZED');
  });
});

describe('page content (CMS overrides)', () => {
  const h = ready({ mock: true });
  const t = h.login();

  test('PUT full replace → visible in site-content; GET returns it', () => {
    const body = {
      images: { founder: '/images/sakshi.JPG', banner: 'https://res.cloudinary.com/x/y.webp' },
      galleries: { carousel: [{ src: '/images/a.webp', alt: 'A' }] },
      text: { hero: { byline: 'by Sakshi', stat1Value: '120k+' }, pillars: { items: [1, 2, 3, 4].map((i) => ({ title: 'T' + i, text: 'x' + i })) } },
      offerText: { hero: { byline: 'Festive offer live' } },
    };
    const d = ok(h.api('PUT', '/page-content/home', { token: t, body }));
    assert.deepEqual(d.text, body.text);
    assert.deepEqual(d.offerText, body.offerText);
    assert.ok(d.updatedAt);
    const sc = ok(h.get('/site-content'));
    assert.deepEqual(sc.pages.home.text, body.text);
    assert.deepEqual(sc.pages.home.images, body.images);
    assert.deepEqual(ok(h.api('GET', '/page-content/home', { token: t })).galleries, body.galleries);
    // full replace: omitting text clears it
    ok(h.api('PUT', '/page-content/home', { token: t, body: { images: {}, galleries: {}, text: {} } }));
    assert.deepEqual(ok(h.get('/site-content')).pages.home.text, {});
  });

  test('blank optional field = explicit "hide" override (stored); blank required field / null = use the default', () => {
    // about.intro: headline + subheading required, tagline optional
    const d = ok(h.api('PUT', '/page-content/about', { token: t, body: { text: { intro: { tagline: '   ', headline: 'About', subheading: '', subheadingAccent: null } }, images: { x: '' } } }));
    assert.deepEqual(d.text, { intro: { headline: 'About', tagline: '' } });
    assert.deepEqual(d.images, {});
    assert.deepEqual(ok(h.get('/site-content')).pages.about.text.intro, { headline: 'About', tagline: '' });
    assert.deepEqual(ok(h.api('GET', '/page-content/about', { token: t })).text.intro.tagline, '');
    // a section with only a hidden optional field is kept
    const e = ok(h.api('PUT', '/page-content/home', { token: t, body: { text: { instructor: { badge: '' }, hero: { stat1Value: '' } } } }));
    assert.deepEqual(e.text, { instructor: { badge: '' } });
    // offer-time text: blank still means "no offer text"
    const o = ok(h.api('PUT', '/page-content/home', { token: t, body: { offerText: { hero: { byline: '' } } } }));
    assert.equal(o.offerText, undefined);
  });

  test('validation: unknown page/section/field, limits, required blank, marks, offerText, images, contact', () => {
    fail(h.api('GET', '/page-content/nope', { token: t }), 404, 'NOT_FOUND');
    fail(h.api('PUT', '/page-content/nope', { token: t, body: {} }), 404, 'NOT_FOUND');
    fail(h.api('PUT', '/page-content/home', { token: t, body: { text: { nope: {} } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/page-content/home', { token: t, body: { text: { hero: { nope: 'x' } } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/page-content/home', { token: t, body: { text: { hero: { byline: 'x'.repeat(41) } } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/page-content/home', { token: t, body: { text: { hero: { stat1Label: 'very **bold**' } } } }), 400, 'VALIDATION');
    ok(h.api('PUT', '/page-content/home', { token: t, body: { text: { gallery: { paragraph1: 'with **bold** marks' } } } }));
    fail(h.api('PUT', '/page-content/home', { token: t, body: { text: { pillars: { items: [{ title: 'a', text: 'b' }] } } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/page-content/home', { token: t, body: { offerText: { hero: { stat1Value: '9' } } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/page-content/home', { token: t, body: { images: { a: 'javascript:alert(1)' } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/page-content/home', { token: t, body: { images: { a: '//evil.com/x.png' } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/page-content/home', { token: t, body: { contact: { phone: '1', email: 'a@b.co' } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/page-content/home', { token: t, body: { galleries: { v: [{ alt: 'no src' }] } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/page-content/terms', { token: t, body: { text: { sections: { items: [] } } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/page-content/home', { token: t, body: { text: { instructorStory: { greeting: 'Hi', paragraphs: ['x'] } } } }), 400, 'VALIDATION');
    fail(h.api('PUT', '/page-content/site', { token: t, body: { text: { menu: { items: Array.from({ length: 6 }, () => ({ title: 'ABCDEFGHI', text: 't' })) } } } }), 400, 'VALIDATION');
  });

  test('site page: contact + video gallery; contact kept when omitted', () => {
    const contact = { phone: '+91 78937 51525', email: 'yogsakshi26@gmail.com', socials: { instagram: 'https://www.instagram.com/yog_sakshi/', facebook: '', youtube: 'https://www.youtube.com/@yogsakshi', linkedin: '' } };
    const videos = [{ src: 'https://example.com/v.mp4', type: 'video', poster: '/images/p.webp', alt: 'Class' }];
    const d = ok(h.api('PUT', '/page-content/site', { token: t, body: { galleries: { videos }, contact } }));
    assert.deepEqual(d.contact, contact);
    assert.deepEqual(d.galleries.videos, videos);
    const sc = ok(h.get('/site-content'));
    assert.deepEqual(sc.site.contact, contact);
    assert.deepEqual(sc.site.galleries.videos, videos);
    ok(h.api('PUT', '/page-content/site', { token: t, body: { galleries: {} } }));
    assert.deepEqual(ok(h.get('/site-content')).site.contact, contact);
  });

  test('terms sections + structured types round-trip', () => {
    const items = Array.from({ length: 4 }, (_, i) => ({ icon: '✅', heading: 'H' + i, paragraph: 'P', points: ['a', 'b'] }));
    ok(h.api('PUT', '/page-content/terms', { token: t, body: { text: { sections: { items } } } }));
    assert.deepEqual(ok(h.get('/site-content')).pages.terms.text.sections.items, items);
  });
});

describe('content history', () => {
  test('every admin write is recorded with before/after + email; restore re-applies before', () => {
    const h = ready({ mock: true });
    const t = h.login();
    const faq = ok(h.api('POST', '/faqs', { token: t, body: { question: 'Q1?', answer: 'A1' } }), 201);
    assert.equal(faq.order, 14, 'new FAQ gets max order + 1 (seed orders are 1..13)');
    ok(h.api('PUT', '/faqs/' + faq._id, { token: t, body: { answer: 'A2' } }));
    const list = ok(h.api('GET', '/content-history', { token: t, query: { entity: 'faq' } }));
    assert.equal(list.total, 2);
    const upd = list.items[0];
    assert.equal(upd.action, 'update');
    assert.equal(upd.adminEmail, ADMIN.email);
    assert.equal(upd.before.answer, 'A1');
    assert.equal(upd.after.answer, 'A2');
    assert.deepEqual(ok(h.api('GET', '/content-history/' + upd._id, { token: t })), upd);
    ok(h.api('POST', '/content-history/' + upd._id + '/restore', { token: t }));
    assert.equal(ok(h.get('/faqs')).find((f) => f._id === faq._id).answer, 'A1');
    const after = ok(h.api('GET', '/content-history', { token: t, query: { entity: 'faq', entityId: faq._id } }));
    assert.equal(after.items[0].action, 'restore');
    // restoring the "create" entry removes the FAQ again
    const create = after.items.find((x) => x.action === 'create');
    ok(h.api('POST', '/content-history/' + create._id + '/restore', { token: t }));
    assert.equal(ok(h.get('/faqs')).length, 13);
    fail(h.api('GET', '/content-history', { token: t, query: { entity: 'nope' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/content-history/nope/restore', { token: t }), 404, 'NOT_FOUND');
  });

  test('restore a deleted blog post, page content, schedule, pricing, offer, popup, heroes and a reorder', () => {
    const h = ready({ mock: true });
    const t = h.login();
    const id = '69fd923440bb39d9a0f22c38';
    const before = ok(h.get('/blog/' + id));
    ok(h.api('DELETE', '/blog/' + id, { token: t }));
    fail(h.get('/blog/' + id), 404);
    const del = ok(h.api('GET', '/content-history', { token: t, query: { entity: 'blog' } })).items[0];
    ok(h.api('POST', '/content-history/' + del._id + '/restore', { token: t }));
    const restored = ok(h.get('/blog/' + id));
    assert.equal(restored.content, before.content);
    assert.equal(restored.createdAt, before.createdAt);

    ok(h.api('PUT', '/page-content/faq', { token: t, body: { text: { intro: { headline: 'FAQ!' } } } }));
    ok(h.api('PUT', '/page-content/faq', { token: t, body: { text: { intro: { headline: 'Changed' } } } }));
    const pc = ok(h.api('GET', '/content-history', { token: t, query: { entity: 'page-content', entityId: 'faq' } })).items[0];
    ok(h.api('POST', '/content-history/' + pc._id + '/restore', { token: t }));
    assert.equal(ok(h.get('/site-content')).pages.faq.text.intro.headline, 'FAQ!');

    const sched = ok(h.get('/class-schedule/group'));
    ok(h.api('PUT', '/class-schedule/group', { token: t, body: { days: ['Monday'], batches: [{ time: '9:00 AM', info: 'X', slot: '9 - 10 AM' }] } }));
    const sh = ok(h.api('GET', '/content-history', { token: t, query: { entity: 'class-schedule' } })).items[0];
    ok(h.api('POST', '/content-history/' + sh._id + '/restore', { token: t }));
    const back = ok(h.get('/class-schedule/group'));
    assert.deepEqual({ days: back.days, batches: back.batches }, { days: sched.days, batches: sched.batches });

    const faqs = ok(h.get('/faqs')).map((f) => f._id);
    ok(h.api('PUT', '/faqs/reorder', { token: t, body: { ids: [...faqs].reverse() } }));
    assert.deepEqual(ok(h.get('/faqs')).map((f) => f._id), [...faqs].reverse());
    const ro = ok(h.api('GET', '/content-history', { token: t, query: { entity: 'faq' } })).items[0];
    ok(h.api('POST', '/content-history/' + ro._id + '/restore', { token: t }));
    assert.deepEqual(ok(h.get('/faqs')).map((f) => f._id), faqs);

    const pricing = ok(h.api('GET', '/pricing/config', { token: t }));
    const input = { bestValueLabel: 'Top pick', plans: pricing.plans.map((p) => ({ ...p, amountPaise: p.amountPaise + 100 })), bonuses: pricing.bonuses };
    ok(h.api('PUT', '/pricing', { token: t, body: input }));
    const ph = ok(h.api('GET', '/content-history', { token: t, query: { entity: 'pricing' } })).items[0];
    ok(h.api('POST', '/content-history/' + ph._id + '/restore', { token: t }));
    assert.deepEqual(ok(h.get('/site-content')).pricing, seed.siteContent.pricing);

    ok(h.api('PUT', '/popup-banner', { token: t, body: { ...seed.popupBanner, enabled: true, desktopImage: '/images/popup.webp' } }));
    const pp = ok(h.api('GET', '/content-history', { token: t, query: { entity: 'popup-banner' } })).items[0];
    ok(h.api('POST', '/content-history/' + pp._id + '/restore', { token: t }));
    assert.equal(ok(h.get('/popup-banner')).enabled, false);
  });
});

describe('cache invalidation', () => {
  test('admin writes show up immediately on public GETs', () => {
    const h = ready({ mock: true });
    const t = h.login();
    assert.equal(ok(h.get('/faqs')).length, 13);
    ok(h.api('POST', '/faqs', { token: t, body: { question: 'New?', answer: 'Yes' } }), 201);
    assert.equal(ok(h.get('/faqs')).length, 14);
    const sc1 = ok(h.get('/site-content'));
    const cfg = ok(h.api('GET', '/pricing/config', { token: t }));
    ok(h.api('PUT', '/pricing', { token: t, body: { ...cfg, plans: cfg.plans.map((p) => (p.planId === '1-month' ? { ...p, amountPaise: 449900 } : p)) } }));
    const sc2 = ok(h.get('/site-content'));
    assert.notDeepEqual(sc1.pricing, sc2.pricing);
    assert.equal(sc2.pricing.plans[0].now, '₹4,499');
  });

  test('owner hand edits: visible after onEdit, after refreshCache(), or after ≤10 min TTL', () => {
    const h = ready({ mock: true });
    const before = ok(h.get('/faqs'));
    const col = h.backend.headerIndex('Faqs', 'answer');
    h.backend.ownerSet('Faqs', 2, col, 'Hand-edited answer');
    assert.deepEqual(ok(h.get('/faqs')), before, 'still cached');
    h.run('onEdit', { range: { getSheet: () => ({ getName: () => 'Faqs' }) } });
    assert.equal(ok(h.get('/faqs')).find((f) => f.answer === 'Hand-edited answer') !== undefined, true);
    h.backend.ownerSet('Faqs', 2, col, 'Second edit');
    h.run('refreshCache');
    assert.ok(ok(h.get('/faqs')).some((f) => f.answer === 'Second edit'));
    h.backend.ownerSet('Faqs', 2, col, 'Third edit');
    h.advance(601 * 1000);
    assert.ok(ok(h.get('/faqs')).some((f) => f.answer === 'Third edit'));
    const t = h.login();
    h.backend.ownerSet('Faqs', 2, col, 'Fourth edit');
    ok(h.api('POST', '/admin/refresh-cache', { token: t }));
    assert.ok(ok(h.get('/faqs')).some((f) => f.answer === 'Fourth edit'));
  });

  test('everything still works with the cache unavailable', () => {
    const h = ready({ mock: true });
    h.backend.cacheDisabled = true;
    assert.equal(ok(h.get('/testimonials')).length, 23);
    ok(h.api('POST', '/enquiries', { body: { name: 'A', email: 'a@b.co', message: 'hello' } }), 201);
    const { booking } = (await_import_mockBook())(h);
    ok(booking, 201);
  });
});

function await_import_mockBook() {
  // tiny inline mock booking (avoids a circular helper import in this file)
  return (h) => {
    const order = ok(h.api('POST', '/payment/create-order', { body: { plan: '1-month', expectedAmountPaise: 399900 } }), 201);
    const booking = h.api('POST', '/bookings', {
      body: {
        name: 'A', age: 30, gender: 'Male', whatsapp: '9876543210', instagram: '', email: 'a@b.co', cityState: 'Goa', yogaType: 'Online Group Yoga',
        batch: '7:00 AM', joiningDate: new Date(Date.now() + 330 * 60000 + 86400000).toISOString().slice(0, 10), practicedBefore: 'Yes', suryaNamaskar: 'No',
        metabolic: [], endocrine: [], agreeTerms: true, plan: '1-month', razorpay_order_id: order.id, razorpay_payment_id: order.mockPaymentId, razorpay_signature: order.mockSignature,
      },
    });
    return { booking };
  };
}

test('createHarness without setup reports health ok:false (not a crash)', () => {
  const h = createHarness({ mock: true });
  const d = ok(h.get('/health'));
  assert.equal(d.ok, false);
  assert.match(d.dbError, /setup/i);
  fail(h.get('/faqs'), 503, 'SETUP_REQUIRED');
});
