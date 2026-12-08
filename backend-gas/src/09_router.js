/* ==========================================================================
 * 09_router.js: doGet / doPost, method + path routing, response envelope.
 *
 *   GET  {exec}?path=/site-content            → public reads only
 *   POST {exec}  (Content-Type text/plain)    → {method, path, query?, body?, token?}
 *   Response (always HTTP 200): {ok:true,status,data} | {ok:false,status,error,code,details?}
 * ========================================================================== */

function crud_(name, op) {
  return function (req) {
    const cfg = COLLECTIONS_[name];
    if (op === 'create') return crudCreate_(cfg, req);
    if (op === 'update') return crudUpdate_(cfg, req);
    if (op === 'delete') return crudDelete_(cfg, req);
    return crudReorder_(cfg, req);
  };
}

/** [method, pattern, handler]. Static paths before ":param" paths. */
const ROUTES_ = [
  ['GET', '/health', hHealth_],
  ['GET', '/site-content', hSiteContent_],
  ['GET', '/site-content/heroes', hGetHeroes_],
  ['PUT', '/site-content/heroes', hPutHeroes_],
  ['GET', '/pricing', hPricingLegacy_],
  ['PUT', '/pricing', hPutPricing_],
  ['GET', '/pricing/config', hGetPricingConfig_],
  ['GET', '/pricing-offers', hGetOffer_],
  ['PUT', '/pricing-offers', hPutOffer_],
  ['GET', '/class-schedule/group', hSchedule_],
  ['PUT', '/class-schedule/group', hPutSchedule_],
  ['GET', '/popup-banner', hPopupBanner_],
  ['PUT', '/popup-banner', hPutPopup_],

  ['GET', '/testimonials', hListTestimonials_],
  ['POST', '/testimonials', crud_('testimonials', 'create')],
  ['PUT', '/testimonials/reorder', crud_('testimonials', 'reorder')],
  ['PUT', '/testimonials/:id', crud_('testimonials', 'update')],
  ['DELETE', '/testimonials/:id', crud_('testimonials', 'delete')],
  ['POST', '/testimonials/:id/restore', hRestoreTestimonial_],

  ['GET', '/faqs', hListFaqs_],
  ['POST', '/faqs', crud_('faqs', 'create')],
  ['PUT', '/faqs/reorder', crud_('faqs', 'reorder')],
  ['PUT', '/faqs/:id', crud_('faqs', 'update')],
  ['DELETE', '/faqs/:id', crud_('faqs', 'delete')],

  ['GET', '/blog', hListBlog_],
  ['POST', '/blog', crud_('blog', 'create')],
  ['GET', '/blog/:id', hGetBlog_],
  ['PUT', '/blog/:id', crud_('blog', 'update')],
  ['DELETE', '/blog/:id', crud_('blog', 'delete')],

  ['GET', '/instagram/feed', hInstagramFeed_],
  ['GET', '/instagram', hInstagramAll_],
  ['POST', '/instagram', crud_('instagram', 'create')],
  ['PUT', '/instagram/reorder', crud_('instagram', 'reorder')],
  ['PUT', '/instagram/:id', crud_('instagram', 'update')],
  ['DELETE', '/instagram/:id', crud_('instagram', 'delete')],

  ['GET', '/payment/config', hPaymentConfig_],
  ['POST', '/payment/check-coupon', hCheckCoupon_],
  ['POST', '/payment/create-order', hCreateOrder_],
  ['POST', '/payment/create-agreed-order', hCreateAgreedOrder_],

  ['POST', '/bookings', hVerifyBooking_],
  ['POST', '/bookings/agreed', hVerifyAgreedBooking_],
  ['GET', '/bookings', hListBookings_],
  ['GET', '/bookings/export.csv', hExportBookings_],
  ['POST', '/bookings/export.csv', hExportBookings_],
  ['GET', '/bookings/:id', hGetBooking_],

  ['POST', '/enquiries', hCreateEnquiry_],
  ['GET', '/enquiries', hListEnquiries_],
  ['PATCH', '/enquiries/:id', hUpdateEnquiry_],
  ['DELETE', '/enquiries/:id', hDeleteEnquiry_],

  ['GET', '/coupons', hListCoupons_],
  ['POST', '/coupons', hCreateCoupon_],
  ['PUT', '/coupons/:id', hUpdateCoupon_],
  ['DELETE', '/coupons/:id', hDeleteCoupon_],

  ['GET', '/page-content/:page', hGetPage_],
  ['PUT', '/page-content/:page', hPutPage_],

  ['GET', '/content-history', hListHistory_],
  ['GET', '/content-history/:id', hGetHistory_],
  ['POST', '/content-history/:id/restore', hRestoreHistory_],

  ['POST', '/auth/login', hLogin_],
  ['POST', '/auth/portal', hPortalLogin_],
  ['POST', '/auth/logout', hLogout_],
  ['GET', '/auth/me', hMe_],
  ['GET', '/admin/summary', hAdminSummary_],
  ['POST', '/admin/refresh-cache', hRefreshCache_],

  ['POST', '/uploads', hUpload_],
  ['POST', '/uploads/image', hUpload_],
  ['DELETE', '/uploads/image', hDeleteUpload_],
];

const METHODS_ = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

function hHealth_() {
  let ok = true;
  let db = 'connected';
  let dbError = '';
  try {
    const s = snapshot_();
    if (!s.seededAt) {
      ok = false;
      db = 'unavailable';
      dbError = 'Setup has not been run yet. Open Apps Script and run setup().';
    }
  } catch (e) {
    ok = false;
    db = 'unavailable';
    dbError = e && e.message ? String(e.message) : 'Database unavailable';
  }
  const data = { ok: ok, db: db, dbMode: 'sheets', paymentMode: paymentMode_().mode, uptimeSec: 0, version: VERSION_, backend: 'apps-script' };
  if (dbError) data.dbError = dbError;
  return { status: 200, data: data };
}

/** "/bookings?plan=3-month" → {path:"/bookings", query:{plan:"3-month"}} */
function splitPath_(raw) {
  let s = typeof raw === 'string' ? raw.trim() : '';
  const query = {};
  const qi = s.indexOf('?');
  if (qi >= 0) {
    s.slice(qi + 1).split('&').forEach(function (pair) {
      if (!pair) return;
      const eq = pair.indexOf('=');
      const k = eq >= 0 ? pair.slice(0, eq) : pair;
      const v = eq >= 0 ? pair.slice(eq + 1) : '';
      try {
        query[decodeURIComponent(k.replace(/\+/g, ' '))] = decodeURIComponent(v.replace(/\+/g, ' '));
      } catch (e) {
        /* skip malformed pair */
      }
    });
    s = s.slice(0, qi);
  }
  if (s.indexOf('/api/') === 0) s = s.slice(4);
  if (s.length > 1 && s.charAt(s.length - 1) === '/') s = s.slice(0, -1);
  return { path: s, query: query };
}

function matchRoute_(pattern, path) {
  const p = pattern.split('/');
  const a = path.split('/');
  if (p.length !== a.length) return null;
  const params = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].charAt(0) === ':') {
      if (!a[i]) return null;
      try {
        params[p[i].slice(1)] = decodeURIComponent(a[i]);
      } catch (e) {
        return null;
      }
    } else if (p[i] !== a[i]) return null;
  }
  return params;
}

function okEnvelope_(status, data) {
  return { ok: true, status: status || 200, data: data === undefined ? null : data };
}

function errEnvelope_(status, message, code, details) {
  const e = { ok: false, status: status, error: message, code: code };
  if (details !== undefined && details !== null) e.details = details;
  return e;
}

/** Route one request → envelope object. Never throws. */
function handle_(method, rawPath, query, body, token) {
  const started = Date.now();
  let path = '';
  try {
    if (METHODS_.indexOf(method) < 0) throw httpError_(405, 'Method not allowed', 'METHOD_NOT_ALLOWED');
    const sp = splitPath_(rawPath);
    path = sp.path;
    if (!path || path.charAt(0) !== '/' || path.length > 500) throw httpError_(404, 'Not found', 'NOT_FOUND');
    const q = sp.query;
    if (query !== undefined && query !== null) {
      if (!isObj_(query)) throw httpError_(400, 'query must be an object.', 'VALIDATION');
      Object.keys(query).forEach(function (k) {
        const v = query[k];
        if (v === null || v === undefined) return;
        if (typeof v === 'object') throw httpError_(400, 'Query values must be text.', 'VALIDATION', [{ path: k, message: 'must be text' }]);
        q[k] = String(v);
      });
    }
    let route = null;
    let params = null;
    let pathMatched = false;
    for (let i = 0; i < ROUTES_.length; i++) {
      const m = matchRoute_(ROUTES_[i][1], path);
      if (!m) continue;
      pathMatched = true;
      if (ROUTES_[i][0] === method) {
        route = ROUTES_[i];
        params = m;
        break;
      }
    }
    if (!route) {
      if (pathMatched) throw httpError_(405, 'Method not allowed', 'METHOD_NOT_ALLOWED');
      throw httpError_(404, 'Not found', 'NOT_FOUND');
    }
    const res = route[2]({ method: method, path: path, params: params, query: q, body: body, token: typeof token === 'string' ? token : null });
    const took = Date.now() - started;
    if (took > 20000) logEvent_('warn', 'slow', method + ' ' + path + ' took ' + took + ' ms');
    return okEnvelope_(res.status, res.data);
  } catch (err) {
    if (err instanceof HttpError_) {
      return errEnvelope_(err.status, err.message, err.code || 'ERROR', err.details);
    }
    const msg = err && err.message ? String(err.message) : String(err);
    logEvent_('error', 'crash', method + ' ' + path + ': ' + msg, err && err.stack ? String(err.stack).slice(0, 3000) : '');
    if (/Service invoked too many times|quota|rate limit|Too many simultaneous/i.test(msg)) {
      return errEnvelope_(503, 'The server is busy right now. Please try again in a moment.', 'BUSY');
    }
    return errEnvelope_(500, 'Something went wrong on our side. Please try again.', 'INTERNAL');
  }
}

function jsonOutput_(obj) {
  let s;
  try {
    s = JSON.stringify(obj);
  } catch (e) {
    s = JSON.stringify(errEnvelope_(500, 'Something went wrong on our side. Please try again.', 'INTERNAL'));
  }
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const query = {};
    Object.keys(params).forEach(function (k) {
      if (k !== 'path') query[k] = params[k];
    });
    const path = typeof params.path === 'string' && params.path ? params.path : '/health';
    return jsonOutput_(handle_('GET', path, query, undefined, null));
  } catch (err) {
    return jsonOutput_(errEnvelope_(500, 'Something went wrong on our side. Please try again.', 'INTERNAL'));
  }
}

function doPost(e) {
  try {
    const contents = e && e.postData && typeof e.postData.contents === 'string' ? e.postData.contents : '';
    if (contents.length > MAX_BODY_CHARS_) return jsonOutput_(errEnvelope_(413, 'The request is too large.', 'PAYLOAD_TOO_LARGE'));
    if (!contents) return jsonOutput_(errEnvelope_(400, 'Empty request.', 'VALIDATION'));
    let req;
    try {
      req = JSON.parse(contents);
    } catch (err) {
      return jsonOutput_(errEnvelope_(400, 'The request is not valid JSON.', 'VALIDATION'));
    }
    if (!isObj_(req)) return jsonOutput_(errEnvelope_(400, 'The request must be a JSON object.', 'VALIDATION'));
    const method = typeof req.method === 'string' ? req.method.toUpperCase() : 'POST';
    if (typeof req.path !== 'string') return jsonOutput_(errEnvelope_(400, 'The request needs a "path".', 'VALIDATION'));
    if (req.token !== undefined && req.token !== null && typeof req.token !== 'string') {
      return jsonOutput_(errEnvelope_(400, '"token" must be text.', 'VALIDATION'));
    }
    return jsonOutput_(handle_(method, req.path, req.query, req.body, req.token));
  } catch (err) {
    return jsonOutput_(errEnvelope_(500, 'Something went wrong on our side. Please try again.', 'INTERNAL'));
  }
}

/** Simple trigger: a hand edit in a content tab refreshes the website cache right away. */
function onEdit(e) {
  try {
    const name = e && e.range ? e.range.getSheet().getName() : '';
    if (!name || CONTENT_TABS_.indexOf(name) >= 0) bumpContentGen_();
  } catch (err) {
    /* simple triggers must never fail loudly */
  }
}

/** Run from the editor to make the website show Sheet edits immediately. */
function refreshCache() {
  bumpContentGen_();
  return 'Website cache cleared.';
}
