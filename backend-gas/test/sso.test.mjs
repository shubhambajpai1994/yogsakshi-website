/**
 * POST /auth/portal — single sign-on from the studio team portal, against a fake portal backend
 * (the portal's own Apps Script answers POST text/plain {fn:'apiInit', args:[token]} → {ok,data:{user}}).
 */
import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';
import { createHarness, fail, ok, ready } from './helpers.mjs';

const DEFAULT_URL = 'https://script.google.com/macros/s/AKfycbytLaUKic1JRqs4Sw4R8Vd6ciq8iYwNNy5yxVjlPpHD4snP9gWZKug4K7XzjSt756p4/exec';
const USERS = {
  'admin-token-123': { name: 'Sakshi Dubey', role: 'Admin', trainer: 'Sakshi Dubey', email: 'Studio.Admin@example.com' },
  'admin-token-noemail': { name: 'Second Admin', role: 'Admin', trainer: '' },
  'trainer-token-456': { name: 'Pulkit Sharma', role: 'Trainer', trainer: 'Pulkit Sharma' },
  'renewals-token-789': { name: 'Riya Malhotra', role: 'Renewals', trainer: '' },
};

/** Fake portal backend on `url`. mode: 'ok' | 'down' | 'html' | '500' | 'weird'. */
function fakePortal(h, url = DEFAULT_URL) {
  const state = { mode: 'ok', calls: 0, bodies: [] };
  h.backend.fetchRoutes.unshift({
    test: (u) => u === url,
    handle: (req) => {
      state.calls++;
      state.bodies.push(req.payload);
      assert.equal(req.method, 'post');
      if (state.mode === 'down') throw new Error('DNS error: ' + url);
      if (state.mode === 'html') return { code: 200, body: '<html>Sign in to Google</html>' };
      if (state.mode === '500') return { code: 500, body: 'oops' };
      if (state.mode === 'weird') return { code: 200, body: JSON.stringify({ ok: true, data: { user: 'x' } }) };
      let p = {};
      try {
        p = JSON.parse(req.payload);
      } catch {
        return { code: 200, body: JSON.stringify({ ok: false, error: 'Bad request' }) };
      }
      if (p.fn !== 'apiInit') return { code: 200, body: JSON.stringify({ ok: false, error: 'Unknown fn' }) };
      const user = USERS[p.args?.[0]];
      if (!user) return { code: 200, body: JSON.stringify({ ok: false, error: 'SESSION_EXPIRED: please sign in again' }) };
      return { code: 200, body: JSON.stringify({ ok: true, data: { user, today: '2026-12-08', batches: [] } }) };
    },
  });
  return state;
}

describe('POST /auth/portal (studio portal single sign-on)', () => {
  const h = ready({ mock: true });
  const portal = fakePortal(h);

  test('portal Admin → a normal website admin session (works on admin routes, /auth/me, logout)', () => {
    const d = ok(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-123' } }));
    assert.match(d.token, /^[a-f0-9]{64}$/);
    assert.ok(Date.parse(d.expiresAt) > Date.now() + 5 * 3600 * 1000);
    assert.equal(d.admin.name, 'Sakshi Dubey');
    assert.equal(d.admin.email, 'studio.admin@example.com', 'the portal user, not ADMIN_EMAIL');
    assert.equal(d.admin.via, 'portal');
    assert.deepEqual(JSON.parse(portal.bodies.at(-1)), { fn: 'apiInit', args: ['admin-token-123'] });
    assert.equal(ok(h.api('GET', '/auth/me', { token: d.token })).admin.name, 'Sakshi Dubey');
    ok(h.api('GET', '/admin/summary', { token: d.token }));
    ok(h.api('POST', '/faqs', { token: d.token, body: { question: 'Via SSO?', answer: 'Yes' } }), 201);
    ok(h.api('POST', '/auth/logout', { token: d.token }));
    fail(h.api('GET', '/auth/me', { token: d.token }), 401, 'UNAUTHORIZED');
  });

  test('checked portal token is cached briefly (no second portal call), every call gets its own session', () => {
    const before = portal.calls;
    const a = ok(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-123' } }));
    const b = ok(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-123' } }));
    assert.equal(portal.calls, before, 'cache hit');
    assert.notEqual(a.token, b.token);
    h.advance(6 * 60 * 1000);
    ok(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-123' } }));
    assert.equal(portal.calls, before + 1, 'cache expired after 5 min');
  });

  test('Trainer and Renewals roles → 403, no session', () => {
    fail(h.api('POST', '/auth/portal', { body: { portalToken: 'trainer-token-456' } }), 403, 'FORBIDDEN');
    fail(h.api('POST', '/auth/portal', { body: { portalToken: 'renewals-token-789' } }), 403, 'FORBIDDEN');
  });

  test('ended / unknown portal session → 401; validation errors → 400', () => {
    fail(h.api('POST', '/auth/portal', { body: { portalToken: 'expired-token-000' } }), 401, 'UNAUTHORIZED');
    fail(h.api('POST', '/auth/portal', { body: {} }), 400, 'VALIDATION');
    fail(h.api('POST', '/auth/portal', { body: { portalToken: 'short' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/auth/portal', { body: { portalToken: 'has space in it' } }), 400, 'VALIDATION');
    fail(h.api('POST', '/auth/portal', { body: { portalToken: 'x'.repeat(513) } }), 400, 'VALIDATION');
    fail(h.api('POST', '/auth/portal', { body: { portalToken: 12345678 } }), 400, 'VALIDATION');
  });

  test('portal unreachable / broken replies → 502 PORTAL_UNREACHABLE (not cached, not counted)', () => {
    for (const mode of ['down', 'html', '500', 'weird']) {
      portal.mode = mode;
      const e = fail(h.api('POST', '/auth/portal', { body: { portalToken: 'fresh-admin-' + mode } }), 502, 'PORTAL_UNREACHABLE');
      assert.match(e.error, /studio portal/i);
    }
    portal.mode = 'ok';
  });

  test('the website password has nothing to do with portal sign-in: changing it keeps portal sessions working', () => {
    const d = ok(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-123' } }));
    h.backend.props.set('ADMIN_PASSWORD', 'A-new-password-99');
    ok(h.api('GET', '/auth/me', { token: d.token }));
    h.backend.props.set('ADMIN_PASSWORD', 'Correct-Horse-42!');
  });

  test('the portal governs access: role removed or portal sign-out ends the website session (checked every 5 min)', () => {
    const d = ok(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-noemail' } }));
    assert.equal(d.admin.name, 'Second Admin');
    ok(h.api('GET', '/admin/summary', { token: d.token }));
    USERS['admin-token-noemail'].role = 'Trainer';
    ok(h.api('GET', '/admin/summary', { token: d.token }), undefined, 'still inside the 5-minute window');
    h.advance(6 * 60 * 1000);
    fail(h.api('GET', '/admin/summary', { token: d.token }), 401, 'UNAUTHORIZED');
    USERS['admin-token-noemail'].role = 'Admin';
    // portal sign-out (token no longer known to the portal)
    const e = ok(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-noemail' } }));
    const saved = USERS['admin-token-noemail'];
    delete USERS['admin-token-noemail'];
    h.advance(6 * 60 * 1000);
    fail(h.api('GET', '/auth/me', { token: e.token }), 401, 'UNAUTHORIZED');
    USERS['admin-token-noemail'] = saved;
  });

  test('portal outage does not sign admins out of the website screens', () => {
    const d = ok(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-123' } }));
    portal.mode = 'down';
    h.advance(6 * 60 * 1000);
    ok(h.api('GET', '/admin/summary', { token: d.token }));
    portal.mode = 'ok';
  });
});

describe('POST /auth/portal: rate limits, setup, PORTAL_API_URL', () => {
  test('10 failures for one token → 429 for that token; 60 failures overall → 429 for everyone', () => {
    const h = ready({ mock: true });
    fakePortal(h);
    for (let i = 0; i < 10; i++) fail(h.api('POST', '/auth/portal', { body: { portalToken: 'trainer-token-456' } }), 403, 'FORBIDDEN');
    fail(h.api('POST', '/auth/portal', { body: { portalToken: 'trainer-token-456' } }), 429, 'RATE_LIMITED');
    ok(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-123' } }));
    for (let i = 0; i < 60; i++) h.api('POST', '/auth/portal', { body: { portalToken: 'bad-token-' + i } });
    fail(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-123' } }), 429, 'RATE_LIMITED');
    h.advance(16 * 60 * 1000);
    ok(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-123' } }));
  });

  test('PORTAL_API_URL overrides the default; an invalid one → 503 SETUP_REQUIRED; works without ADMIN_PASSWORD', () => {
    const url = 'https://script.google.com/macros/s/OTHER/exec';
    const h = ready({ mock: true, props: { PORTAL_API_URL: url } });
    const p = fakePortal(h, url);
    ok(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-123' } }));
    assert.equal(p.calls, 1);
    h.backend.props.set('PORTAL_API_URL', 'javascript:alert(1)');
    fail(h.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-other' } }), 503, 'SETUP_REQUIRED');
    // no website email/password set at all: portal admins still get in (the portal is the user database)
    const h2 = createHarness({ mock: true, props: { ADMIN_EMAIL: '', ADMIN_PASSWORD: '' } });
    h2.setup();
    fakePortal(h2);
    const t2 = ok(h2.api('POST', '/auth/portal', { body: { portalToken: 'admin-token-123' } })).token;
    ok(h2.api('POST', '/faqs', { token: t2, body: { question: 'No password set?', answer: 'Still works' } }), 201);
    fail(h2.api('POST', '/auth/login', { body: { email: 'x@y.z', password: 'whatever1' } }), 503, 'SETUP_REQUIRED');
  });

  test('email/password login still works exactly as before', () => {
    const h = ready({ mock: true });
    assert.match(h.login(), /^[a-f0-9]{64}$/);
    fail(h.api('POST', '/auth/login', { body: { email: 'admin@yogsakshi.local', password: 'wrong-password' } }), 401, 'UNAUTHORIZED');
  });
});

describe('POST /auth/portal under load (30 parallel executions) + fuzz', { timeout: 300000 }, () => {
  const h = ready({ mock: true });
  const portal = fakePortal(h);
  after(() => h.close());

  test('120 concurrent SSO calls (admins, trainers, expired) → right statuses, every admin token valid', async () => {
    const jobs = [];
    for (let i = 0; i < 120; i++) {
      const tok = i % 3 === 0 ? 'admin-token-123' : i % 3 === 1 ? 'renewals-token-789' : 'gone-token-' + i;
      jobs.push({ tag: tok, fn: 'doPost', arg: h.postEvent({ method: 'POST', path: '/auth/portal', body: { portalToken: tok } }) });
    }
    const res = await h.concurrent(jobs);
    const tokens = [];
    for (const r of res) {
      const env = h.parseEnvelope(r.result);
      if (r.tag === 'admin-token-123') {
        assert.equal(env.status, 200, JSON.stringify(env));
        tokens.push(env.data.token);
      } else if (r.tag === 'renewals-token-789') assert.ok(env.status === 403 || env.status === 429, String(env.status));
      else assert.ok(env.status === 401 || env.status === 429, String(env.status));
    }
    assert.equal(new Set(tokens).size, 40);
    for (const t of tokens.slice(0, 5)) ok(h.api('GET', '/auth/me', { token: t }));
    assert.ok(portal.calls <= 120);
  });

  test('fuzz: malformed bodies never 500, always an envelope', () => {
    const weird = [undefined, null, [], 'str', 42, {}, { portalToken: null }, { portalToken: true }, { portalToken: [] }, { portalToken: {} },
      { portalToken: 'x'.repeat(200000) }, { portalToken: '\u0000\u0001\u0002abcdefgh' }, { portalToken: '💥'.repeat(10) }, { portalToken: '<script>alert(1)</script>' },
      { portalToken: '"},{"fn":"apiLogout"' }, JSON.parse('{"__proto__":{"admin":true},"portalToken":"admin-token-x"}')];
    for (const body of weird) {
      for (const mode of ['ok', 'down', 'html']) {
        portal.mode = mode;
        const payload = { method: 'POST', path: '/auth/portal' };
        if (body !== undefined) payload.body = body;
        const env = h.post(payload);
        assert.notEqual(env.status, 500, JSON.stringify(body)?.slice(0, 80) + ' ' + env.error);
        assert.equal(typeof env.ok, 'boolean');
        if (!env.ok) assert.equal(typeof env.code, 'string');
      }
    }
    portal.mode = 'ok';
  });
});
