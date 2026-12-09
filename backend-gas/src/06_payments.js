/* ==========================================================================
 * 06_payments.js: payment mode, coupons, Razorpay orders, booking
 * verification (signature + payment fetch + capture), reconcile trigger.
 * ========================================================================== */

function isPlaceholderKey_(v) {
  return !v || /^rzp_(test|live)_x+$/i.test(v) || /^x+$/i.test(v) || /^(changeme|todo|placeholder)$/i.test(v);
}

/** → {mode: 'live'|'test'|'mock'|'disabled', keyId, secret} */
function paymentMode_() {
  if (EXEC_.pm) return EXEC_.pm;
  const keyId = prop_('RAZORPAY_KEY_ID');
  const secret = prop_('RAZORPAY_KEY_SECRET');
  let pm;
  if (!isPlaceholderKey_(keyId) && !isPlaceholderKey_(secret) && /^rzp_(test|live)_[A-Za-z0-9]+$/.test(keyId)) {
    pm = { mode: keyId.indexOf('rzp_live_') === 0 ? 'live' : 'test', keyId: keyId, secret: secret };
  } else if (/^true$/i.test(prop_('ALLOW_MOCK_PAYMENTS'))) {
    pm = { mode: 'mock', keyId: 'rzp_test_mock', secret: null };
  } else {
    pm = { mode: 'disabled', keyId: '', secret: '' };
  }
  EXEC_.pm = pm;
  return pm;
}

function mockSecret_() {
  let s = prop_('MOCK_PAYMENT_SECRET');
  if (s) return s;
  s = withLock_(function () {
    EXEC_.props = null; // re-read: another execution may have just created it
    let v = prop_('MOCK_PAYMENT_SECRET');
    if (!v) {
      v = hexId_(48);
      setProp_('MOCK_PAYMENT_SECRET', v);
    }
    return v;
  });
  return s;
}

function signingSecret_(pm) {
  return pm.mode === 'mock' ? mockSecret_() : pm.secret;
}

function paymentsDisabled_() {
  return httpError_(503, 'Online payments are being set up. Please message us on WhatsApp to book.', 'PAYMENTS_DISABLED');
}

/* GET /payment/config */
function hPaymentConfig_() {
  const pm = paymentMode_();
  const data = { mode: pm.mode, keyId: pm.mode === 'live' || pm.mode === 'test' ? pm.keyId : '', agreedMinPaise: AGREED_MIN_PAISE_ };
  if (pm.mode === 'disabled') data.enabled = false;
  else data.enabled = true;
  return { status: 200, data: data };
}

/* ------------------------------------------------------------ coupons ----- */

function activeReservations_(rec, nowMs) {
  const list = Array.isArray(rec && rec.reservations) ? rec.reservations : [];
  return list.filter(function (x) { return isObj_(x) && typeof x.until === 'number' && x.until > nowMs && typeof x.orderId === 'string'; });
}

function findCouponRow_(table, code) {
  for (let i = 0; i < table.rows.length; i++) if (normCode_(table.rows[i].rec.code) === code) return table.rows[i];
  return null;
}

function couponLabel_(rec) {
  return rec.type === 'percent' ? rec.value + '% off' : formatInr_(rec.value) + ' off';
}

/**
 * Is `rec` usable for `planId` at `pricePaise` right now?
 * Limited coupons count paid uses AND short holds by unpaid orders (so maxUses can
 * never be exceeded by people paying at the same time).
 */
function evaluateCoupon_(rec, planId, pricePaise, nowMs, ownOrderId) {
  const bad = function (m) { return { ok: false, message: m, discountPaise: 0 }; };
  if (!rec) return bad('This coupon code is not valid.');
  if (rec.active !== true) return bad('This coupon is no longer active.');
  const s = ms_(rec.startsAt);
  const e = ms_(rec.expiresAt);
  if (s !== null && nowMs < s) return bad('This coupon is not active yet.');
  if (e !== null && nowMs >= e) return bad('This coupon has expired.');
  const applies = (rec.appliesTo || []).filter(function (p) { return PLAN_IDS_.indexOf(p) >= 0; });
  if (applies.length && applies.indexOf(planId) < 0) return bad('This coupon is not valid for the selected plan.');
  if (typeof rec.maxUses === 'number' && rec.maxUses > 0) {
    const held = activeReservations_(rec, nowMs).filter(function (x) { return x.orderId !== ownOrderId; }).length;
    if ((rec.usedCount || 0) + held >= rec.maxUses) return bad('This coupon has been fully used.');
  }
  let discount = rec.type === 'percent' ? Math.floor((pricePaise * rec.value) / 100) : rec.value;
  discount = Math.max(0, Math.min(discount, pricePaise - MIN_ORDER_PAISE_));
  return { ok: true, message: 'Coupon applied', discountPaise: discount, label: couponLabel_(rec) };
}

/* POST /payment/check-coupon */
function hCheckCoupon_(req) {
  const body = requireBody_(req.body);
  const issues = [];
  const rawCode = vStr_(issues, body, 'code', { required: true, max: 40, label: 'Coupon code' });
  const plan = vEnum_(issues, body, 'plan', PLAN_IDS_, { required: true, label: 'Plan' });
  finish_(issues);
  const code = normCode_(rawCode);
  const price = planOf_(snapshot_(), plan).amountPaise;
  let ev;
  if (!COUPON_CODE_RE_.test(code)) ev = { ok: false, message: 'This coupon code is not valid.' };
  else {
    const row = findCouponRow_(readTable_('Coupons', true), code);
    ev = evaluateCoupon_(row ? row.rec : null, plan, price, Date.now(), null);
  }
  if (!ev.ok) return { status: 200, data: { valid: false, message: ev.message, discountPaise: 0, finalPaise: price, pricePaise: price, code: code } };
  return {
    status: 200,
    data: { valid: true, message: ev.message, code: code, label: ev.label, pricePaise: price, discountPaise: ev.discountPaise, finalPaise: price - ev.discountPaise },
  };
}

/* ------------------------------------------------------------ orders ------ */

function planOf_(snap, planId) {
  for (let i = 0; i < snap.pricing.plans.length; i++) if (snap.pricing.plans[i].planId === planId) return snap.pricing.plans[i];
  throw httpError_(400, 'Unknown plan.', 'VALIDATION', [{ path: 'plan', message: 'Unknown plan' }]);
}

function offerExtraMonths_(snap, planId) {
  if (!offerLive_(snap.offer)) return 0;
  if (planId === null) return snap.offer.agreedExtraMonths || 0;
  for (let i = 0; i < snap.offer.plans.length; i++) if (snap.offer.plans[i].planId === planId) return snap.offer.plans[i].extraMonths || 0;
  return 0;
}

function newReceipt_() {
  return 'YS-' + istDay_(new Date()).replace(/-/g, '') + '-' + randomCode_(6);
}

/** Razorpay REST call with 3 tries + backoff on network errors / 5xx / 429. */
function rzpRequest_(method, path, payload) {
  const pm = paymentMode_();
  const auth = 'Basic ' + Utilities.base64Encode(pm.keyId + ':' + pm.secret);
  let lastErr = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) Utilities.sleep(400 * Math.pow(2, attempt - 1));
    try {
      const params = { method: method, headers: { Authorization: auth }, muteHttpExceptions: true, contentType: 'application/json' };
      if (payload !== undefined) params.payload = JSON.stringify(payload);
      const resp = UrlFetchApp.fetch(RAZORPAY_API_ + path, params);
      const code = resp.getResponseCode();
      let json = null;
      try {
        json = JSON.parse(resp.getContentText());
      } catch (e) {
        json = null;
      }
      if (code >= 500 || code === 429) {
        lastErr = 'HTTP ' + code;
        continue;
      }
      return { code: code, json: json || {} };
    } catch (e) {
      lastErr = String(e && e.message ? e.message : e);
    }
  }
  logEvent_('error', 'razorpay', 'Razorpay unreachable: ' + method.toUpperCase() + ' ' + path, lastErr);
  throw httpError_(502, 'The payment service is not responding. Please try again in a minute.', 'PAYMENT_PROVIDER_ERROR');
}

function createProviderOrder_(pm, amountPaise, receipt, notes) {
  if (pm.mode === 'mock') return 'order_mock_' + hexId_(14);
  const res = rzpRequest_('post', '/orders', { amount: amountPaise, currency: 'INR', receipt: receipt, notes: notes });
  if (res.code !== 200 || typeof res.json.id !== 'string' || res.json.amount !== amountPaise) {
    logEvent_('error', 'razorpay', 'Order creation failed (HTTP ' + res.code + ')', res.json && res.json.error ? res.json.error : res.json);
    throw httpError_(502, 'We could not start the payment. Please try again in a minute.', 'PAYMENT_PROVIDER_ERROR');
  }
  return res.json.id;
}

function orderResponse_(pm, o) {
  const out = {
    id: o.id,
    amount: o.amountPaise,
    currency: 'INR',
    keyId: pm.keyId,
    receipt: o.receipt,
    mock: pm.mode === 'mock',
    plan: o.kind === 'plan' ? o.plan : undefined,
    planTitle: o.planTitle,
    extraMonths: o.extraMonths,
    basePaise: o.basePaise,
    discountPaise: o.discountPaise,
    couponCode: o.couponCode || null,
  };
  if (out.plan === undefined) delete out.plan;
  if (pm.mode === 'mock') {
    out.mockPaymentId = 'pay_mock_' + hexId_(14);
    out.mockSignature = hmacHex_(o.id + '|' + out.mockPaymentId, mockSecret_());
  }
  return out;
}

/** Optional intake on create-order (lets the reconcile job finish a booking if the browser closes). */
function optionalIntake_(v) {
  if (!isObj_(v)) return null;
  try {
    return validateIntake_(v);
  } catch (e) {
    return null;
  }
}

/** Save the order; for limited coupons also place a hold (inside one lock). */
function saveOrder_(order, couponCode) {
  withLock_(function () {
    if (couponCode) {
      const table = readTable_('Coupons', true);
      const row = findCouponRow_(table, couponCode);
      const now = Date.now();
      const ev = evaluateCoupon_(row ? row.rec : null, order.plan, order.basePaise, now, order.id);
      if (!ev.ok) throw httpError_(400, ev.message, 'COUPON_INVALID');
      if (ev.discountPaise !== order.discountPaise) throw httpError_(409, 'Prices have been updated, please refresh the page.', 'PRICE_CHANGED', { amountPaise: order.basePaise - ev.discountPaise, extraMonths: order.extraMonths });
      if (typeof row.rec.maxUses === 'number' && row.rec.maxUses > 0) {
        const holds = activeReservations_(row.rec, now);
        holds.push({ orderId: order.id, until: now + COUPON_HOLD_MS_ });
        updateRow_('Coupons', row, { reservations: holds.slice(-500) });
      }
    }
    appendRecord_('Orders', order);
  });
}

/* POST /payment/create-order */
function hCreateOrder_(req) {
  const body = requireBody_(req.body);
  const issues = [];
  const plan = vEnum_(issues, body, 'plan', PLAN_IDS_, { required: true, label: 'Plan' });
  const expected = vInt_(issues, body, 'expectedAmountPaise', { required: true, min: 0, max: AGREED_MAX_PAISE_ * 10, label: 'Expected amount' });
  const rawCode = vStr_(issues, body, 'couponCode', { max: 40, def: '', label: 'Coupon code' });
  const expectedExtra = vInt_(issues, body, 'expectedExtraMonths', { min: 0, max: 36, label: 'Expected bonus months' });
  finish_(issues);
  const pm = paymentMode_();
  if (pm.mode === 'disabled') throw paymentsDisabled_();
  const snap = snapshot_();
  const p = planOf_(snap, plan);
  const extraMonths = offerExtraMonths_(snap, plan);
  let discount = 0;
  const code = normCode_(rawCode);
  if (code) {
    const row = COUPON_CODE_RE_.test(code) ? findCouponRow_(readTable_('Coupons', true), code) : null;
    const ev = evaluateCoupon_(row ? row.rec : null, plan, p.amountPaise, Date.now(), null);
    if (!ev.ok) throw httpError_(400, ev.message, 'COUPON_INVALID');
    discount = ev.discountPaise;
  }
  const amount = p.amountPaise - discount;
  if (amount !== expected || (expectedExtra !== undefined && expectedExtra !== extraMonths)) {
    throw httpError_(409, 'Prices have been updated, please refresh the page.', 'PRICE_CHANGED', { amountPaise: amount, extraMonths: extraMonths });
  }
  const receipt = newReceipt_();
  const id = createProviderOrder_(pm, amount, receipt, { plan: plan, coupon: code || '', kind: 'plan' });
  const now = nowIso_();
  const order = {
    id: id, createdAt: now, updatedAt: now, status: 'created', receipt: receipt, kind: 'plan', plan: plan, planTitle: p.title,
    months: p.months, extraMonths: extraMonths, couponCode: code || '', basePaise: p.amountPaise, discountPaise: discount,
    amountPaise: amount, currency: 'INR', mock: pm.mode === 'mock', couponCounted: false, intake: optionalIntake_(body.intake),
  };
  saveOrder_(order, code);
  return { status: 201, data: orderResponse_(pm, order) };
}

/* POST /payment/create-agreed-order */
function hCreateAgreedOrder_(req) {
  const body = requireBody_(req.body);
  const issues = [];
  const amount = vInt_(issues, body, 'amountPaise', { required: true, max: AGREED_MAX_PAISE_, label: 'Amount' });
  const expectedExtra = vInt_(issues, body, 'expectedExtraMonths', { min: 0, max: 36, label: 'Expected bonus months' });
  finish_(issues);
  if (amount < AGREED_MIN_PAISE_) throw httpError_(400, 'The minimum amount is ' + formatInr_(AGREED_MIN_PAISE_) + '.', 'AMOUNT_TOO_LOW');
  const pm = paymentMode_();
  if (pm.mode === 'disabled') throw paymentsDisabled_();
  const extraMonths = offerExtraMonths_(snapshot_(), null);
  if (expectedExtra !== undefined && expectedExtra !== extraMonths) {
    throw httpError_(409, 'The offer has changed, please refresh the page.', 'PRICE_CHANGED', { amountPaise: amount, extraMonths: extraMonths });
  }
  const receipt = newReceipt_();
  const id = createProviderOrder_(pm, amount, receipt, { plan: 'agreed', coupon: '', kind: 'agreed' });
  const now = nowIso_();
  const order = {
    id: id, createdAt: now, updatedAt: now, status: 'created', receipt: receipt, kind: 'agreed', plan: '', planTitle: 'Agreed amount',
    months: null, extraMonths: extraMonths, couponCode: '', basePaise: amount, discountPaise: 0, amountPaise: amount, currency: 'INR',
    mock: pm.mode === 'mock', couponCounted: false, intake: optionalIntake_(body.intake),
  };
  saveOrder_(order, '');
  return { status: 201, data: orderResponse_(pm, order) };
}

/* ------------------------------------------------------------ intake ------ */

function vNumberish_(issues, src, key, opts) {
  const v = src[key];
  if (typeof v === 'string' && /^\s*\d{1,4}(\.\d{1,2})?\s*$/.test(v)) {
    const copy = {};
    copy[key] = Number(v);
    return opts.int ? vInt_(issues, copy, key, opts) : vNum_(issues, copy, key, opts);
  }
  return opts.int ? vInt_(issues, src, key, opts) : vNum_(issues, src, key, opts);
}

function vOptionList_(issues, src, key, options, label) {
  const v = src[key];
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.length > options.length) {
    issue_(issues, key, label + ' must be a list of options.');
    return [];
  }
  const out = [];
  v.forEach(function (x, i) {
    if (typeof x !== 'string' || options.indexOf(x) < 0) issue_(issues, key + '.' + i, 'Unknown option "' + String(x).slice(0, 40) + '".');
    else if (out.indexOf(x) < 0) out.push(x);
  });
  if (out.indexOf('No') >= 0 && out.length > 1) return out.filter(function (x) { return x !== 'No'; });
  return out;
}

/** Booking form fields (shared by /bookings and /bookings/agreed). */
function validateIntake_(body) {
  const issues = [];
  const out = {
    name: vStr_(issues, body, 'name', { required: true, max: 100, label: 'Name' }),
    age: vNumberish_(issues, body, 'age', { required: true, int: true, min: 1, max: 120, label: 'Age' }),
    weightKg: vNumberish_(issues, body, 'weightKg', { min: 1, max: 500, nullable: true, label: 'Weight' }),
    gender: vEnum_(issues, body, 'gender', GENDERS_, { required: true, label: 'Gender' }),
    whatsapp: vStr_(issues, body, 'whatsapp', { required: true, max: 30, pattern: PHONE_RE_, label: 'WhatsApp number', patternMsg: 'Enter a valid WhatsApp number.' }),
    instagram: vStr_(issues, body, 'instagram', { max: 100, def: '', label: 'Instagram username' }),
    email: vStr_(issues, body, 'email', { required: true, max: 254, pattern: EMAIL_RE_, label: 'Email', patternMsg: 'Enter a valid email address.' }),
    cityState: vStr_(issues, body, 'cityState', { required: true, max: 120, label: 'City / State' }),
    yogaType: vStr_(issues, body, 'yogaType', { max: 60, def: YOGA_TYPE_, label: 'Yoga type' }) || YOGA_TYPE_,
    batch: vStr_(issues, body, 'batch', { required: true, max: 30, label: 'Batch' }),
    joiningDate: vStr_(issues, body, 'joiningDate', { required: true, max: 10, label: 'Joining date' }),
    practicedBefore: vEnum_(issues, body, 'practicedBefore', YES_NO_, { required: true, label: 'Practised before' }),
    suryaNamaskar: vEnum_(issues, body, 'suryaNamaskar', SURYA_ANSWERS_, { required: true, label: 'Surya Namaskar' }),
    metabolic: vOptionList_(issues, body, 'metabolic', METABOLIC_OPTIONS_, 'Metabolic conditions'),
    endocrine: vOptionList_(issues, body, 'endocrine', ENDOCRINE_OPTIONS_, 'Endocrine conditions'),
    otherHealth: vStr_(issues, body, 'otherHealth', { max: 1000, multiline: true, def: '', label: 'Other health details' }),
    message: vStr_(issues, body, 'message', { max: 2000, multiline: true, def: '', label: 'Message' }),
    agreeTerms: body.agreeTerms === true,
  };
  if (out.whatsapp) {
    const digits = out.whatsapp.replace(/\D/g, '').length;
    if (digits < 7 || digits > 15) issue_(issues, 'whatsapp', 'Enter a valid WhatsApp number.');
  }
  if (out.joiningDate) {
    const start = istDayStartMs_(out.joiningDate);
    const today = istDayStartMs_(istDay_(new Date()));
    if (start === null) issue_(issues, 'joiningDate', 'Joining date must be a valid date (YYYY-MM-DD).');
    else if (start < today - 7 * 86400000 || start > today + 400 * 86400000) issue_(issues, 'joiningDate', 'Please choose a joining date from today onwards.');
  }
  if (body.agreeTerms !== true) issue_(issues, 'agreeTerms', 'Please accept the terms and conditions.');
  if (out.weightKg === undefined) out.weightKg = null;
  finish_(issues);
  return out;
}

const PAY_ID_RE_ = /^pay_[A-Za-z0-9_]{6,60}$/;
const ORDER_ID_RE_ = /^order_[A-Za-z0-9_]{6,60}$/;

/* ----------------------------------------------------------- bookings ----- */

function bookingSummary_(b) {
  if (b.kind === 'agreed') {
    return { plan: null, amountPaise: b.amountPaise, paidMonths: null, extraMonths: b.extraMonths || 0 };
  }
  const total = (b.months || 0) + (b.extraMonths || 0);
  const s = {
    plan: b.planTitle,
    amountPaise: b.amountPaise,
    paidMonths: b.months,
    extraMonths: b.extraMonths || 0,
    totalMonths: total,
    classesPerMonth: CLASSES_PER_MONTH_,
  };
  if (b.couponCode) {
    s.couponCode = b.couponCode;
    s.couponDiscountPaise = b.discountPaise;
    s.listPricePaise = b.basePaise;
  }
  if (parseDay_(b.joiningDate) && total > 0) {
    s.startDate = b.joiningDate;
    s.endDate = addMonthsDay_(b.joiningDate, total);
  }
  return s;
}

function bookingResponse_(b, duplicate) {
  const d = { success: true, receipt: b.receipt, bookingId: b.id, amountPaise: b.amountPaise, paymentId: b.razorpayPaymentId, summary: bookingSummary_(b) };
  if (duplicate) d.duplicate = true;
  return { status: duplicate ? 200 : 201, data: d };
}

function incrementCouponUse_(code, orderId) {
  const table = readTable_('Coupons', true);
  const row = findCouponRow_(table, code);
  if (!row) {
    logEvent_('warn', 'coupon', 'Paid order used a coupon that no longer exists', { code: code, orderId: orderId });
    return;
  }
  let used = (row.rec.usedCount || 0) + 1;
  if (typeof row.rec.maxUses === 'number' && row.rec.maxUses > 0 && used > row.rec.maxUses) {
    logEvent_('warn', 'coupon', 'Coupon paid after its limit (late payment); usedCount kept at maxUses', { code: code, orderId: orderId });
    used = row.rec.maxUses;
  }
  const holds = activeReservations_(row.rec, Date.now()).filter(function (x) { return x.orderId !== orderId; });
  updateRow_('Coupons', row, { usedCount: used, reservations: holds });
}

/**
 * Create the booking for a verified payment (idempotent on payment id).
 * → {booking, duplicate}
 */
function finalizeBooking_(orderId, paymentId, intake, source) {
  return withLock_(function () {
    const dup = findRowByField_('Bookings', 'razorpayPaymentId', paymentId);
    const orow = findRowByField_('Orders', 'id', orderId);
    const now = nowIso_();
    if (dup) {
      if (orow && orow.rec.status !== 'booked') updateRow_('Orders', orow, { status: 'booked', razorpayPaymentId: paymentId, bookingId: dup.rec.id, updatedAt: now });
      return { booking: dup.rec, duplicate: true };
    }
    if (!orow) throw httpError_(404, 'We could not find this payment order.', 'ORDER_NOT_FOUND');
    const o = orow.rec;
    const b = {
      id: newId_(), createdAt: now, updatedAt: now, receipt: o.receipt, status: 'confirmed', kind: o.kind === 'agreed' ? 'agreed' : 'plan',
      plan: o.kind === 'agreed' ? '' : o.plan, planTitle: o.planTitle, months: o.kind === 'agreed' ? null : o.months,
      extraMonths: o.extraMonths || 0, couponCode: o.couponCode || '', basePaise: o.basePaise, discountPaise: o.discountPaise || 0,
      amountPaise: o.amountPaise, currency: 'INR', razorpayOrderId: orderId, razorpayPaymentId: paymentId, emailStatus: 'skipped',
      mock: o.mock === true, source: source,
    };
    Object.keys(intake).forEach(function (k) {
      b[k] = intake[k];
    });
    appendRecord_('Bookings', b);
    b._rowNum = getSheet_('Bookings').getLastRow();
    const patch = { status: 'booked', razorpayPaymentId: paymentId, paidAt: o.paidAt || now, bookingId: b.id, updatedAt: now };
    if (o.couponCode && !o.couponCounted) {
      patch.couponCounted = true;
      incrementCouponUse_(normCode_(o.couponCode), orderId);
    }
    updateRow_('Orders', orow, patch);
    return { booking: b, duplicate: false };
  });
}

/** Fetch the payment from Razorpay and make sure it really paid this order (captures if needed). */
function verifyProviderPayment_(paymentId, order) {
  const res = rzpRequest_('get', '/payments/' + encodeURIComponent(paymentId));
  if (res.code === 400 || res.code === 404) throw httpError_(400, 'This payment could not be verified.', 'SIGNATURE_INVALID');
  if (res.code !== 200) {
    logEvent_('error', 'razorpay', 'Payment fetch failed (HTTP ' + res.code + ')', res.json);
    throw httpError_(502, 'We could not verify the payment right now. Please retry the confirmation.', 'PAYMENT_PROVIDER_ERROR');
  }
  const p = res.json;
  if (p.order_id !== order.id) throw httpError_(409, 'This payment does not belong to this order.', 'CONFLICT');
  if (p.amount !== order.amountPaise || (p.currency && p.currency !== 'INR')) throw httpError_(409, 'The paid amount does not match this order.', 'CONFLICT');
  if (p.status === 'captured') return p;
  if (p.status === 'authorized') {
    const cap = rzpRequest_('post', '/payments/' + encodeURIComponent(paymentId) + '/capture', { amount: order.amountPaise, currency: 'INR' });
    if (cap.code === 200 && cap.json.status === 'captured') return cap.json;
    const again = rzpRequest_('get', '/payments/' + encodeURIComponent(paymentId));
    if (again.code === 200 && again.json.status === 'captured') return again.json;
    logEvent_('error', 'razorpay', 'Capture failed for ' + paymentId, cap.json);
    throw httpError_(502, 'We could not complete the payment capture. Please retry the confirmation.', 'PAYMENT_PROVIDER_ERROR');
  }
  throw httpError_(409, 'This payment was not completed (status: ' + String(p.status).slice(0, 20) + ').', 'CONFLICT');
}

function verifyBooking_(req, kind) {
  const body = requireBody_(req.body);
  const issues = [];
  const orderId = vStr_(issues, body, 'razorpay_order_id', { required: true, max: 80, label: 'razorpay_order_id' });
  const paymentId = vStr_(issues, body, 'razorpay_payment_id', { required: true, max: 80, label: 'razorpay_payment_id' });
  const signature = vStr_(issues, body, 'razorpay_signature', { required: true, max: 200, label: 'razorpay_signature' });
  const plan = kind === 'plan' ? vEnum_(issues, body, 'plan', PLAN_IDS_, { required: true, label: 'Plan' }) : null;
  finish_(issues);
  const intake = validateIntake_(body);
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
  const dup = findRowByField_('Bookings', 'razorpayPaymentId', paymentId);
  if (dup) return bookingResponse_(dup.rec, true);
  const orow = findRowByField_('Orders', 'id', orderId);
  if (!orow) throw httpError_(404, 'We could not find this payment order.', 'ORDER_NOT_FOUND');
  const order = orow.rec;
  if ((order.kind === 'agreed') !== (kind === 'agreed') || (kind === 'plan' && order.plan !== plan)) {
    throw httpError_(409, 'This payment was made for a different plan.', 'CONFLICT');
  }
  if (!pm.mode || pm.mode !== 'mock') verifyProviderPayment_(paymentId, order);
  const res = finalizeBooking_(orderId, paymentId, intake, 'checkout');
  if (!res.duplicate) {
    sendBookingEmails_(res.booking);
    leadAfterSiteBooking_(res.booking); // 12_leads.js: an offer-page ad lead who booked on the website → auto Purchase
  }
  return bookingResponse_(res.booking, res.duplicate);
}

function hVerifyBooking_(req) {
  return verifyBooking_(req, 'plan');
}

function hVerifyAgreedBooking_(req) {
  return verifyBooking_(req, 'agreed');
}

/* ---------------------------------------------------------- reconcile ----- */

/**
 * Time-driven trigger (every 10 min, installed by setup()). Apps Script cannot read
 * Razorpay webhook headers, so instead we ask Razorpay about recent unpaid orders.
 */
function reconcilePayments() {
  try {
    return reconcileRun_();
  } catch (e) {
    logEvent_('error', 'reconcile', 'reconcilePayments failed: ' + (e && e.message ? e.message : e), e && e.stack ? String(e.stack).slice(0, 2000) : '');
    return 'error: ' + (e && e.message ? e.message : e);
  }
}

function reconcileRun_() {
  const pm = paymentMode_();
  if (pm.mode !== 'live' && pm.mode !== 'test') return 'skipped: payments are ' + pm.mode;
  const started = Date.now();
  const now = Date.now();
  const candidates = listRecords_('Orders').filter(function (o) {
    const t = ms_(o.createdAt);
    return o.status === 'created' && !o.mock && t !== null && now - t <= RECONCILE_LOOKBACK_MS_ && now - t >= RECONCILE_MIN_AGE_MS_;
  });
  candidates.sort(function (a, b) { return (ms_(a.lastCheckedAt) || 0) - (ms_(b.lastCheckedAt) || 0); });
  const batch = candidates.slice(0, RECONCILE_MAX_ORDERS_);
  const checked = [];
  let booked = 0;
  let paid = 0;
  let errors = 0;
  batch.forEach(function (o) {
    if (Date.now() - started > 240000) return;
    try {
      const res = rzpRequest_('get', '/orders/' + encodeURIComponent(o.id) + '/payments');
      if (res.code !== 200) {
        checked.push(o.id);
        return;
      }
      const items = Array.isArray(res.json.items) ? res.json.items : [];
      const match = function (st) {
        return items.filter(function (p) { return p && p.status === st && p.amount === o.amountPaise && p.order_id === o.id; })[0];
      };
      let pay = match('captured') || match('authorized');
      if (!pay) {
        checked.push(o.id);
        return;
      }
      if (pay.status === 'authorized') {
        pay = verifyProviderPayment_(pay.id, o);
      }
      if (o.intake && isObj_(o.intake)) {
        const r = finalizeBooking_(o.id, pay.id, o.intake, 'reconcile');
        if (!r.duplicate) {
          booked++;
          sendBookingEmails_(r.booking);
          if (o.kind === 'offer') offerAfterPaid_(o, r.booking); // 12_leads.js: lead → paid + Meta Purchase
          else leadAfterSiteBooking_(r.booking); // website booking that matches an offer-page lead → auto Purchase
        }
      } else {
        withLock_(function () {
          const dup = findRowByField_('Bookings', 'razorpayPaymentId', pay.id);
          const orow = findRowByField_('Orders', 'id', o.id);
          if (!orow) return;
          if (dup) updateRow_('Orders', orow, { status: 'booked', razorpayPaymentId: pay.id, bookingId: dup.rec.id, updatedAt: nowIso_() });
          else if (orow.rec.status === 'created') {
            updateRow_('Orders', orow, { status: 'paid', razorpayPaymentId: pay.id, paidAt: nowIso_(), lastCheckedAt: nowIso_(), updatedAt: nowIso_() });
            paid++;
          }
        });
      }
    } catch (e) {
      errors++;
      checked.push(o.id);
    }
  });
  if (checked.length) {
    tryWithLock_(function () {
      const ts = nowIso_();
      checked.forEach(function (id) {
        const row = findRowByField_('Orders', 'id', id);
        if (row && row.rec.status === 'created') updateRow_('Orders', row, { lastCheckedAt: ts });
      });
    }, 10000);
  }
  const summary = 'checked ' + batch.length + ' order(s): ' + booked + ' booked, ' + paid + ' paid without details, ' + errors + ' error(s)';
  if (booked || paid || errors) logEvent_(errors ? 'warn' : 'info', 'reconcile', summary);
  return summary;
}
