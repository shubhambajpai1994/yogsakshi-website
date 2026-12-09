/* ==========================================================================
 * 12_leads.js: the Meta-ads offer landing page (offer.yogsakshi.com).
 *
 *   GET  /offer/config          public: offer prices, payment mode, Razorpay key, Pixel ID
 *   POST /leads                 public: "call me back" form (+ Meta Lead event)
 *   POST /offer/create-order    public: Razorpay order at the OFFER price (+ InitiateCheckout)
 *   POST /offer/verify          public: verify payment → booking, lead = paid (+ Purchase)
 *   GET  /leads                 admin: list / filter / counts
 *   PATCH /leads/:id            admin: status, notes, value → QualifiedLead / Purchase signals
 *   POST /leads/:id/signal      admin: re-send a Meta signal that failed
 *   DELETE /leads/:id           admin
 *
 * Offer prices live ONLY here (server-side); the website's own prices are untouched.
 * Meta Conversions API: Script Properties META_PIXEL_ID + META_CAPI_TOKEN
 * (+ optional META_TEST_EVENT_CODE). Without them every signal is recorded as "off"
 * and nothing else changes. Browser Pixel events use the same event_id, so Meta
 * counts each event once (deduplication).
 * ========================================================================== */

const OFFER_NAME_ = 'Year-End Reset';
const OFFER_PLANS_ = {
  '1-month': { title: '1 Month', months: 1, paise: 149900 },
  '3-month': { title: '3 Months', months: 3, paise: 399900 },
  '6-month': { title: '6 Months', months: 6, paise: 599900 },
  demo: { title: 'Demo class', months: 0, paise: 29900 },
};
const OFFER_PLAN_IDS_ = ['1-month', '3-month', '6-month', 'demo'];
const OFFER_BATCHES_ = ['6:00 AM', '7:00 AM', '8:30 AM', '6:30 PM'];
const LEAD_STATUSES_ = ['new', 'checkout', 'paid', 'contacted', 'qualified', 'converted', 'lost'];
const LEAD_SOURCES_ = ['callback', 'plan', 'demo'];
const LEAD_MAX_PER_PHONE_ = 6; // per 10 min
const LEAD_MAX_GLOBAL_ = 300; // per 10 min, whole page
const LEAD_WINDOW_S_ = 600;
const LEAD_MERGE_DAYS_ = 30; // same phone within 30 days → same lead row
const LEAD_SITE_MATCH_DAYS_ = 60; // a booking on the main website converts an offer-page lead with the same phone within 60 days
const META_GRAPH_ = 'https://graph.facebook.com/v21.0/';
const META_SIGNALS_ = ['Lead', 'InitiateCheckout', 'Purchase', 'QualifiedLead'];

TABS_.Leads = {
  key: 'id',
  cols: [
    ['id', 's'], ['createdAt', 't'], ['status', 's'], ['source', 's'], ['name', 's'], ['phone', 's'], ['email', 's'],
    ['plan', 's'], ['batch', 's'], ['valuePaise', 'i'], ['orderId', 's'], ['paymentId', 's'], ['bookingId', 's'],
    ['paidAt', 't'], ['utmSource', 's'], ['utmMedium', 's'], ['utmCampaign', 's'], ['utmContent', 's'], ['utmTerm', 's'],
    ['fbclid', 's'], ['fbp', 's'], ['fbc', 's'], ['userAgent', 's'], ['pageUrl', 's'], ['leadEventId', 's'],
    ['signals', 'j'], ['notes', 's'], ['visits', 'i'], ['updatedAt', 't'],
  ],
};
TABS_.Orders.cols.push(['leadId', 's']);
CONTENT_ENTITIES_.push('lead');

/* ---------------------------------------------------------------- helpers -- */

/** Indian mobile → 10 digits, or '' when it isn't one. */
function leadPhone10_(v) {
  let d = String(v === null || v === undefined ? '' : v).replace(/\D/g, '');
  if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  else if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : '';
}

/** Creates the Leads tab on first use, so the page works even before setup() is re-run. */
function leadsReady_() {
  if (getSheet_('Leads', true)) return;
  withLock_(function () {
    if (!getSheet_('Leads', true)) setupTab_(ss_(), 'Leads', []);
  });
}

function leadOut_(r) {
  const sig = isObj_(r.signals) ? r.signals : {};
  const o = {
    _id: r.id,
    status: LEAD_STATUSES_.indexOf(r.status) >= 0 ? r.status : 'new',
    source: str_(r.source) || 'callback',
    name: str_(r.name),
    phone: str_(r.phone),
    email: str_(r.email),
    plan: str_(r.plan),
    planTitle: OFFER_PLANS_[r.plan] ? OFFER_PLANS_[r.plan].title : '',
    batch: str_(r.batch),
    valuePaise: typeof r.valuePaise === 'number' ? r.valuePaise : null,
    orderId: str_(r.orderId),
    paymentId: str_(r.paymentId),
    bookingId: str_(r.bookingId),
    paidAt: r.paidAt || '',
    utm: { source: str_(r.utmSource), medium: str_(r.utmMedium), campaign: str_(r.utmCampaign), content: str_(r.utmContent), term: str_(r.utmTerm) },
    fromMetaAd: !!(r.fbclid || r.fbc || /facebook|instagram|meta|^fb$|^ig$/i.test(str_(r.utmSource))),
    signals: {},
    notes: str_(r.notes),
    visits: typeof r.visits === 'number' ? r.visits : 1,
    createdAt: r.createdAt || '',
    updatedAt: r.updatedAt || '',
  };
  META_SIGNALS_.forEach(function (k) {
    if (isObj_(sig[k])) o.signals[k] = { status: str_(sig[k].status), at: str_(sig[k].at), error: str_(sig[k].error) };
  });
  return o;
}

/** Tracking fields the page sends with every request (all optional, all trimmed). */
function trackingOf_(body) {
  const s = function (k, max) {
    const v = body[k];
    return typeof v === 'string' ? v.replace(CONTROL_RE_, '').trim().slice(0, max) : '';
  };
  const t = {
    utmSource: s('utmSource', 100), utmMedium: s('utmMedium', 100), utmCampaign: s('utmCampaign', 200),
    utmContent: s('utmContent', 200), utmTerm: s('utmTerm', 200), fbclid: s('fbclid', 500), fbp: s('fbp', 200),
    fbc: s('fbc', 600), userAgent: s('userAgent', 400), pageUrl: s('pageUrl', 800),
  };
  if (t.fbp && !/^fb\.\d\.\d+\.\d+$/.test(t.fbp)) t.fbp = '';
  if (t.fbc && !/^fb\.\d\.\d+\.[A-Za-z0-9_\-]+$/.test(t.fbc)) t.fbc = '';
  if (t.pageUrl && !/^https?:\/\//i.test(t.pageUrl)) t.pageUrl = '';
  return t;
}

function eventIdOf_(body, key) {
  const v = body[key];
  return typeof v === 'string' && /^[A-Za-z0-9_.:\-]{6,80}$/.test(v) ? v : '';
}

/**
 * Find this phone's lead (last 30 days) and merge `patch` into it, or create a new one.
 * Tracking fields only fill gaps (the first ad click is kept). Runs inside the lock.
 * → the lead record
 */
function upsertLead_(phone, patch, tracking) {
  leadsReady_();
  return withLock_(function () {
    const table = readTable_('Leads', true);
    const cutoff = Date.now() - LEAD_MERGE_DAYS_ * 86400000;
    let row = null;
    for (let i = table.rows.length - 1; i >= 0; i--) {
      const r = table.rows[i];
      if (leadPhone10_(r.rec.phone) === phone && (ms_(r.rec.createdAt) || 0) >= cutoff) {
        row = r;
        break;
      }
    }
    const now = nowIso_();
    if (!row) {
      const rec = { id: newId_(), createdAt: now, updatedAt: now, status: 'new', phone: phone, visits: 1, signals: {} };
      Object.keys(tracking || {}).forEach(function (k) { rec[k] = tracking[k]; });
      Object.keys(patch).forEach(function (k) { if (patch[k] !== undefined) rec[k] = patch[k]; });
      appendRecord_('Leads', rec);
      rec._isNew = true;
      return rec;
    }
    const upd = { updatedAt: now, visits: (typeof row.rec.visits === 'number' ? row.rec.visits : 1) + 1 };
    Object.keys(tracking || {}).forEach(function (k) {
      if (tracking[k] && !row.rec[k]) upd[k] = tracking[k];
    });
    Object.keys(patch).forEach(function (k) {
      if (patch[k] === undefined) return;
      if (k === 'status') {
        // never move a lead backwards (paid / converted stay; checkout doesn't undo "contacted")
        const rank = { new: 0, checkout: 1, contacted: 2, qualified: 3, paid: 4, converted: 4, lost: -1 };
        const cur = LEAD_STATUSES_.indexOf(row.rec.status) >= 0 ? row.rec.status : 'new';
        if (cur !== 'lost' && rank[patch.status] <= rank[cur]) return;
      }
      if (k === 'email' && !patch.email) return;
      upd[k] = patch[k];
    });
    const next = updateRow_('Leads', row, upd);
    next._isNew = false;
    return next;
  });
}

function setLeadSignal_(leadId, name, result) {
  try {
    tryWithLock_(function () {
      const row = findRowByField_('Leads', 'id', leadId);
      if (!row) return;
      const sig = isObj_(row.rec.signals) ? clone_(row.rec.signals) : {};
      sig[name] = result;
      updateRow_('Leads', row, { signals: sig });
    }, 10000);
  } catch (e) {
    /* signal bookkeeping must never fail a request */
  }
}

function hashed_(v) {
  return v ? sha256Hex_(String(v).trim().toLowerCase()) : '';
}

/* ------------------------------------------------- Meta Conversions API --- */

function metaConfig_() {
  const pixel = prop_('META_PIXEL_ID');
  const token = prop_('META_CAPI_TOKEN');
  return { pixelId: /^\d{5,25}$/.test(pixel) ? pixel : '', token: token, test: prop_('META_TEST_EVENT_CODE') };
}

/**
 * Send one server event. → {status:'sent'|'off'|'error', at, error?}
 * opts: {name, eventId, lead, valuePaise?, plan?, actionSource?}
 */
function sendMetaEvent_(opts) {
  const at = nowIso_();
  const mc = metaConfig_();
  if (!mc.pixelId || !mc.token) return { status: 'off', at: at };
  const lead = opts.lead || {};
  const phone = leadPhone10_(lead.phone);
  const first = String(lead.name || '').trim().split(/\s+/)[0] || '';
  const ud = { country: [hashed_('in')] };
  if (phone) {
    ud.ph = [hashed_('91' + phone)];
    ud.external_id = [hashed_('91' + phone)];
  }
  if (lead.email) ud.em = [hashed_(lead.email)];
  if (first) ud.fn = [hashed_(first)];
  if (lead.fbp) ud.fbp = lead.fbp;
  if (lead.fbc) ud.fbc = lead.fbc;
  if (lead.userAgent) ud.client_user_agent = lead.userAgent;
  const ev = {
    event_name: opts.name,
    event_time: Math.floor(Date.now() / 1000),
    event_id: opts.eventId,
    action_source: opts.actionSource || 'website',
    user_data: ud,
    custom_data: { currency: 'INR', content_category: OFFER_NAME_ + ' offer' },
  };
  if (ev.action_source === 'website') {
    ev.event_source_url = lead.pageUrl || 'https://offer.yogsakshi.com/';
    if (!ud.client_user_agent) ud.client_user_agent = 'Mozilla/5.0';
  } else {
    ev.custom_data.lead_event_source = 'Yog Sakshi Studio portal';
    ev.custom_data.event_source = 'crm';
  }
  if (typeof opts.valuePaise === 'number') ev.custom_data.value = Math.round(opts.valuePaise) / 100;
  if (opts.plan) {
    ev.custom_data.content_ids = [opts.plan];
    ev.custom_data.content_name = OFFER_PLANS_[opts.plan] ? OFFER_PLANS_[opts.plan].title : opts.plan;
    ev.custom_data.content_type = 'product';
  }
  const payload = { data: [ev], access_token: mc.token };
  if (mc.test) payload.test_event_code = mc.test;
  let last = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const resp = UrlFetchApp.fetch(META_GRAPH_ + mc.pixelId + '/events', {
        method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true,
      });
      const code = resp.getResponseCode();
      let j = null;
      try {
        j = JSON.parse(resp.getContentText());
      } catch (e) {
        j = null;
      }
      if (code === 200 && j && j.events_received >= 1) return { status: 'sent', at: at };
      last = 'HTTP ' + code + (j && j.error && j.error.message ? ': ' + String(j.error.message).slice(0, 200) : '');
      if (code < 500 && code !== 429) break;
    } catch (e) {
      last = String(e && e.message ? e.message : e).slice(0, 200);
    }
  }
  logEvent_('warn', 'meta', 'Meta ' + opts.name + ' event not accepted', last);
  return { status: 'error', at: at, error: last };
}

function signalLead_(lead, name, eventId, extra) {
  const o = { name: name, eventId: eventId, lead: lead };
  Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; });
  const res = sendMetaEvent_(o);
  setLeadSignal_(lead.id, name, res);
  return res;
}

/* -------------------------------------------------------------- public ---- */

/* GET /offer/config */
function hOfferConfig_() {
  const pm = paymentMode_();
  const plans = {};
  OFFER_PLAN_IDS_.forEach(function (id) {
    plans[id] = { title: OFFER_PLANS_[id].title, amountPaise: OFFER_PLANS_[id].paise };
  });
  return {
    status: 200,
    data: { offer: OFFER_NAME_, plans: plans, batches: OFFER_BATCHES_, paymentMode: pm.mode, keyId: pm.mode === 'disabled' ? null : pm.keyId, pixelId: metaConfig_().pixelId || null },
  };
}

function leadRateCheck_(phone) {
  const k = rateKey_('lead', phone);
  if (readCounter_(k, LEAD_WINDOW_S_) >= LEAD_MAX_PER_PHONE_ || readCounter_('lead:all', LEAD_WINDOW_S_) >= LEAD_MAX_GLOBAL_) {
    throw httpError_(429, 'You have sent several requests already. Please wait a few minutes, or message us on WhatsApp.', 'RATE_LIMITED');
  }
  try {
    bumpCounter_(k, LEAD_WINDOW_S_);
    bumpCounter_('lead:all', LEAD_WINDOW_S_);
  } catch (e) {
    /* ignore */
  }
}

function leadName_(issues, body) {
  const name = cleanLine_(typeof body.name === 'string' ? body.name : '');
  if (!name) issue_(issues, 'name', 'Please enter your name.');
  else if (name.length > 100) issue_(issues, 'name', 'Your name must be 100 characters or fewer.');
  return name;
}

function leadPhoneField_(issues, body) {
  const phone = leadPhone10_(body.phone);
  if (!phone) issue_(issues, 'phone', 'Please enter a 10-digit mobile number.');
  return phone;
}

/* POST /leads — the "call me back" form. */
function hCreateLead_(req) {
  const body = requireBody_(req.body);
  if (body.website !== undefined && body.website !== null && body.website !== '') {
    return { status: 201, data: { success: true } }; // honeypot
  }
  const issues = [];
  const name = leadName_(issues, body);
  const phone = leadPhoneField_(issues, body);
  const source = vEnum_(issues, body, 'source', LEAD_SOURCES_, { def: 'callback', label: 'Source' }) || 'callback';
  const plan = vEnum_(issues, body, 'plan', OFFER_PLAN_IDS_, { label: 'Plan' });
  const batch = vEnum_(issues, body, 'batch', OFFER_BATCHES_, { label: 'Batch' });
  finish_(issues);
  leadRateCheck_(phone);
  const eventId = eventIdOf_(body, 'eventId') || 'lead_' + hexId_(16);
  const lead = upsertLead_(phone, { name: name, source: source, plan: plan || undefined, batch: batch || undefined, leadEventId: eventId }, trackingOf_(body));
  const first = lead._isNew || !isObj_(lead.signals) || !lead.signals.Lead || lead.signals.Lead.status !== 'sent';
  if (first) signalLead_(lead, 'Lead', eventId, { plan: plan || undefined });
  if (lead._isNew || source === 'callback') sendLeadNotification_(lead, source);
  return { status: 201, data: { success: true, leadId: lead.id, eventId: eventId, counted: first } };
}

function sendLeadNotification_(lead, source) {
  try {
    const rows = [
      ['Name', lead.name], ['Phone', '+91 ' + lead.phone], ['Asked for', source === 'callback' ? 'A call back' : 'Plan / demo'],
      ['Plan', OFFER_PLANS_[lead.plan] ? OFFER_PLANS_[lead.plan].title : ''], ['Batch', lead.batch],
      ['Campaign', [lead.utmCampaign, lead.utmContent].filter(Boolean).join(' · ')], ['Received', istDateTime_(new Date())],
    ];
    sendMail_(
      studioEmail_(),
      'New lead (' + OFFER_NAME_ + ' page): ' + lead.name + ' · +91 ' + lead.phone,
      emailShell_('New lead from the offer page', rows.map(function (l) { return emailRow_(l[0], l[1]); }).join(''), 'Open the portal → Website → Leads to follow up.'),
      rows.map(function (l) { return l[0] + ': ' + (l[1] || ''); }).join('\n'),
    );
  } catch (e) {
    /* never fail the request */
  }
}

/* POST /offer/create-order */
function hOfferCreateOrder_(req) {
  const body = requireBody_(req.body);
  const issues = [];
  const plan = vEnum_(issues, body, 'plan', OFFER_PLAN_IDS_, { required: true, label: 'Plan' });
  const expected = vInt_(issues, body, 'expectedAmountPaise', { required: true, min: 0, max: 10000000, label: 'Expected amount' });
  const name = leadName_(issues, body);
  const phone = leadPhoneField_(issues, body);
  const email = vStr_(issues, body, 'email', { required: true, max: 254, pattern: EMAIL_RE_, label: 'Email', patternMsg: 'Enter a valid email address.' });
  const batch = vEnum_(issues, body, 'batch', OFFER_BATCHES_, { required: true, label: 'Class time' });
  finish_(issues);
  const pm = paymentMode_();
  if (pm.mode === 'disabled') throw paymentsDisabled_();
  const p = OFFER_PLANS_[plan];
  if (expected !== p.paise) throw httpError_(409, 'Prices have been updated, please refresh the page.', 'PRICE_CHANGED', { amountPaise: p.paise });
  leadRateCheck_(phone);
  const lead = upsertLead_(phone, { name: name, email: email, plan: plan, batch: batch, source: plan === 'demo' ? 'demo' : 'plan', status: 'checkout', valuePaise: p.paise }, trackingOf_(body));
  const receipt = newReceipt_();
  const id = createProviderOrder_(pm, p.paise, receipt, { plan: plan, coupon: '', kind: 'offer', offer: OFFER_NAME_, lead: lead.id });
  const now = nowIso_();
  const order = {
    id: id, createdAt: now, updatedAt: now, status: 'created', receipt: receipt, kind: 'offer', plan: plan,
    planTitle: OFFER_NAME_ + ' · ' + p.title, months: p.months, extraMonths: 0, couponCode: '', basePaise: p.paise, discountPaise: 0,
    amountPaise: p.paise, currency: 'INR', mock: pm.mode === 'mock', couponCounted: false, leadId: lead.id,
    intake: {
      name: name, email: email, whatsapp: '+91 ' + phone, batch: batch, yogaType: YOGA_TYPE_, agreeTerms: true,
      message: OFFER_NAME_ + ' offer page' + (plan === 'demo' ? ' (demo class)' : ''),
    },
  };
  withLock_(function () {
    appendRecord_('Orders', order);
    const row = findRowByField_('Leads', 'id', lead.id);
    if (row) updateRow_('Leads', row, { orderId: id, updatedAt: now });
  });
  const icId = eventIdOf_(body, 'eventId');
  if (icId) signalLead_(lead, 'InitiateCheckout', icId, { valuePaise: p.paise, plan: plan });
  const out = orderResponse_(pm, order);
  out.leadId = lead.id;
  out.prefill = { name: name, email: email, contact: '+91' + phone };
  out.offer = OFFER_NAME_;
  return { status: 201, data: out };
}

/** After an offer order is paid (checkout or the reconcile job): lead → paid + Purchase signal. */
function offerAfterPaid_(order, booking) {
  try {
    const leadId = order.leadId;
    if (!leadId) return;
    leadsReady_();
    const lead = withLock_(function () {
      const row = findRowByField_('Leads', 'id', leadId);
      if (!row) return null;
      return updateRow_('Leads', row, {
        status: 'paid', paymentId: booking.razorpayPaymentId, bookingId: booking.id, paidAt: booking.createdAt || nowIso_(),
        valuePaise: booking.amountPaise, plan: order.plan, updatedAt: nowIso_(),
      });
    });
    if (!lead || booking.mock) return;
    const sig = isObj_(lead.signals) ? lead.signals : {};
    if (sig.Purchase && sig.Purchase.status === 'sent') return;
    signalLead_(lead, 'Purchase', 'pur_' + booking.razorpayPaymentId, { valuePaise: booking.amountPaise, plan: order.plan });
  } catch (e) {
    logEvent_('error', 'leads', 'Could not update the lead after payment', String(e && e.message ? e.message : e));
  }
}

/**
 * After a booking on the MAIN WEBSITE (not the offer page): if its phone matches an offer-page
 * lead, mark the lead "joined" and send Meta a Purchase automatically — so ad leads who end up
 * booking on yogsakshi.com count as a success with no manual step. The lead's own first-click
 * data (fbc / fbp / campaign) is already stored, so Meta can still attribute it to the ad.
 * Never fires for test bookings, and never twice for the same person.
 */
function leadAfterSiteBooking_(booking) {
  try {
    if (!booking || booking.mock) return;
    if (!getSheet_('Leads', true)) return; // offer page / leads never set up
    const phone = leadPhone10_(booking.whatsapp);
    if (!phone) return;
    const lead = withLock_(function () {
      const table = readTable_('Leads', true);
      const cutoff = Date.now() - LEAD_SITE_MATCH_DAYS_ * 86400000;
      let row = null;
      for (let i = table.rows.length - 1; i >= 0; i--) {
        const r = table.rows[i];
        if (leadPhone10_(r.rec.phone) === phone && (ms_(r.rec.createdAt) || 0) >= cutoff) {
          row = r;
          break;
        }
      }
      if (!row) return null;
      const sig = isObj_(row.rec.signals) ? row.rec.signals : {};
      if (sig.Purchase && sig.Purchase.status === 'sent') return null; // already counted (offer-page pay or earlier)
      return updateRow_('Leads', row, {
        status: 'converted', paymentId: booking.razorpayPaymentId, bookingId: booking.id,
        paidAt: booking.createdAt || nowIso_(), valuePaise: booking.amountPaise,
        plan: row.rec.plan || (PLAN_IDS_.indexOf(booking.plan) >= 0 ? booking.plan : '') || '', updatedAt: nowIso_(),
      });
    });
    if (!lead) return;
    signalLead_(lead, 'Purchase', 'pur_' + booking.razorpayPaymentId, { valuePaise: booking.amountPaise, plan: lead.plan || undefined });
    logEvent_('info', 'leads', 'Offer-page lead booked on the website → marked joined + Meta Purchase', { leadId: lead.id });
  } catch (e) {
    logEvent_('error', 'leads', 'Could not convert a lead after a website booking', String(e && e.message ? e.message : e));
  }
}

/* POST /offer/verify */
function hOfferVerify_(req) {
  const body = requireBody_(req.body);
  const issues = [];
  const orderId = vStr_(issues, body, 'razorpay_order_id', { required: true, max: 80, label: 'razorpay_order_id' });
  const paymentId = vStr_(issues, body, 'razorpay_payment_id', { required: true, max: 80, label: 'razorpay_payment_id' });
  const signature = vStr_(issues, body, 'razorpay_signature', { required: true, max: 200, label: 'razorpay_signature' });
  finish_(issues);
  if (!ORDER_ID_RE_.test(orderId) || !PAY_ID_RE_.test(paymentId) || !/^[a-f0-9]{64}$/i.test(signature)) {
    throw httpError_(400, 'The payment signature is not valid.', 'SIGNATURE_INVALID');
  }
  const pm = paymentMode_();
  const isMockOrder = orderId.indexOf('order_mock_') === 0;
  if (pm.mode === 'disabled' && !isMockOrder) throw paymentsDisabled_();
  if (isMockOrder !== (pm.mode === 'mock')) throw httpError_(400, 'The payment signature is not valid.', 'SIGNATURE_INVALID');
  if (!safeEqual_(hmacHex_(orderId + '|' + paymentId, signingSecret_(pm)), signature.toLowerCase())) {
    throw httpError_(400, 'The payment signature is not valid.', 'SIGNATURE_INVALID');
  }
  const orow = findRowByField_('Orders', 'id', orderId);
  if (!orow) throw httpError_(404, 'We could not find this payment order.', 'ORDER_NOT_FOUND');
  const order = orow.rec;
  if (order.kind !== 'offer') throw httpError_(409, 'This payment was made on a different page.', 'CONFLICT');
  const dup = findRowByField_('Bookings', 'razorpayPaymentId', paymentId);
  if (!dup && pm.mode !== 'mock') verifyProviderPayment_(paymentId, order);
  const res = dup ? { booking: dup.rec, duplicate: true } : finalizeBooking_(orderId, paymentId, order.intake || {}, 'offer-page');
  if (!res.duplicate) {
    sendBookingEmails_(res.booking);
    offerAfterPaid_(order, res.booking);
  }
  const b = res.booking;
  return {
    status: res.duplicate ? 200 : 201,
    data: {
      success: true, receipt: b.receipt, amountPaise: b.amountPaise, paymentId: b.razorpayPaymentId, plan: order.plan,
      planTitle: OFFER_PLANS_[order.plan] ? OFFER_PLANS_[order.plan].title : '', batch: b.batch, purchaseEventId: 'pur_' + b.razorpayPaymentId,
      duplicate: res.duplicate || undefined,
    },
  };
}

/* --------------------------------------------------------------- admin ---- */

/* GET /leads?status=&q=&page=&limit= */
function hListLeads_(req) {
  requireAdmin_(req);
  leadsReady_();
  const q = req.query || {};
  const status = qStr_(q, 'status', 20);
  if (status && LEAD_STATUSES_.indexOf(status) < 0) throw httpError_(400, 'Unknown status.', 'VALIDATION', [{ path: 'status', message: 'Unknown status' }]);
  const text = qStr_(q, 'q', 200).toLowerCase();
  const page = qInt_(q, 'page', 1, 1, 100000);
  const limit = qInt_(q, 'limit', 50, 1, 200);
  const all = listRecords_('Leads').map(leadOut_);
  const counts = { all: all.length };
  LEAD_STATUSES_.forEach(function (s) { counts[s] = 0; });
  all.forEach(function (l) { counts[l.status]++; });
  let items = all;
  if (status) items = items.filter(function (l) { return l.status === status; });
  if (text) items = items.filter(function (l) { return (l.name + '\n' + l.phone + '\n' + l.email + '\n' + l.notes + '\n' + l.utm.campaign + '\n' + l.utm.content).toLowerCase().indexOf(text) >= 0; });
  items.sort(byCreatedDesc_);
  const out = paginate_(items, page, limit);
  out.counts = counts;
  const mc = metaConfig_();
  out.meta = { connected: !!(mc.pixelId && mc.token), testMode: !!mc.test };
  return { status: 200, data: out };
}

/* PATCH /leads/:id {status?, notes?, valuePaise?} */
function hUpdateLead_(req) {
  requireAdmin_(req);
  leadsReady_();
  const id = idParam_(req);
  const body = requireBody_(req.body);
  const issues = [];
  const status = vEnum_(issues, body, 'status', LEAD_STATUSES_, { label: 'Status' });
  const notes = body.notes === undefined ? undefined : vStr_(issues, body, 'notes', { max: 2000, multiline: true, def: '', label: 'Notes' });
  const value = vInt_(issues, body, 'valuePaise', { min: 0, max: 10000000, label: 'Amount' });
  finish_(issues);
  if (status === undefined && notes === undefined && value === undefined) throw httpError_(400, 'Nothing to change.', 'VALIDATION');
  const res = withLock_(function () {
    const row = findRow_(readTable_('Leads', true), id);
    if (!row) throw notFound_('Lead');
    const before = leadOut_(row.rec);
    const patch = { updatedAt: nowIso_() };
    if (status !== undefined) patch.status = status;
    if (notes !== undefined) patch.notes = notes;
    if (value !== undefined) patch.valuePaise = value;
    const next = updateRow_('Leads', row, patch);
    if (status !== undefined && status !== before.status) {
      recordHistory_('lead', id, 'update', 'Marked lead ' + before.name + ' as ' + status, before, leadOut_(next));
    }
    return { before: before, next: next };
  });
  let lead = res.next;
  const sig = isObj_(lead.signals) ? lead.signals : {};
  if (status === 'qualified' && res.before.status !== 'qualified' && !(sig.QualifiedLead && sig.QualifiedLead.status === 'sent')) {
    signalLead_(lead, 'QualifiedLead', 'ql_' + lead.id, { plan: lead.plan || undefined });
  }
  if (status === 'converted' && !(sig.Purchase && sig.Purchase.status === 'sent')) {
    const v = typeof lead.valuePaise === 'number' && lead.valuePaise > 0 ? lead.valuePaise : OFFER_PLANS_[lead.plan] ? OFFER_PLANS_[lead.plan].paise : null;
    signalLead_(lead, 'Purchase', 'cv_' + lead.id, { valuePaise: v === null ? undefined : v, plan: lead.plan || undefined });
  }
  lead = findRowByField_('Leads', 'id', id).rec;
  return { status: 200, data: leadOut_(lead) };
}

/* POST /leads/:id/signal {event} — re-send a signal (after fixing the Meta settings). */
function hResendLeadSignal_(req) {
  requireAdmin_(req);
  leadsReady_();
  const id = idParam_(req);
  const body = requireBody_(req.body);
  const issues = [];
  const name = vEnum_(issues, body, 'event', ['Lead', 'QualifiedLead', 'Purchase'], { required: true, label: 'Event' });
  finish_(issues);
  const row = findRowByField_('Leads', 'id', id);
  if (!row) throw notFound_('Lead');
  const lead = row.rec;
  const sig = isObj_(lead.signals) ? lead.signals : {};
  if (sig[name] && sig[name].status === 'sent') throw httpError_(409, 'Meta already received this signal.', 'CONFLICT');
  if (name === 'QualifiedLead' && ['qualified', 'paid', 'converted'].indexOf(lead.status) < 0) throw httpError_(409, 'Mark the lead as qualified first.', 'CONFLICT');
  if (name === 'Purchase' && ['paid', 'converted'].indexOf(lead.status) < 0) throw httpError_(409, 'Mark the lead as joined first.', 'CONFLICT');
  const ids = { Lead: lead.leadEventId || 'lead_' + lead.id, QualifiedLead: 'ql_' + lead.id, Purchase: lead.paymentId ? 'pur_' + lead.paymentId : 'cv_' + lead.id };
  const v = typeof lead.valuePaise === 'number' ? lead.valuePaise : undefined;
  const r = signalLead_(lead, name, ids[name], { valuePaise: name === 'Purchase' ? v : undefined, plan: lead.plan || undefined });
  if (r.status === 'off') throw httpError_(503, 'Meta is not connected yet. Add META_PIXEL_ID and META_CAPI_TOKEN in Script Properties.', 'SETUP_REQUIRED');
  return { status: 200, data: leadOut_(findRowByField_('Leads', 'id', id).rec) };
}

/* DELETE /leads/:id */
function hDeleteLead_(req) {
  requireAdmin_(req);
  leadsReady_();
  const id = idParam_(req);
  withLock_(function () {
    const row = findRow_(readTable_('Leads', true), id);
    if (!row) throw notFound_('Lead');
    deleteRows_('Leads', [row.rowNum]);
    recordHistory_('lead', id, 'delete', 'Deleted lead ' + str_(row.rec.name), leadOut_(row.rec), null);
  });
  return { status: 200, data: { ok: true } };
}

/* Routes (static paths first, as in ROUTES_). */
ROUTES_.push(
  ['GET', '/offer/config', hOfferConfig_],
  ['POST', '/offer/create-order', hOfferCreateOrder_],
  ['POST', '/offer/verify', hOfferVerify_],
  ['POST', '/leads', hCreateLead_],
  ['GET', '/leads', hListLeads_],
  ['PATCH', '/leads/:id', hUpdateLead_],
  ['DELETE', '/leads/:id', hDeleteLead_],
  ['POST', '/leads/:id/signal', hResendLeadSignal_],
);
