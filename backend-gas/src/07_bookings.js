/* ==========================================================================
 * 07_bookings.js: admin bookings list / filters / stats / CSV, summary.
 * ========================================================================== */

function bookingOut_(r) {
  const agreed = r.kind === 'agreed';
  const o = {
    _id: r.id || (r.razorpayPaymentId ? 'pay-' + r.razorpayPaymentId : ''),
    kind: agreed ? 'agreed' : 'plan',
    plan: agreed ? null : PLAN_IDS_.indexOf(r.plan) >= 0 ? r.plan : r.plan || null,
    planTitle: str_(r.planTitle) || (agreed ? 'Agreed amount' : ''),
    months: agreed ? null : typeof r.months === 'number' ? r.months : null,
    extraMonths: intOr_(r.extraMonths, 0),
    couponCode: r.couponCode ? r.couponCode : null,
    basePaise: intOr_(r.basePaise, 0),
    discountPaise: intOr_(r.discountPaise, 0),
    amountPaise: intOr_(r.amountPaise, 0),
    currency: 'INR',
    receipt: str_(r.receipt),
    razorpayOrderId: str_(r.razorpayOrderId),
    razorpayPaymentId: str_(r.razorpayPaymentId),
    status: r.status === 'cancelled' ? 'cancelled' : 'confirmed',
    emailStatus: ['sent', 'failed', 'skipped', 'console'].indexOf(r.emailStatus) >= 0 ? r.emailStatus : 'skipped',
    mock: r.mock === true,
    source: str_(r.source) || 'checkout',
    name: str_(r.name),
    age: typeof r.age === 'number' ? r.age : null,
    weightKg: typeof r.weightKg === 'number' ? r.weightKg : null,
    gender: str_(r.gender),
    whatsapp: str_(r.whatsapp),
    instagram: str_(r.instagram),
    email: str_(r.email),
    cityState: str_(r.cityState),
    yogaType: str_(r.yogaType),
    batch: str_(r.batch),
    joiningDate: str_(r.joiningDate),
    practicedBefore: str_(r.practicedBefore),
    suryaNamaskar: str_(r.suryaNamaskar),
    metabolic: r.metabolic || [],
    endocrine: r.endocrine || [],
    otherHealth: str_(r.otherHealth),
    message: str_(r.message),
    agreeTerms: r.agreeTerms === true,
    createdAt: r.createdAt || '',
  };
  if (r.updatedAt) o.updatedAt = r.updatedAt;
  return o;
}

function parseBookingFilters_(q) {
  q = q || {};
  const issues = [];
  const from = qStr_(q, 'from', 20);
  const to = qStr_(q, 'to', 20);
  if (from && !parseDay_(from)) issue_(issues, 'from', '"From" must be a date (YYYY-MM-DD).');
  if (to && !parseDay_(to)) issue_(issues, 'to', '"To" must be a date (YYYY-MM-DD).');
  const plan = qStr_(q, 'plan', 20);
  if (plan && plan !== 'agreed' && plan !== 'demo' && PLAN_IDS_.indexOf(plan) < 0) issue_(issues, 'plan', 'Unknown plan filter.');
  finish_(issues);
  return {
    fromMs: from ? istDayStartMs_(from) : null,
    toMs: to ? istDayStartMs_(to) + 86400000 : null,
    plan: plan,
    batch: qStr_(q, 'batch', 40).toLowerCase(),
    q: qStr_(q, 'q', 200).toLowerCase(),
    includeMock: qBool_(q, 'includeMock'),
    coupon: qStr_(q, 'coupon', 40).toUpperCase(),
  };
}

function filterBookings_(list, f) {
  return list.filter(function (b) {
    if (!f.includeMock && b.mock) return false;
    const t = ms_(b.createdAt);
    if (f.fromMs !== null && (t === null || t < f.fromMs)) return false;
    if (f.toMs !== null && (t === null || t >= f.toMs)) return false;
    if (f.plan === 'agreed' && b.kind !== 'agreed') return false;
    if (f.plan && f.plan !== 'agreed' && b.plan !== f.plan) return false;
    if (f.batch && b.batch.toLowerCase() !== f.batch) return false;
    if (f.coupon && (b.couponCode || '').toUpperCase() !== f.coupon) return false;
    if (f.q) {
      const hay = (b.name + '\n' + b.email + '\n' + b.whatsapp + '\n' + b.receipt + '\n' + b.razorpayPaymentId + '\n' + b.razorpayOrderId).toLowerCase();
      if (hay.indexOf(f.q) < 0) return false;
    }
    return true;
  });
}

function allBookings_() {
  return listRecords_('Bookings').map(bookingOut_);
}

function hListBookings_(req) {
  requireAdmin_(req);
  const q = req.query || {};
  const f = parseBookingFilters_(q);
  const page = qInt_(q, 'page', 1, 1, 1000000);
  const limit = qInt_(q, 'limit', 50, 1, 200);
  const items = filterBookings_(allBookings_(), f).sort(byCreatedDesc_);
  let total = 0;
  items.forEach(function (b) {
    total += b.amountPaise;
  });
  const p = paginate_(items, page, limit);
  p.stats = { count: items.length, totalPaise: total };
  return { status: 200, data: p };
}

function hGetBooking_(req) {
  requireAdmin_(req);
  const id = idParam_(req);
  const all = allBookings_();
  for (let i = 0; i < all.length; i++) if (all[i]._id === id) return { status: 200, data: all[i] };
  throw notFound_('Booking');
}

/* ---------------------------------------------------------------- CSV ----- */

/**
 * One CSV cell: formula-injection guard (cells starting with = + - @ tab CR get a
 * leading apostrophe), RFC 4180 quoting for commas, quotes and line breaks.
 */
function csvCell_(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return isFinite(v) ? String(v) : '';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  let s = Array.isArray(v) ? v.join(', ') : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

const CSV_COLUMNS_ = [
  ['Receipt', function (b) { return b.receipt; }],
  ['Booked at (IST)', function (b) { return istDateTime_(b.createdAt); }],
  ['Name', function (b) { return b.name; }],
  ['Email', function (b) { return b.email; }],
  ['WhatsApp', function (b) { return b.whatsapp; }],
  ['Instagram', function (b) { return b.instagram; }],
  ['Age', function (b) { return b.age; }],
  ['Weight (kg)', function (b) { return b.weightKg; }],
  ['Gender', function (b) { return b.gender; }],
  ['City / State', function (b) { return b.cityState; }],
  ['Plan', function (b) { return b.planTitle; }],
  ['Paid months', function (b) { return b.months; }],
  ['Bonus months', function (b) { return b.extraMonths; }],
  ['Batch', function (b) { return b.batch; }],
  ['Joining date', function (b) { return b.joiningDate; }],
  ['Practised before', function (b) { return b.practicedBefore; }],
  ['Surya Namaskar', function (b) { return b.suryaNamaskar; }],
  ['Metabolic', function (b) { return b.metabolic; }],
  ['Endocrine', function (b) { return b.endocrine; }],
  ['Other health', function (b) { return b.otherHealth; }],
  ['Message', function (b) { return b.message; }],
  ['Coupon', function (b) { return b.couponCode || ''; }],
  ['Price (₹)', function (b) { return rupeesStr_(b.basePaise); }],
  ['Discount (₹)', function (b) { return rupeesStr_(b.discountPaise); }],
  ['Paid (₹)', function (b) { return rupeesStr_(b.amountPaise); }],
  ['Status', function (b) { return b.status; }],
  ['Payment ID', function (b) { return b.razorpayPaymentId; }],
  ['Order ID', function (b) { return b.razorpayOrderId; }],
  ['Test booking', function (b) { return b.mock; }],
  ['Email status', function (b) { return b.emailStatus; }],
  ['Source', function (b) { return b.source; }],
];

function bookingsCsv_(items) {
  const lines = [CSV_COLUMNS_.map(function (c) { return csvCell_(c[0]); }).join(',')];
  items.forEach(function (b) {
    lines.push(CSV_COLUMNS_.map(function (c) { return csvCell_(c[1](b)); }).join(','));
  });
  return '﻿' + lines.join('\r\n') + '\r\n';
}

function hExportBookings_(req) {
  requireAdmin_(req);
  const f = parseBookingFilters_(req.query || {});
  const items = filterBookings_(allBookings_(), f).sort(byCreatedDesc_);
  return {
    status: 200,
    data: { filename: 'bookings-' + istDay_(new Date()) + '.csv', mimeType: 'text/csv', content: bookingsCsv_(items), count: items.length },
  };
}

/* ------------------------------------------------------------ summary ----- */

function hAdminSummary_(req) {
  requireAdmin_(req);
  const now = Date.now();
  const todayStart = istDayStartMs_(istDay_(new Date(now)));
  const since7 = todayStart - 6 * 86400000;
  const since30 = todayStart - 29 * 86400000;
  const bookings = allBookings_().filter(function (b) { return !b.mock && b.status !== 'cancelled'; });
  let today = 0;
  let revenueToday = 0;
  let last7 = 0;
  let revenue7 = 0;
  let last30 = 0;
  let revenue30 = 0;
  bookings.forEach(function (b) {
    const t = ms_(b.createdAt);
    if (t === null || t > now + 60000) return;
    if (t >= since30) {
      last30++;
      revenue30 += b.amountPaise;
    }
    if (t >= since7) {
      last7++;
      revenue7 += b.amountPaise;
    }
    if (t >= todayStart) {
      today++;
      revenueToday += b.amountPaise;
    }
  });
  const activeCoupons = listRecords_('Coupons').filter(function (c) {
    if (c.active !== true) return false;
    const s = ms_(c.startsAt);
    const e = ms_(c.expiresAt);
    if ((s !== null && now < s) || (e !== null && now >= e)) return false;
    return !(typeof c.maxUses === 'number' && c.maxUses > 0 && (c.usedCount || 0) >= c.maxUses);
  }).length;
  const enquiries = listRecords_('Enquiries');
  const snap = freshSnapshot_();
  const paidWithoutBooking = listRecords_('Orders').filter(function (o) { return o.status === 'paid'; }).length;
  let quota = null;
  try {
    quota = MailApp.getRemainingDailyQuota();
  } catch (e) {
    quota = null;
  }
  return {
    status: 200,
    data: {
      bookings: {
        total: bookings.length,
        today: today,
        revenuePaiseToday: revenueToday,
        last7Days: last7,
        revenuePaise7Days: revenue7,
        last30Days: last30,
        revenuePaise30Days: revenue30,
      },
      enquiries: {
        new: enquiries.filter(function (e) { return (e.status || 'new') === 'new'; }).length,
        total: enquiries.length,
      },
      testimonials: snap.testimonials.filter(function (t) { return !t.removedAt; }).length,
      faqs: snap.faqs.length,
      blogPosts: snap.blog.length,
      offerActive: offerLive_(snap.offer),
      offer: { active: offerLive_(snap.offer), name: snap.offer.name || '', label: snap.offer.label || '' },
      activeCoupons: activeCoupons,
      paymentMode: paymentMode_().mode,
      paidWithoutBooking: paidWithoutBooking,
      emailQuotaRemaining: quota,
      version: VERSION_,
    },
  };
}

function hRefreshCache_(req) {
  requireAdmin_(req);
  contentChanged_();
  return { status: 200, data: { ok: true } };
}
