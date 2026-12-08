/* ==========================================================================
 * 05_collections.js: testimonials, FAQs, blog, Instagram, coupons,
 * enquiries, content history (+restore), uploads (Drive).
 * ========================================================================== */

/* ------------------------------------------------------------ validators -- */

function pick_(issues, body, partial, key, fn) {
  if (partial && !hasOwn_(body, key)) return undefined;
  return fn();
}

function setIf_(o, k, v) {
  if (v !== undefined) o[k] = v;
}

function validateTestimonial_(body, partial) {
  requireBody_(body);
  const issues = [];
  const o = {};
  setIf_(o, 'author', pick_(issues, body, partial, 'author', function () { return vStr_(issues, body, 'author', { required: true, max: 80, label: 'Name' }); }));
  setIf_(o, 'city', pick_(issues, body, partial, 'city', function () { return vStr_(issues, body, 'city', { max: 80, def: '', label: 'City' }); }));
  setIf_(o, 'text', pick_(issues, body, partial, 'text', function () { return vStr_(issues, body, 'text', { required: true, max: 2000, multiline: true, label: 'Testimonial' }); }));
  setIf_(o, 'image', pick_(issues, body, partial, 'image', function () { return vImage_(issues, body, 'image', { label: 'Photo' }); }));
  setIf_(o, 'imagePublicId', pick_(issues, body, partial, 'imagePublicId', function () { return vStr_(issues, body, 'imagePublicId', { max: 300, def: '' }); }));
  if (hasOwn_(body, 'order')) setIf_(o, 'order', vInt_(issues, body, 'order', { min: 0, max: 100000, nullable: true, label: 'Order' }));
  finish_(issues);
  return o;
}

function validateFaq_(body, partial) {
  requireBody_(body);
  const issues = [];
  const o = {};
  setIf_(o, 'question', pick_(issues, body, partial, 'question', function () { return vStr_(issues, body, 'question', { required: true, max: 300, label: 'Question' }); }));
  setIf_(o, 'answer', pick_(issues, body, partial, 'answer', function () { return vStr_(issues, body, 'answer', { required: true, max: 4000, multiline: true, label: 'Answer' }); }));
  if (hasOwn_(body, 'order')) setIf_(o, 'order', vInt_(issues, body, 'order', { min: 0, max: 100000, label: 'Order' }));
  finish_(issues);
  return o;
}

function validateBlog_(body, partial) {
  requireBody_(body);
  const issues = [];
  const o = {};
  setIf_(o, 'title', pick_(issues, body, partial, 'title', function () { return vStr_(issues, body, 'title', { required: true, max: 200, label: 'Title' }); }));
  setIf_(o, 'excerpt', pick_(issues, body, partial, 'excerpt', function () { return vStr_(issues, body, 'excerpt', { required: true, max: 600, multiline: true, label: 'Excerpt' }); }));
  setIf_(o, 'content', pick_(issues, body, partial, 'content', function () { return vStr_(issues, body, 'content', { required: true, max: 40000, multiline: true, label: 'Content' }); }));
  setIf_(o, 'author', pick_(issues, body, partial, 'author', function () { return vStr_(issues, body, 'author', { max: 80, label: 'Author' }) || 'Sakshi Dubey'; }));
  setIf_(o, 'category', pick_(issues, body, partial, 'category', function () { return vStr_(issues, body, 'category', { max: 60, label: 'Category' }) || 'Meditation'; }));
  setIf_(o, 'image', pick_(issues, body, partial, 'image', function () { return vImage_(issues, body, 'image', { label: 'Image' }); }));
  setIf_(o, 'imagePublicId', pick_(issues, body, partial, 'imagePublicId', function () { return vStr_(issues, body, 'imagePublicId', { max: 300, def: '' }); }));
  if (hasOwn_(body, 'createdAt') && body.createdAt !== null && body.createdAt !== '') setIf_(o, 'createdAt', vDateTime_(issues, body, 'createdAt', { label: 'Date' }));
  finish_(issues);
  return o;
}

const INSTAGRAM_URL_RE_ = /^https:\/\/www\.instagram\.com\/[^\s<>"']{1,300}$/;

function validateInstagram_(body, partial) {
  requireBody_(body);
  const issues = [];
  const o = {};
  setIf_(o, 'url', pick_(issues, body, partial, 'url', function () {
    return vStr_(issues, body, 'url', { required: true, max: 400, pattern: INSTAGRAM_URL_RE_, label: 'Post link', patternMsg: 'The post link must start with https://www.instagram.com/' });
  }));
  setIf_(o, 'image', pick_(issues, body, partial, 'image', function () { return vImage_(issues, body, 'image', { required: true, label: 'Image' }); }));
  setIf_(o, 'alt', pick_(issues, body, partial, 'alt', function () { return vStr_(issues, body, 'alt', { max: 300, def: '', label: 'Alt text' }); }));
  if (hasOwn_(body, 'order')) setIf_(o, 'order', vInt_(issues, body, 'order', { min: 0, max: 100000, label: 'Order' }));
  finish_(issues);
  return o;
}

/* ------------------------------------------------------------- CRUD ------- */

const COLLECTIONS_ = {
  testimonials: {
    tab: 'Testimonials', entity: 'testimonial', out: testimonialOut_, validate: validateTestimonial_, content: true,
    describe: function (r) { return 'testimonial by ' + (r.author || '?'); },
    defaults: function () { return { city: '', image: '', imagePublicId: '', removedAt: null }; },
  },
  faqs: {
    tab: 'Faqs', entity: 'faq', out: faqOut_, validate: validateFaq_, content: true,
    describe: function (r) { return 'FAQ “' + String(r.question || '').slice(0, 60) + '”'; },
    defaults: function () { return {}; },
    beforeCreate: function (rec, table) {
      if (typeof rec.order !== 'number') {
        let max = -1;
        table.rows.forEach(function (r) {
          if (typeof r.rec.order === 'number' && r.rec.order > max) max = r.rec.order;
        });
        rec.order = max + 1;
      }
    },
  },
  blog: {
    tab: 'Blog', entity: 'blog', out: blogOut_, validate: validateBlog_, content: true,
    describe: function (r) { return 'blog post “' + String(r.title || '').slice(0, 60) + '”'; },
    defaults: function () { return { author: 'Sakshi Dubey', category: 'Meditation', image: '', imagePublicId: '' }; },
  },
  instagram: {
    tab: 'Instagram', entity: 'instagram', out: instagramOut_, validate: validateInstagram_, content: true,
    describe: function (r) { return 'Instagram post ' + String(r.url || '').slice(0, 80); },
    defaults: function () { return { alt: '' }; },
    beforeCreate: function (rec, table) {
      if (typeof rec.order !== 'number') {
        let max = -1;
        table.rows.forEach(function (r) {
          if (typeof r.rec.order === 'number' && r.rec.order > max) max = r.rec.order;
        });
        rec.order = max + 1;
      }
    },
  },
};

/** API object (with _id) → sheet record (with id). */
function recFromApi_(o) {
  const r = {};
  Object.keys(o || {}).forEach(function (k) {
    if (k === '_id') r.id = o._id;
    else r[k] = o[k];
  });
  return r;
}

function idParam_(req) {
  const id = req.params.id;
  if (typeof id !== 'string' || !id || id.length > 100) throw notFound_();
  return id;
}

function crudCreate_(cfg, req) {
  const email = requireAdmin_(req);
  const v = cfg.validate(req.body, false);
  const rec = withLock_(function () {
    const table = readTable_(cfg.tab, true);
    const now = nowIso_();
    const r = Object.assign({ id: newId_() }, cfg.defaults(), v, { createdAt: v.createdAt || now, updatedAt: now });
    if (cfg.beforeCreate) cfg.beforeCreate(r, table);
    appendRecord_(cfg.tab, r);
    recordHistory_(cfg.entity, r.id, 'create', 'Created ' + cfg.describe(r), null, cfg.out(r));
    return r;
  });
  if (cfg.content) contentChanged_();
  void email;
  return { status: 201, data: cfg.out(rec) };
}

function crudUpdate_(cfg, req) {
  requireAdmin_(req);
  const id = idParam_(req);
  const v = cfg.validate(req.body, true);
  const rec = withLock_(function () {
    const table = readTable_(cfg.tab, true);
    const row = findRow_(table, id);
    if (!row) throw notFound_();
    const before = cfg.out(row.rec);
    const patch = Object.assign({}, v, { updatedAt: nowIso_() });
    if (!row.rec.id) patch.id = id;
    const next = updateRow_(cfg.tab, row, patch);
    recordHistory_(cfg.entity, id, 'update', 'Updated ' + cfg.describe(next), before, cfg.out(next));
    return next;
  });
  if (cfg.content) contentChanged_();
  return { status: 200, data: cfg.out(rec) };
}

function crudDelete_(cfg, req) {
  requireAdmin_(req);
  const id = idParam_(req);
  let fileToTrash = '';
  withLock_(function () {
    const table = readTable_(cfg.tab, true);
    const row = findRow_(table, id);
    if (!row) throw notFound_();
    const before = cfg.out(row.rec);
    if (cfg.tab === 'Testimonials') {
      if (row.rec.removedAt) return;
      const next = updateRow_(cfg.tab, row, { removedAt: nowIso_(), updatedAt: nowIso_() });
      recordHistory_(cfg.entity, id, 'delete', 'Removed ' + cfg.describe(row.rec), before, cfg.out(next));
      return;
    }
    deleteRows_(cfg.tab, [row.rowNum]);
    if (cfg.tab === 'Blog') fileToTrash = row.rec.imagePublicId || '';
    recordHistory_(cfg.entity, id, 'delete', 'Deleted ' + cfg.describe(row.rec), before, null);
  });
  if (fileToTrash) trashUpload_(fileToTrash);
  if (cfg.content) contentChanged_();
  return { status: 200, data: { ok: true } };
}

function hRestoreTestimonial_(req) {
  requireAdmin_(req);
  const id = idParam_(req);
  const cfg = COLLECTIONS_.testimonials;
  const rec = withLock_(function () {
    const row = findRow_(readTable_('Testimonials', true), id);
    if (!row) throw notFound_();
    if (!row.rec.removedAt) return row.rec;
    const before = cfg.out(row.rec);
    const next = updateRow_('Testimonials', row, { removedAt: null, updatedAt: nowIso_() });
    recordHistory_('testimonial', id, 'restore', 'Restored ' + cfg.describe(next), before, cfg.out(next));
    return next;
  });
  contentChanged_();
  return { status: 200, data: cfg.out(rec) };
}

function crudReorder_(cfg, req) {
  requireAdmin_(req);
  const body = requireBody_(req.body);
  const ids = body.ids;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 1000) {
    throw httpError_(400, 'ids must be a list of 1 to 1000 ids.', 'VALIDATION', [{ path: 'ids', message: 'ids must be a list of 1 to 1000 ids.' }]);
  }
  const seen = {};
  ids.forEach(function (x, i) {
    if (typeof x !== 'string' || !x || x.length > 100) throw httpError_(400, 'Invalid id at position ' + (i + 1) + '.', 'VALIDATION', [{ path: 'ids.' + i, message: 'Invalid id' }]);
    if (seen[x]) throw httpError_(400, 'Id "' + x + '" is listed twice.', 'VALIDATION', [{ path: 'ids.' + i, message: 'Duplicate id' }]);
    seen[x] = true;
  });
  withLock_(function () {
    const table = readTable_(cfg.tab, true);
    const unknown = [];
    const valuesByRow = {};
    const before = [];
    const after = [];
    ids.forEach(function (id, i) {
      const row = findRow_(table, id);
      if (!row) unknown.push(id);
      else {
        valuesByRow[row.rowNum] = i;
        before.push({ id: id, order: typeof row.rec.order === 'number' ? row.rec.order : null });
        after.push({ id: id, order: i });
      }
    });
    if (unknown.length) throw httpError_(400, 'Unknown id(s): ' + unknown.slice(0, 5).join(', '), 'VALIDATION', unknown.map(function (u) { return { path: 'ids', message: 'Unknown id ' + u }; }));
    writeColumn_(cfg.tab, 'order', valuesByRow);
    recordHistory_(cfg.entity, null, 'update', 'Reordered ' + cfg.tab.toLowerCase(), { reorder: before }, { reorder: after });
  });
  if (cfg.content) contentChanged_();
  return { status: 200, data: { ok: true } };
}

/* ------------------------------------------------------- public lists ----- */

function hListTestimonials_(req) {
  if (qBool_(req.query, 'includeRemoved')) {
    requireAdmin_(req);
    const all = listRecords_('Testimonials').map(testimonialOut_);
    return { status: 200, data: sortTestimonials_(all) };
  }
  return {
    status: 200,
    data: cachedContent_('testimonials', function () {
      return sortTestimonials_(snapshot_().testimonials.filter(function (t) { return !t.removedAt; }));
    }),
  };
}

function hListFaqs_() {
  return { status: 200, data: cachedContent_('faqs', function () { return sortByOrder_(snapshot_().faqs); }) };
}

function hListBlog_() {
  return { status: 200, data: cachedContent_('blog', function () { return snapshot_().blog.slice().sort(byCreatedDesc_); }) };
}

function hGetBlog_(req) {
  const id = req.params.id;
  const list = snapshot_().blog;
  for (let i = 0; i < list.length; i++) if (list[i]._id === id) return { status: 200, data: list[i] };
  throw notFound_('Blog post');
}

function hInstagramFeed_() {
  return { status: 200, data: cachedContent_('instagram-feed', function () { return sortByOrder_(snapshot_().instagram).slice(0, 6); }) };
}

function hInstagramAll_(req) {
  requireAdmin_(req);
  return { status: 200, data: sortByOrder_(listRecords_('Instagram').map(instagramOut_)) };
}

/* ----------------------------------------------------------- coupons ------ */

const COUPON_CODE_RE_ = /^[A-Z0-9_-]{3,30}$/;

function normCode_(v) {
  return typeof v === 'string' ? v.trim().toUpperCase() : '';
}

function couponOut_(r) {
  const o = {
    _id: r.id,
    code: normCode_(r.code),
    type: r.type,
    value: intOr_(r.value, 0),
    appliesTo: (r.appliesTo || []).filter(function (p) { return PLAN_IDS_.indexOf(p) >= 0; }),
    active: r.active === true,
    startsAt: r.startsAt || null,
    expiresAt: r.expiresAt || null,
    maxUses: typeof r.maxUses === 'number' && r.maxUses > 0 ? r.maxUses : null,
    usedCount: intOr_(r.usedCount, 0),
  };
  const held = activeReservations_(r, Date.now()).length;
  if (held) o.heldCount = held;
  if (r.createdAt) o.createdAt = r.createdAt;
  if (r.updatedAt) o.updatedAt = r.updatedAt;
  return o;
}

function validateCoupon_(body) {
  requireBody_(body);
  const issues = [];
  const code = normCode_(body.code);
  if (!code) issue_(issues, 'code', 'Coupon code is required.');
  else if (!COUPON_CODE_RE_.test(code)) issue_(issues, 'code', 'Use 3–30 letters, numbers, - or _ for the code.');
  const type = vEnum_(issues, body, 'type', ['percent', 'flat'], { required: true, label: 'Discount type' });
  let value;
  if (type === 'percent') value = vInt_(issues, body, 'value', { required: true, min: 1, max: 100, label: 'Percent' });
  else value = vInt_(issues, body, 'value', { required: true, min: 1, max: AGREED_MAX_PAISE_, label: 'Discount amount' });
  const appliesTo = [];
  if (body.appliesTo !== undefined && body.appliesTo !== null) {
    if (!Array.isArray(body.appliesTo)) issue_(issues, 'appliesTo', 'appliesTo must be a list of plans.');
    else body.appliesTo.forEach(function (p, i) {
      if (PLAN_IDS_.indexOf(p) < 0) issue_(issues, 'appliesTo.' + i, 'Unknown plan.');
      else if (appliesTo.indexOf(p) < 0) appliesTo.push(p);
    });
  }
  const out = {
    code: code,
    type: type,
    value: value,
    appliesTo: PLAN_IDS_.filter(function (p) { return appliesTo.indexOf(p) >= 0; }),
    active: vBool_(issues, body, 'active', { def: true, label: 'Active' }),
    startsAt: vDateTime_(issues, body, 'startsAt', { def: null, label: 'Start date' }),
    expiresAt: vDateTime_(issues, body, 'expiresAt', { def: null, label: 'Expiry date' }),
    maxUses: vInt_(issues, body, 'maxUses', { min: 1, max: 1000000, nullable: true, def: null, label: 'Maximum uses' }),
  };
  if (out.startsAt && out.expiresAt && ms_(out.expiresAt) <= ms_(out.startsAt)) issue_(issues, 'expiresAt', 'The expiry date must be after the start date.');
  finish_(issues);
  return out;
}

function couponInputOf_(r) {
  const o = couponOut_(r);
  return { code: o.code, type: o.type, value: o.value, appliesTo: o.appliesTo, active: o.active, startsAt: o.startsAt, expiresAt: o.expiresAt, maxUses: o.maxUses };
}

function assertCodeFree_(table, code, exceptId) {
  table.rows.forEach(function (r) {
    if (normCode_(r.rec.code) === code && r.rec.id !== exceptId) throw httpError_(409, 'A coupon with code ' + code + ' already exists.', 'CONFLICT');
  });
}

function hListCoupons_(req) {
  requireAdmin_(req);
  return { status: 200, data: listRecords_('Coupons').map(couponOut_).sort(byCreatedDesc_) };
}

function hCreateCoupon_(req) {
  requireAdmin_(req);
  const v = validateCoupon_(req.body);
  const rec = withLock_(function () {
    const table = readTable_('Coupons', true);
    assertCodeFree_(table, v.code, null);
    const now = nowIso_();
    const r = Object.assign({ id: newId_(), usedCount: 0, reservations: [], createdAt: now, updatedAt: now }, v);
    appendRecord_('Coupons', r);
    recordHistory_('coupon', r.id, 'create', 'Created coupon ' + r.code, null, couponOut_(r));
    return r;
  });
  return { status: 201, data: couponOut_(rec) };
}

function hUpdateCoupon_(req) {
  requireAdmin_(req);
  const id = idParam_(req);
  requireBody_(req.body);
  const rec = withLock_(function () {
    const table = readTable_('Coupons', true);
    const row = findRow_(table, id);
    if (!row) throw notFound_('Coupon');
    const merged = Object.assign(couponInputOf_(row.rec), req.body);
    delete merged.usedCount;
    const v = validateCoupon_(merged);
    assertCodeFree_(table, v.code, row.rec.id);
    const before = couponOut_(row.rec);
    const next = updateRow_('Coupons', row, Object.assign({}, v, { updatedAt: nowIso_() }));
    recordHistory_('coupon', id, 'update', 'Updated coupon ' + v.code, before, couponOut_(next));
    return next;
  });
  return { status: 200, data: couponOut_(rec) };
}

function hDeleteCoupon_(req) {
  requireAdmin_(req);
  const id = idParam_(req);
  withLock_(function () {
    const row = findRow_(readTable_('Coupons', true), id);
    if (!row) throw notFound_('Coupon');
    deleteRows_('Coupons', [row.rowNum]);
    recordHistory_('coupon', id, 'delete', 'Deleted coupon ' + normCode_(row.rec.code), couponOut_(row.rec), null);
  });
  return { status: 200, data: { ok: true } };
}

/* --------------------------------------------------------- enquiries ------ */

function enquiryOut_(r) {
  const o = {
    _id: r.id,
    name: str_(r.name),
    phone: str_(r.phone),
    email: str_(r.email),
    message: str_(r.message),
    status: ENQUIRY_STATUSES_.indexOf(r.status) >= 0 ? r.status : 'new',
    createdAt: r.createdAt || '',
  };
  if (r.updatedAt) o.updatedAt = r.updatedAt;
  return o;
}

function validateEnquiry_(body) {
  const issues = [];
  ['name', 'phone', 'email', 'message'].forEach(function (k) {
    if (body[k] !== undefined && body[k] !== null && typeof body[k] !== 'string') issue_(issues, k, k + ' must be text.');
  });
  finish_(issues);
  const get = function (k) { return typeof body[k] === 'string' ? body[k] : ''; };
  const name = cleanLine_(get('name'));
  const phone = get('phone').replace(CONTROL_RE_, '').trim();
  const email = get('email').replace(CONTROL_RE_, '').trim();
  const message = cleanMultiline_(get('message'));
  if (!name) issue_(issues, 'name', 'Please enter your name.');
  else if (name.length > 100) issue_(issues, 'name', 'Your name must be 100 characters or fewer.');
  if (phone) {
    const digits = phone.replace(/\D/g, '').length;
    if (phone.length > 30 || !PHONE_RE_.test(phone) || digits < 7 || digits > 15) {
      issue_(issues, 'phone', 'Enter a phone number with 7 to 15 digits. Only digits, spaces, + - and brackets are allowed.');
    }
  }
  if (email && (email.length > 254 || !EMAIL_RE_.test(email))) issue_(issues, 'email', 'Enter a valid email address, like name@example.com.');
  if (!phone && !email) issue_(issues, 'contact', 'Please give a phone number or an email address so we can reply.');
  if (!message) issue_(issues, 'message', 'Please write your message.');
  else if (message.length > 1000) issue_(issues, 'message', 'Your message must be 1000 characters or fewer.');
  finish_(issues);
  return { name: name, phone: phone, email: email, message: message };
}

const ENQUIRY_THANKS_ = 'Thank you for reaching out! We will get back to you soon.';

function hCreateEnquiry_(req) {
  const body = requireBody_(req.body);
  if (body.website !== undefined && body.website !== null && body.website !== '') {
    // honeypot: pretend it worked, store nothing
    return { status: 200, data: { success: true, message: ENQUIRY_THANKS_ } };
  }
  const v = validateEnquiry_(body);
  const contactKey = rateKey_('enq', (v.email || '').toLowerCase() + '|' + v.phone.replace(/\D/g, ''));
  if (readCounter_(contactKey, ENQUIRY_WINDOW_S_) >= ENQUIRY_MAX_PER_CONTACT_ || readCounter_('enq:all', ENQUIRY_WINDOW_S_) >= ENQUIRY_MAX_GLOBAL_) {
    throw httpError_(429, 'You have sent several messages already. Please wait a few minutes, or message us on WhatsApp.', 'RATE_LIMITED');
  }
  const now = nowIso_();
  const rec = { id: newId_(), createdAt: now, updatedAt: now, status: 'new', name: v.name, phone: v.phone, email: v.email, message: v.message };
  withLock_(function () {
    appendRecord_('Enquiries', rec);
  });
  try {
    bumpCounter_(contactKey, ENQUIRY_WINDOW_S_);
    bumpCounter_('enq:all', ENQUIRY_WINDOW_S_);
  } catch (e) {
    /* ignore */
  }
  sendEnquiryNotification_(rec);
  return { status: 201, data: { success: true, message: ENQUIRY_THANKS_ } };
}

function hListEnquiries_(req) {
  requireAdmin_(req);
  const q = req.query || {};
  const status = qStr_(q, 'status', 20);
  if (status && ENQUIRY_STATUSES_.indexOf(status) < 0) throw httpError_(400, 'Unknown status.', 'VALIDATION', [{ path: 'status', message: 'Unknown status' }]);
  const text = qStr_(q, 'q', 200).toLowerCase();
  const page = qInt_(q, 'page', 1, 1, 100000);
  const limit = qInt_(q, 'limit', 50, 1, 200);
  let items = listRecords_('Enquiries').map(enquiryOut_);
  if (status) items = items.filter(function (e) { return e.status === status; });
  if (text) items = items.filter(function (e) { return (e.name + '\n' + e.email + '\n' + e.phone + '\n' + e.message).toLowerCase().indexOf(text) >= 0; });
  items.sort(byCreatedDesc_);
  return { status: 200, data: paginate_(items, page, limit) };
}

function hUpdateEnquiry_(req) {
  requireAdmin_(req);
  const id = idParam_(req);
  const body = requireBody_(req.body);
  const issues = [];
  const status = vEnum_(issues, body, 'status', ENQUIRY_STATUSES_, { required: true, label: 'Status' });
  finish_(issues);
  const rec = withLock_(function () {
    const row = findRow_(readTable_('Enquiries', true), id);
    if (!row) throw notFound_('Enquiry');
    const before = enquiryOut_(row.rec);
    const next = updateRow_('Enquiries', row, { status: status, updatedAt: nowIso_() });
    recordHistory_('enquiry', id, 'update', 'Marked enquiry from ' + before.name + ' as ' + status, before, enquiryOut_(next));
    return next;
  });
  return { status: 200, data: enquiryOut_(rec) };
}

function hDeleteEnquiry_(req) {
  requireAdmin_(req);
  const id = idParam_(req);
  withLock_(function () {
    const row = findRow_(readTable_('Enquiries', true), id);
    if (!row) throw notFound_('Enquiry');
    deleteRows_('Enquiries', [row.rowNum]);
    recordHistory_('enquiry', id, 'delete', 'Deleted enquiry from ' + str_(row.rec.name), enquiryOut_(row.rec), null);
  });
  return { status: 200, data: { ok: true } };
}

/* ---------------------------------------------------- content history ----- */

function historyOut_(r) {
  const o = {
    _id: r.id,
    entity: r.entity,
    entityId: r.entityId ? r.entityId : null,
    action: r.action,
    summary: str_(r.summary),
    adminEmail: str_(r.adminEmail),
    createdAt: r.createdAt || '',
  };
  if (r.before !== null && r.before !== undefined) o.before = r.before;
  if (r.after !== null && r.after !== undefined) o.after = r.after;
  return o;
}

function hListHistory_(req) {
  requireAdmin_(req);
  const q = req.query || {};
  const entity = qStr_(q, 'entity', 40);
  if (entity && CONTENT_ENTITIES_.indexOf(entity) < 0) throw httpError_(400, 'Unknown entity.', 'VALIDATION', [{ path: 'entity', message: 'Unknown entity' }]);
  const entityId = qStr_(q, 'entityId', 100);
  const page = qInt_(q, 'page', 1, 1, 100000);
  const limit = qInt_(q, 'limit', 20, 1, 100);
  let items = listRecords_('ContentHistory');
  if (entity) items = items.filter(function (h) { return h.entity === entity; });
  if (entityId) items = items.filter(function (h) { return h.entityId === entityId; });
  items.sort(byCreatedDesc_);
  const p = paginate_(items, page, limit);
  p.items = p.items.map(historyOut_);
  return { status: 200, data: p };
}

function hGetHistory_(req) {
  requireAdmin_(req);
  const id = idParam_(req);
  const row = findRow_(readTable_('ContentHistory'), id);
  if (!row) throw notFound_('History entry');
  return { status: 200, data: historyOut_(row.rec) };
}

const HISTORY_TABS_ = { testimonial: 'Testimonials', faq: 'Faqs', blog: 'Blog', instagram: 'Instagram', coupon: 'Coupons', enquiry: 'Enquiries' };

/** Re-apply a history entry's `before` (inside the lock). */
function applyHistoryBefore_(h) {
  const before = h.before;
  if (isObj_(before) && before._omitted) throw httpError_(409, 'This change was too large to keep in history and cannot be restored.', 'CONFLICT');
  const now = nowIso_();
  if (HISTORY_TABS_[h.entity]) {
    const tab = HISTORY_TABS_[h.entity];
    const table = readTable_(tab, true);
    if (isObj_(before) && Array.isArray(before.reorder)) {
      const vals = {};
      before.reorder.forEach(function (x) {
        const row = findRow_(table, x.id);
        if (row) vals[row.rowNum] = typeof x.order === 'number' ? x.order : null;
      });
      writeColumn_(tab, 'order', vals);
      return;
    }
    const row = h.entityId ? findRow_(table, h.entityId) : null;
    if (before === null || before === undefined) {
      if (row) deleteRows_(tab, [row.rowNum]);
      return;
    }
    const rec = recFromApi_(before);
    delete rec.heldCount;
    rec.id = h.entityId || rec.id;
    rec.updatedAt = now;
    if (h.entity === 'coupon') {
      if (row) delete rec.usedCount;
      table.rows.forEach(function (r) {
        if (normCode_(r.rec.code) === normCode_(rec.code) && r.rec.id !== rec.id) throw httpError_(409, 'Another coupon now uses code ' + rec.code + '.', 'CONFLICT');
      });
    }
    if (row) updateRow_(tab, row, rec);
    else appendRecord_(tab, rec);
    return;
  }
  if (before === null || before === undefined) throw httpError_(409, 'Nothing to restore for this entry.', 'CONFLICT');
  switch (h.entity) {
    case 'class-schedule':
      applySchedule_(validateSchedule_(before));
      return;
    case 'pricing':
      applyPricing_(validatePricing_(before));
      return;
    case 'pricing-offer': {
      const b = clone_(before);
      delete b.updatedAt;
      applyOffer_(validateOffer_(b));
      return;
    }
    case 'page-content':
      applyPage_(pageKeyOr404_(h.entityId), validatePageInput_(h.entityId, before));
      return;
    case 'heroes':
      setSetting_('heroes', heroesOut_(before));
      return;
    case 'popup-banner':
      setSetting_('popupBanner', popupOut_(before));
      return;
    default:
      throw httpError_(409, 'This entry cannot be restored.', 'CONFLICT');
  }
}

function hRestoreHistory_(req) {
  requireAdmin_(req);
  const id = idParam_(req);
  withLock_(function () {
    const row = findRow_(readTable_('ContentHistory', true), id);
    if (!row) throw notFound_('History entry');
    const h = row.rec;
    applyHistoryBefore_(h);
    recordHistory_(h.entity, h.entityId || null, 'restore', 'Restored: ' + str_(h.summary).slice(0, 200), h.after, h.before);
  });
  contentChanged_();
  return { status: 200, data: { ok: true } };
}

/* ----------------------------------------------------------- uploads ------ */

function uploadsFolder_() {
  const id = prop_('UPLOADS_FOLDER_ID');
  if (id) {
    try {
      return DriveApp.getFolderById(id);
    } catch (e) {
      /* recreate below */
    }
  }
  const it = DriveApp.getFoldersByName(UPLOAD_FOLDER_NAME_);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(UPLOAD_FOLDER_NAME_);
  try {
    setProp_('UPLOADS_FOLDER_ID', folder.getId());
  } catch (e) {
    /* ignore */
  }
  return folder;
}

function uploadUrl_(fileId) {
  const base = prop_('UPLOADS_URL_BASE') || 'https://lh3.googleusercontent.com/d/';
  return base + fileId;
}

function hUpload_(req) {
  requireAdmin_(req);
  const body = requireBody_(req.body);
  const issues = [];
  let filename = vStr_(issues, body, 'filename', { required: true, max: 200, label: 'File name' });
  const mimeType = vStr_(issues, body, 'mimeType', { required: true, max: 100, label: 'File type' });
  const folder = vEnum_(issues, body, 'folder', UPLOAD_FOLDERS_, { def: 'pages', label: 'Folder' });
  if (typeof body.dataBase64 !== 'string' || !body.dataBase64) issue_(issues, 'dataBase64', 'The file data is missing.');
  finish_(issues);
  const ext = UPLOAD_MIME_TYPES_[String(mimeType).toLowerCase()];
  if (!ext) throw httpError_(400, 'Only JPEG, PNG, WebP, GIF or AVIF images can be uploaded.', 'VALIDATION', [{ path: 'mimeType', message: 'Unsupported file type' }]);
  const b64 = body.dataBase64.replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64)) throw httpError_(400, 'The file data is not valid base64.', 'VALIDATION', [{ path: 'dataBase64', message: 'Invalid base64' }]);
  if (b64.length * 0.75 > UPLOAD_MAX_BYTES_) throw httpError_(413, 'This image is too large (max 7 MB).', 'PAYLOAD_TOO_LARGE');
  let bytes;
  try {
    bytes = Utilities.base64Decode(b64);
  } catch (e) {
    throw httpError_(400, 'The file data is not valid base64.', 'VALIDATION', [{ path: 'dataBase64', message: 'Invalid base64' }]);
  }
  if (!bytes.length) throw httpError_(400, 'The file is empty.', 'VALIDATION', [{ path: 'dataBase64', message: 'Empty file' }]);
  if (!imageMagicOk_(bytes, ext)) throw httpError_(400, 'This file does not look like a ' + ext.toUpperCase() + ' image.', 'VALIDATION', [{ path: 'dataBase64', message: 'Content does not match type' }]);
  filename = filename.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/\.[^.]*$/, '').slice(0, 80) || 'image';
  const name = folder + '-' + istDay_(new Date()).replace(/-/g, '') + '-' + hexId_(6) + '-' + filename + '.' + ext;
  let file;
  try {
    const blob = Utilities.newBlob(bytes, mimeType, name);
    file = uploadsFolder_().createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {
    logEvent_('error', 'upload', 'Drive upload failed', String(e && e.message ? e.message : e));
    throw httpError_(502, 'The image could not be saved to Google Drive. Please try again.', 'UPLOAD_FAILED');
  }
  const fileId = file.getId();
  return { status: 201, data: { url: uploadUrl_(fileId), fileId: fileId, publicId: 'drive:' + fileId, bytes: bytes.length, format: ext } };
}

function imageMagicOk_(b, ext) {
  const u = function (i) { return (b[i] + 256) % 256; };
  if (b.length < 12) return false;
  if (ext === 'jpg') return u(0) === 0xff && u(1) === 0xd8;
  if (ext === 'png') return u(0) === 0x89 && u(1) === 0x50 && u(2) === 0x4e && u(3) === 0x47;
  if (ext === 'gif') return u(0) === 0x47 && u(1) === 0x49 && u(2) === 0x46;
  if (ext === 'webp') return u(0) === 0x52 && u(1) === 0x49 && u(2) === 0x46 && u(3) === 0x46 && u(8) === 0x57 && u(9) === 0x45;
  if (ext === 'avif') return u(4) === 0x66 && u(5) === 0x74 && u(6) === 0x79 && u(7) === 0x70;
  return false;
}

/** Best-effort: move an uploaded Drive file to the bin. Accepts "drive:<id>" or a bare id. */
function trashUpload_(publicId) {
  const m = /^(?:drive:)?([A-Za-z0-9_-]{10,200})$/.exec(String(publicId || ''));
  if (!m || String(publicId).indexOf('/') >= 0) return false;
  if (String(publicId).indexOf('drive:') !== 0) return false;
  try {
    DriveApp.getFileById(m[1]).setTrashed(true);
    return true;
  } catch (e) {
    logEvent_('warn', 'upload', 'Could not delete Drive file', m[1]);
    return false;
  }
}

function hDeleteUpload_(req) {
  requireAdmin_(req);
  const body = requireBody_(req.body);
  const issues = [];
  const publicId = vStr_(issues, body, 'publicId', { required: true, max: 300, label: 'publicId' });
  finish_(issues);
  if (publicId.indexOf('drive:') !== 0) return { status: 200, data: { ok: true } };
  trashUpload_(publicId);
  return { status: 200, data: { ok: true } };
}
