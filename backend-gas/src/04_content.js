/* ==========================================================================
 * 04_content.js: public site content (snapshot cache), settings, pricing,
 * offers, schedule, heroes, popup banner, page content (CMS) + validation.
 * ========================================================================== */

/* ------------------------------------------------------------ defaults ---- */

function defaultOffer_() {
  return {
    active: false,
    name: '',
    label: '',
    headline: '',
    plans: PLAN_IDS_.map(function (p) { return { planId: p, extraMonths: 0, oldPricePaise: null }; }),
    agreedExtraMonths: 0,
    strip: { desktopImage: '', desktopImagePublicId: '', mobileImage: '', mobileImagePublicId: '', alt: '', linkUrl: '' },
    startsAt: null,
    endsAt: null,
  };
}

function seedPricingMeta_() {
  const p = SEED_DATA_.siteContent.pricing;
  return { bestValueLabel: p.bestValueLabel, bonuses: clone_(p.bonuses) };
}

function seedPlan_(planId) {
  const plans = SEED_DATA_.siteContent.pricing.plans;
  for (let i = 0; i < plans.length; i++) if (plans[i].planId === planId) return plans[i];
  return null;
}

/* ------------------------------------------------------------ settings ---- */

/** Settings tab → {key: value}. Values are JSON; plain text is accepted too. */
function readSettings_(fresh) {
  const table = readTable_('Settings', fresh);
  const col = table.info.fieldToCol.value;
  const out = {};
  const meta = {};
  table.rows.forEach(function (r) {
    let v = r.rec.value;
    if (v === null && col !== undefined) {
      const raw = r.values[col];
      if (raw !== '' && raw !== null && raw !== undefined) v = typeof raw === 'string' ? unescapeStr_(raw) : raw;
    }
    out[r.rec.key] = v;
    meta[r.rec.key] = r.rec.updatedAt;
  });
  return { values: out, updatedAt: meta };
}

/** Upsert one Settings key (inside the lock). */
function setSetting_(key, value) {
  assertLocked_();
  const table = readTable_('Settings', true);
  const now = nowIso_();
  let row = null;
  table.rows.forEach(function (r) {
    if (r.rec.key === key) row = r;
  });
  if (row) updateRow_('Settings', row, { value: value, updatedAt: now });
  else appendRecord_('Settings', { key: key, value: value, updatedAt: now });
}

/* -------------------------------------------------------- normalisers ----- */

function str_(v, max) {
  const s = v === null || v === undefined ? '' : String(v);
  return max && s.length > max ? s.slice(0, max) : s;
}

function intOr_(v, def) {
  return typeof v === 'number' && isFinite(v) ? Math.round(v) : def;
}

function testimonialOut_(r) {
  const o = {
    _id: r.id,
    author: str_(r.author),
    city: str_(r.city),
    text: str_(r.text),
    image: str_(r.image),
    imagePublicId: str_(r.imagePublicId),
    removedAt: r.removedAt || null,
  };
  if (typeof r.order === 'number') o.order = r.order;
  if (r.createdAt) o.createdAt = r.createdAt;
  if (r.updatedAt) o.updatedAt = r.updatedAt;
  return o;
}

function faqOut_(r) {
  const o = { _id: r.id, question: str_(r.question), answer: str_(r.answer), order: intOr_(r.order, 0) };
  if (r.createdAt) o.createdAt = r.createdAt;
  if (r.updatedAt) o.updatedAt = r.updatedAt;
  return o;
}

function blogOut_(r) {
  const o = {
    _id: r.id,
    title: str_(r.title),
    author: str_(r.author) || 'Sakshi Dubey',
    category: str_(r.category) || 'Meditation',
    excerpt: str_(r.excerpt),
    content: str_(r.content),
    image: str_(r.image),
    imagePublicId: str_(r.imagePublicId),
    createdAt: r.createdAt || r.updatedAt || '1970-01-01T00:00:00.000Z',
  };
  if (r.updatedAt) o.updatedAt = r.updatedAt;
  return o;
}

function instagramOut_(r) {
  const o = { _id: r.id, url: str_(r.url), image: str_(r.image), alt: str_(r.alt), order: intOr_(r.order, 0) };
  if (r.createdAt) o.createdAt = r.createdAt;
  if (r.updatedAt) o.updatedAt = r.updatedAt;
  return o;
}

function sortTestimonials_(list) {
  return list.slice().sort(function (a, b) {
    const ao = typeof a.order === 'number' ? a.order : -Infinity;
    const bo = typeof b.order === 'number' ? b.order : -Infinity;
    if (ao !== bo) return ao < bo ? -1 : 1;
    return byCreatedDesc_(a, b);
  });
}

function sortByOrder_(list) {
  return list.slice().sort(function (a, b) {
    if (a.order !== b.order) return a.order - b.order;
    return (ms_(a.createdAt) || 0) - (ms_(b.createdAt) || 0);
  });
}

function pricingFromRows_(rows, meta) {
  const m = isObj_(meta) ? meta : {};
  const seedMeta = seedPricingMeta_();
  const bonusesIn = isObj_(m.bonuses) ? m.bonuses : seedMeta.bonuses;
  const plans = PLAN_IDS_.map(function (pid) {
    let r = null;
    rows.forEach(function (x) {
      if ((x.planId || x.id) === pid) r = x;
    });
    const s = seedPlan_(pid);
    const amount = r && typeof r.amountPaise === 'number' && r.amountPaise >= MIN_ORDER_PAISE_ ? r.amountPaise : s.amountPaise;
    return {
      planId: pid,
      title: (r && r.title) || s.title,
      months: r && typeof r.months === 'number' && r.months > 0 ? r.months : s.months,
      amountPaise: amount,
      highlight: r ? r.highlight === true : s.highlight,
      now: formatInr_(amount),
    };
  });
  return {
    bestValueLabel: typeof m.bestValueLabel === 'string' && m.bestValueLabel ? m.bestValueLabel : seedMeta.bestValueLabel,
    plans: plans,
    bonuses: {
      items: Array.isArray(bonusesIn.items) ? bonusesIn.items.map(String) : seedMeta.bonuses.items,
      planIds: Array.isArray(bonusesIn.planIds) ? bonusesIn.planIds.filter(function (p) { return PLAN_IDS_.indexOf(p) >= 0; }) : seedMeta.bonuses.planIds,
      cardLine: typeof bonusesIn.cardLine === 'string' ? bonusesIn.cardLine : seedMeta.bonuses.cardLine,
      heroFact: typeof bonusesIn.heroFact === 'string' ? bonusesIn.heroFact : seedMeta.bonuses.heroFact,
    },
  };
}

function offerFromRow_(r) {
  const d = defaultOffer_();
  if (!r) return d;
  const plansIn = Array.isArray(r.plans) ? r.plans : [];
  const plans = PLAN_IDS_.map(function (pid) {
    let p = null;
    plansIn.forEach(function (x) {
      if (isObj_(x) && x.planId === pid) p = x;
    });
    return {
      planId: pid,
      extraMonths: p && typeof p.extraMonths === 'number' && p.extraMonths >= 0 ? Math.round(p.extraMonths) : 0,
      oldPricePaise: p && typeof p.oldPricePaise === 'number' && p.oldPricePaise > 0 ? Math.round(p.oldPricePaise) : null,
    };
  });
  const s = isObj_(r.strip) ? r.strip : {};
  const o = {
    active: r.active === true,
    name: str_(r.name),
    label: str_(r.label),
    headline: str_(r.headline),
    plans: plans,
    agreedExtraMonths: typeof r.agreedExtraMonths === 'number' && r.agreedExtraMonths >= 0 ? r.agreedExtraMonths : 0,
    strip: {
      desktopImage: str_(s.desktopImage),
      desktopImagePublicId: str_(s.desktopImagePublicId),
      mobileImage: str_(s.mobileImage),
      mobileImagePublicId: str_(s.mobileImagePublicId),
      alt: str_(s.alt),
      linkUrl: str_(s.linkUrl),
    },
    startsAt: r.startsAt || null,
    endsAt: r.endsAt || null,
  };
  if (r.updatedAt) o.updatedAt = r.updatedAt;
  return o;
}

function offerLive_(offer, nowMs) {
  if (!offer || offer.active !== true) return false;
  const t = nowMs || Date.now();
  const s = ms_(offer.startsAt);
  const e = ms_(offer.endsAt);
  if (s !== null && t < s) return false;
  if (e !== null && t >= e) return false;
  return true;
}

function pageOut_(r, contact) {
  const o = {
    images: isObj_(r && r.images) ? r.images : {},
    galleries: isObj_(r && r.galleries) ? r.galleries : {},
    text: isObj_(r && r.text) ? r.text : {},
  };
  if (r && isObj_(r.offerText) && Object.keys(r.offerText).length) o.offerText = r.offerText;
  if (r && r.updatedAt) o.updatedAt = r.updatedAt;
  if (contact) o.contact = contact;
  return o;
}

function contactOut_(v) {
  const d = SEED_DATA_.siteContent.site.contact;
  if (!isObj_(v)) return clone_(d);
  const s = isObj_(v.socials) ? v.socials : {};
  const o = {
    phone: typeof v.phone === 'string' ? v.phone : d.phone,
    email: typeof v.email === 'string' ? v.email : d.email,
    socials: {
      instagram: typeof s.instagram === 'string' ? s.instagram : d.socials.instagram,
      facebook: typeof s.facebook === 'string' ? s.facebook : d.socials.facebook,
      youtube: typeof s.youtube === 'string' ? s.youtube : d.socials.youtube,
      linkedin: typeof s.linkedin === 'string' ? s.linkedin : d.socials.linkedin,
    },
  };
  if (typeof v.whatsapp === 'string' && v.whatsapp) o.whatsapp = v.whatsapp;
  if (typeof v.instagramHandle === 'string' && v.instagramHandle) o.instagramHandle = v.instagramHandle;
  return o;
}

function heroOut_(h, def) {
  const x = isObj_(h) ? h : {};
  const image = typeof x.image === 'string' && x.image ? x.image : def ? def.image : '';
  const o = { image: image, alt: typeof x.alt === 'string' ? x.alt : def ? def.alt : '', custom: def ? image !== def.image : true };
  if (typeof x.publicId === 'string' && x.publicId) o.publicId = x.publicId;
  return o;
}

function heroesOut_(v) {
  const d = SEED_DATA_.siteContent.heroes;
  const x = isObj_(v) ? v : {};
  const slidesIn = Array.isArray(x.classesSlides) && x.classesSlides.length ? x.classesSlides : d.classesSlides;
  return {
    homeHero: heroOut_(x.homeHero, d.homeHero),
    checkoutHero: heroOut_(x.checkoutHero, d.checkoutHero),
    classesSlides: slidesIn.slice(0, 8).map(function (s, i) { return heroOut_(s, d.classesSlides[i] || null); }),
  };
}

function popupOut_(v) {
  const d = SEED_DATA_.popupBanner;
  const x = isObj_(v) ? v : {};
  const o = {
    enabled: x.enabled === true,
    showWith: x.showWith === 'offer' ? 'offer' : 'always',
    desktopImage: str_(x.desktopImage),
    mobileImage: str_(x.mobileImage),
    altText: str_(x.altText),
    linkUrl: typeof x.linkUrl === 'string' ? x.linkUrl : d.linkUrl,
    buttonText: typeof x.buttonText === 'string' ? x.buttonText : d.buttonText,
  };
  if (x.updatedAt || d.updatedAt) o.updatedAt = x.updatedAt || d.updatedAt;
  if (o.enabled && !o.desktopImage) o.enabled = false;
  return o;
}

function scheduleDaysFrom_(v) {
  let days = null;
  if (Array.isArray(v)) days = v;
  else if (typeof v === 'string' && v.trim()) days = v.split(',');
  if (!days) return SEED_DATA_.schedule.days.slice();
  const out = [];
  days.forEach(function (x) {
    const s = String(x).trim();
    const hit = WEEKDAYS_.filter(function (w) { return w.toLowerCase() === s.toLowerCase(); })[0];
    if (hit && out.indexOf(hit) < 0) out.push(hit);
  });
  return out.length ? out : SEED_DATA_.schedule.days.slice();
}

function scheduleFrom_(rows, settings) {
  const sorted = rows.slice().sort(function (a, b) {
    const ao = typeof a.order === 'number' ? a.order : 1e9;
    const bo = typeof b.order === 'number' ? b.order : 1e9;
    return ao - bo;
  });
  const seen = {};
  const batches = [];
  sorted.forEach(function (r) {
    if (seen[r.time]) return;
    seen[r.time] = true;
    batches.push({ time: r.time, info: str_(r.info), slot: str_(r.slot) });
  });
  let updatedAt = settings.updatedAt.scheduleDays || null;
  rows.forEach(function (r) {
    if (r.updatedAt && (!updatedAt || r.updatedAt > updatedAt)) updatedAt = r.updatedAt;
  });
  const out = { days: scheduleDaysFrom_(settings.values.scheduleDays), batches: batches.length ? batches : clone_(SEED_DATA_.schedule.batches) };
  if (updatedAt) out.updatedAt = updatedAt;
  return out;
}

/* ------------------------------------------------------------ snapshot ---- */

/** Every public collection, normalised, in one object (cached as a whole). */
function buildSnapshot_() {
  const settings = readSettings_();
  const pages = {};
  listRecords_('PageContent').forEach(function (r) {
    pages[r.id] = r;
  });
  const offers = listRecords_('Offers');
  let offerRow = null;
  offers.forEach(function (o) {
    if (o.id === 'current') offerRow = o;
  });
  if (!offerRow && offers.length) offerRow = offers[0];
  return {
    builtAt: nowIso_(),
    testimonials: listRecords_('Testimonials').map(testimonialOut_),
    faqs: listRecords_('Faqs').map(faqOut_),
    blog: listRecords_('Blog').map(blogOut_),
    instagram: listRecords_('Instagram').map(instagramOut_),
    schedule: scheduleFrom_(listRecords_('Schedule'), settings),
    pricing: pricingFromRows_(listRecords_('Pricing'), settings.values.pricingMeta),
    offer: offerFromRow_(offerRow),
    pages: pages,
    contact: contactOut_(settings.values.contact),
    heroes: heroesOut_(settings.values.heroes),
    popupBanner: popupOut_(settings.values.popupBanner),
    seededAt: settings.values.seededAt || null,
  };
}

function snapshot_() {
  if (EXEC_.snapshot) return EXEC_.snapshot;
  EXEC_.snapshot = cachedContent_('snapshot', buildSnapshot_);
  return EXEC_.snapshot;
}

/** Fresh (uncached) snapshot: used by admin reads and before writes. */
function freshSnapshot_() {
  invalidateMemo_();
  EXEC_.snapshot = null;
  return buildSnapshot_();
}

function contentChanged_() {
  bumpContentGen_();
  EXEC_.snapshot = null;
}

/* -------------------------------------------------------- public reads ---- */

function hSiteContent_() {
  const out = cachedContent_('site-content', function () {
    const s = snapshot_();
    const pages = {};
    PAGE_KEYS_.forEach(function (k) {
      pages[k] = pageOut_(s.pages[k], null);
    });
    const res = { pricing: s.pricing, pages: pages, site: pageOut_(s.pages.site, s.contact), heroes: s.heroes };
    return res;
  });
  const s = snapshot_();
  if (offerLive_(s.offer)) {
    const o = clone_(s.offer);
    delete o.startsAt;
    delete o.endsAt;
    delete o.updatedAt;
    out.offers = o;
  }
  return { status: 200, data: out };
}

function hPricingLegacy_() {
  const s = snapshot_();
  return { status: 200, data: s.pricing.plans.map(function (p) { return { title: p.title, now: p.now, highlight: p.highlight }; }) };
}

function hSchedule_() {
  return { status: 200, data: snapshot_().schedule };
}

function hPopupBanner_() {
  return { status: 200, data: snapshot_().popupBanner };
}

/* --------------------------------------------------------- history -------- */

function recordHistory_(entity, entityId, action, summary, before, after) {
  assertLocked_();
  const fit = function (v) {
    if (v === undefined) return null;
    const s = JSON.stringify(v);
    return s && s.length > JSON_CELL_MAX_ ? { _omitted: true, reason: 'Too large to keep in history' } : v;
  };
  appendRecord_('ContentHistory', {
    id: newId_(),
    createdAt: nowIso_(),
    entity: entity,
    entityId: entityId === null || entityId === undefined ? '' : String(entityId),
    action: action,
    summary: String(summary || '').slice(0, 300),
    adminEmail: EXEC_.adminEmail || '',
    before: fit(before),
    after: fit(after),
  });
  const sh = getSheet_('ContentHistory');
  const last = sh.getLastRow();
  if (last > HISTORY_MAX_ROWS_ + 201) {
    sh.deleteRows(2, last - 1 - HISTORY_MAX_ROWS_);
    invalidateMemo_('ContentHistory');
  }
}

/* -------------------------------------------------------- schedule -------- */

function validateSchedule_(body) {
  requireBody_(body);
  const issues = [];
  let days = [];
  if (!Array.isArray(body.days) || body.days.length < 1 || body.days.length > 7) {
    issue_(issues, 'days', 'Choose between 1 and 7 days.');
  } else {
    body.days.forEach(function (d, i) {
      if (typeof d !== 'string' || WEEKDAYS_.indexOf(d) < 0) issue_(issues, 'days.' + i, 'Unknown day "' + String(d).slice(0, 20) + '".');
      else if (days.indexOf(d) >= 0) issue_(issues, 'days.' + i, 'Each day can only be listed once.');
      else days.push(d);
    });
    days = WEEKDAYS_.filter(function (w) { return days.indexOf(w) >= 0; });
  }
  const batches = [];
  if (!Array.isArray(body.batches) || body.batches.length < 1 || body.batches.length > 8) {
    issue_(issues, 'batches', 'Add between 1 and 8 batches.');
  } else {
    const times = {};
    body.batches.forEach(function (b, i) {
      const p = 'batches.' + i + '.';
      if (!isObj_(b)) {
        issue_(issues, 'batches.' + i, 'Each batch must be an object.');
        return;
      }
      const time = vStr_(issues, b, 'time', { required: true, max: 20, prefix: p, label: 'Batch time' });
      const info = vStr_(issues, b, 'info', { max: 80, prefix: p, label: 'Instructor', def: '' });
      const slot = vStr_(issues, b, 'slot', { required: true, max: 40, prefix: p, label: 'Time slot' });
      if (time) {
        if (times[time.toLowerCase()]) issue_(issues, p + 'time', 'Batch time "' + time + '" is listed twice.');
        times[time.toLowerCase()] = true;
      }
      batches.push({ time: time, info: info || '', slot: slot });
    });
  }
  finish_(issues);
  return { days: days, batches: batches };
}

/** Replace the schedule (inside the lock). Rows are matched by time, extra owner columns kept. */
function applySchedule_(value) {
  assertLocked_();
  const table = readTable_('Schedule', true);
  const now = nowIso_();
  const byTime = {};
  table.rows.forEach(function (r) {
    if (!byTime[r.rec.time]) byTime[r.rec.time] = r;
  });
  const keep = {};
  value.batches.forEach(function (b, i) {
    const r = byTime[b.time];
    if (r && !keep[r.rowNum]) {
      keep[r.rowNum] = true;
      updateRow_('Schedule', r, { order: i, time: b.time, info: b.info, slot: b.slot, updatedAt: now });
    }
  });
  const toDelete = table.rows.filter(function (r) { return !keep[r.rowNum]; }).map(function (r) { return r.rowNum; });
  deleteRows_('Schedule', toDelete);
  const added = [];
  value.batches.forEach(function (b, i) {
    if (!byTime[b.time]) added.push({ id: newId_(), order: i, time: b.time, info: b.info, slot: b.slot, createdAt: now, updatedAt: now });
  });
  appendRecords_('Schedule', added);
  setSetting_('scheduleDays', value.days);
}

function hPutSchedule_(req) {
  requireAdmin_(req);
  const value = validateSchedule_(req.body);
  withLock_(function () {
    const before = freshSnapshot_().schedule;
    applySchedule_(value);
    recordHistory_('class-schedule', null, 'update', 'Updated class schedule', { days: before.days, batches: before.batches }, value);
  });
  contentChanged_();
  return { status: 200, data: freshSnapshot_().schedule };
}

/* --------------------------------------------------------- pricing ------- */

function validatePricing_(body) {
  requireBody_(body);
  const issues = [];
  const bestValueLabel = vStr_(issues, body, 'bestValueLabel', { required: true, max: 30, label: 'Best value label' });
  const plans = [];
  if (!Array.isArray(body.plans) || body.plans.length !== 3) {
    issue_(issues, 'plans', 'Exactly 3 plans are required (1, 3 and 6 months).');
  } else {
    const seen = {};
    body.plans.forEach(function (p, i) {
      const pre = 'plans.' + i + '.';
      if (!isObj_(p)) {
        issue_(issues, 'plans.' + i, 'Each plan must be an object.');
        return;
      }
      const planId = vEnum_(issues, p, 'planId', PLAN_IDS_, { required: true, prefix: pre, label: 'Plan' });
      if (planId) {
        if (seen[planId]) issue_(issues, pre + 'planId', 'Plan ' + planId + ' is listed twice.');
        seen[planId] = true;
      }
      plans.push({
        planId: planId,
        title: vStr_(issues, p, 'title', { required: true, max: 40, prefix: pre, label: 'Plan title' }),
        months: vInt_(issues, p, 'months', { required: true, min: 1, max: 36, prefix: pre, label: 'Months' }),
        amountPaise: vInt_(issues, p, 'amountPaise', { required: true, min: 100, max: AGREED_MAX_PAISE_, prefix: pre, label: 'Price' }),
        highlight: vBool_(issues, p, 'highlight', { def: false, prefix: pre, label: 'Best value' }),
      });
    });
  }
  const b = body.bonuses;
  let bonuses = null;
  if (!isObj_(b)) {
    issue_(issues, 'bonuses', 'Bonuses are required.');
  } else {
    const items = [];
    if (!Array.isArray(b.items) || b.items.length > 10) issue_(issues, 'bonuses.items', 'Add up to 10 bonus lines.');
    else b.items.forEach(function (x, i) {
      const v = vStr_(issues, b.items, i, { required: true, max: 80, prefix: 'bonuses.items.', label: 'Bonus line' });
      if (v) items.push(v);
    });
    const planIds = [];
    if (!Array.isArray(b.planIds)) issue_(issues, 'bonuses.planIds', 'Choose which plans get the bonuses.');
    else b.planIds.forEach(function (x, i) {
      if (PLAN_IDS_.indexOf(x) < 0) issue_(issues, 'bonuses.planIds.' + i, 'Unknown plan.');
      else if (planIds.indexOf(x) < 0) planIds.push(x);
    });
    bonuses = {
      items: items,
      planIds: PLAN_IDS_.filter(function (p) { return planIds.indexOf(p) >= 0; }),
      cardLine: vStr_(issues, b, 'cardLine', { max: 80, prefix: 'bonuses.', label: 'Card line', def: '' }),
      heroFact: vStr_(issues, b, 'heroFact', { max: 80, prefix: 'bonuses.', label: 'Hero fact', def: '' }),
    };
  }
  finish_(issues);
  plans.sort(function (a, c) { return PLAN_IDS_.indexOf(a.planId) - PLAN_IDS_.indexOf(c.planId); });
  return { bestValueLabel: bestValueLabel, plans: plans, bonuses: bonuses };
}

function applyPricing_(value) {
  assertLocked_();
  const table = readTable_('Pricing', true);
  const now = nowIso_();
  const add = [];
  value.plans.forEach(function (p) {
    let row = null;
    table.rows.forEach(function (r) {
      if ((r.rec.planId || r.rec.id) === p.planId && !row) row = r;
    });
    const rec = { planId: p.planId, title: p.title, months: p.months, amountPaise: p.amountPaise, highlight: p.highlight === true, updatedAt: now };
    if (row) updateRow_('Pricing', row, rec);
    else {
      rec.id = p.planId;
      rec.createdAt = now;
      add.push(rec);
    }
  });
  appendRecords_('Pricing', add);
  setSetting_('pricingMeta', { bestValueLabel: value.bestValueLabel, bonuses: value.bonuses });
}

function pricingInputOf_(cfg) {
  return {
    bestValueLabel: cfg.bestValueLabel,
    plans: cfg.plans.map(function (p) { return { planId: p.planId, title: p.title, months: p.months, amountPaise: p.amountPaise, highlight: p.highlight }; }),
    bonuses: cfg.bonuses,
  };
}

function hGetPricingConfig_(req) {
  requireAdmin_(req);
  return { status: 200, data: freshSnapshot_().pricing };
}

function hPutPricing_(req) {
  requireAdmin_(req);
  const value = validatePricing_(req.body);
  withLock_(function () {
    const before = pricingInputOf_(freshSnapshot_().pricing);
    applyPricing_(value);
    recordHistory_('pricing', null, 'update', 'Updated plan prices', before, value);
  });
  contentChanged_();
  return { status: 200, data: freshSnapshot_().pricing };
}

/* ---------------------------------------------------------- offers ------- */

function validateOffer_(body) {
  requireBody_(body);
  const issues = [];
  const out = {
    active: vBool_(issues, body, 'active', { required: true, label: 'Active' }),
    name: vStr_(issues, body, 'name', { max: 80, def: '', label: 'Offer name' }),
    label: vStr_(issues, body, 'label', { max: 40, def: '', label: 'Badge text' }),
    headline: vStr_(issues, body, 'headline', { max: 140, def: '', label: 'Headline' }),
    agreedExtraMonths: vInt_(issues, body, 'agreedExtraMonths', { min: 0, max: 12, def: 0, label: 'Agreed-amount bonus months' }),
    startsAt: vDateTime_(issues, body, 'startsAt', { def: null, label: 'Start date' }),
    endsAt: vDateTime_(issues, body, 'endsAt', { def: null, label: 'End date' }),
  };
  const plans = [];
  if (!Array.isArray(body.plans) || body.plans.length !== 3) {
    issue_(issues, 'plans', 'The offer needs exactly 3 plans (1, 3 and 6 months).');
  } else {
    const seen = {};
    body.plans.forEach(function (p, i) {
      const pre = 'plans.' + i + '.';
      if (!isObj_(p)) {
        issue_(issues, 'plans.' + i, 'Each plan must be an object.');
        return;
      }
      const planId = vEnum_(issues, p, 'planId', PLAN_IDS_, { required: true, prefix: pre, label: 'Plan' });
      if (planId && seen[planId]) issue_(issues, pre + 'planId', 'Plan ' + planId + ' is listed twice.');
      if (planId) seen[planId] = true;
      plans.push({
        planId: planId,
        extraMonths: vInt_(issues, p, 'extraMonths', { min: 0, max: 12, def: 0, prefix: pre, label: 'Bonus months' }),
        oldPricePaise: vInt_(issues, p, 'oldPricePaise', { min: 100, max: AGREED_MAX_PAISE_, nullable: true, def: null, prefix: pre, label: 'Old price' }),
      });
    });
  }
  const s = body.strip === undefined || body.strip === null ? {} : body.strip;
  if (!isObj_(s)) issue_(issues, 'strip', 'Strip must be an object.');
  out.strip = {
    desktopImage: vImage_(issues, s, 'desktopImage', { prefix: 'strip.', label: 'Desktop image' }),
    desktopImagePublicId: vStr_(issues, s, 'desktopImagePublicId', { max: 300, prefix: 'strip.', def: '' }),
    mobileImage: vImage_(issues, s, 'mobileImage', { prefix: 'strip.', label: 'Mobile image' }),
    mobileImagePublicId: vStr_(issues, s, 'mobileImagePublicId', { max: 300, prefix: 'strip.', def: '' }),
    alt: vStr_(issues, s, 'alt', { max: 200, prefix: 'strip.', def: '', label: 'Alt text' }),
    linkUrl: vLink_(issues, s, 'linkUrl', { prefix: 'strip.', label: 'Link' }),
  };
  if (out.startsAt && out.endsAt && ms_(out.endsAt) <= ms_(out.startsAt)) issue_(issues, 'endsAt', 'The end date must be after the start date.');
  finish_(issues);
  out.plans = plans.sort(function (a, b) { return PLAN_IDS_.indexOf(a.planId) - PLAN_IDS_.indexOf(b.planId); });
  return out;
}

function applyOffer_(value) {
  assertLocked_();
  const table = readTable_('Offers', true);
  const now = nowIso_();
  let row = null;
  table.rows.forEach(function (r) {
    if (r.rec.id === 'current' && !row) row = r;
  });
  if (!row && table.rows.length) row = table.rows[0];
  const rec = {
    active: value.active === true, name: value.name, label: value.label, headline: value.headline, plans: value.plans,
    agreedExtraMonths: value.agreedExtraMonths, strip: value.strip, startsAt: value.startsAt || null, endsAt: value.endsAt || null, updatedAt: now,
  };
  if (row) updateRow_('Offers', row, rec);
  else {
    rec.id = 'current';
    rec.createdAt = now;
    appendRecord_('Offers', rec);
  }
}

function hGetOffer_(req) {
  requireAdmin_(req);
  return { status: 200, data: freshSnapshot_().offer };
}

function hPutOffer_(req) {
  requireAdmin_(req);
  const value = validateOffer_(req.body);
  withLock_(function () {
    const before = freshSnapshot_().offer;
    applyOffer_(value);
    recordHistory_('pricing-offer', null, 'update', (value.active ? 'Updated offer “' : 'Saved inactive offer “') + (value.name || 'Offer') + '”', before, value);
  });
  contentChanged_();
  return { status: 200, data: freshSnapshot_().offer };
}

/* ---------------------------------------------------- heroes & popup ----- */

function validateHero_(issues, h, path, isSlide) {
  if (!isObj_(h)) {
    issue_(issues, path, 'Hero image is required.');
    return null;
  }
  const o = {
    image: vImage_(issues, h, 'image', { required: true, prefix: path + '.', label: isSlide ? 'Slide image' : 'Hero image' }),
    alt: vStr_(issues, h, 'alt', { max: 200, prefix: path + '.', def: '', label: 'Alt text' }),
  };
  const pid = vStr_(issues, h, 'publicId', { max: 300, prefix: path + '.', def: '' });
  if (pid) o.publicId = pid;
  return o;
}

function hGetHeroes_(req) {
  requireAdmin_(req);
  return { status: 200, data: freshSnapshot_().heroes };
}

function hPutHeroes_(req) {
  requireAdmin_(req);
  const body = requireBody_(req.body);
  const issues = [];
  const value = {
    homeHero: validateHero_(issues, body.homeHero, 'homeHero'),
    checkoutHero: validateHero_(issues, body.checkoutHero, 'checkoutHero'),
    classesSlides: [],
  };
  if (!Array.isArray(body.classesSlides) || body.classesSlides.length < 1 || body.classesSlides.length > 8) {
    issue_(issues, 'classesSlides', 'Add between 1 and 8 classes slides.');
  } else {
    body.classesSlides.forEach(function (s, i) {
      value.classesSlides.push(validateHero_(issues, s, 'classesSlides.' + i, true));
    });
  }
  finish_(issues);
  const out = heroesOut_(value);
  withLock_(function () {
    const before = freshSnapshot_().heroes;
    setSetting_('heroes', out);
    recordHistory_('heroes', null, 'update', 'Updated hero images', before, out);
  });
  contentChanged_();
  return { status: 200, data: freshSnapshot_().heroes };
}

function hPutPopup_(req) {
  requireAdmin_(req);
  const body = requireBody_(req.body);
  const issues = [];
  const value = {
    enabled: vBool_(issues, body, 'enabled', { required: true, label: 'Enabled' }),
    showWith: vEnum_(issues, body, 'showWith', ['always', 'offer'], { def: 'always', label: 'Show with' }),
    desktopImage: vImage_(issues, body, 'desktopImage', { label: 'Desktop image' }),
    mobileImage: vImage_(issues, body, 'mobileImage', { label: 'Mobile image' }),
    altText: vStr_(issues, body, 'altText', { max: 200, def: '', label: 'Alt text' }),
    linkUrl: vLink_(issues, body, 'linkUrl', { label: 'Link' }),
    buttonText: vStr_(issues, body, 'buttonText', { max: 30, def: '', label: 'Button text' }),
  };
  if (value.enabled && !value.desktopImage) issue_(issues, 'desktopImage', 'Add a desktop image before turning the popup on.');
  finish_(issues);
  value.updatedAt = nowIso_();
  withLock_(function () {
    const before = freshSnapshot_().popupBanner;
    setSetting_('popupBanner', value);
    recordHistory_('popup-banner', null, 'update', value.enabled ? 'Turned on / updated the popup banner' : 'Updated the popup banner (off)', before, value);
  });
  contentChanged_();
  return { status: 200, data: freshSnapshot_().popupBanner };
}

/* ------------------------------------------------------- page content ---- */

function findCmsSection_(page, id) {
  for (let i = 0; i < CMS_SECTIONS_.length; i++) {
    const s = CMS_SECTIONS_[i];
    if (s.page === page && s.id === id) return s;
  }
  return null;
}

const MARKS_RE_ = /\*\*[^*\n]+\*\*|(^|[^*])\*[^*\s][^*\n]*\*(?!\*)/;
const KEY_RE_ = /^[A-Za-z0-9_.-]{1,60}$/;

function vCmsText_(issues, path, v, limit, required, allowMarks, label) {
  if (v === undefined || v === null) {
    if (required) issue_(issues, path, label + ' is required.');
    return undefined;
  }
  if (typeof v !== 'string') {
    issue_(issues, path, label + ' must be text.');
    return undefined;
  }
  const s = v.replace(/\r\n?/g, '\n');
  if (required && !s.trim()) {
    issue_(issues, path, label + ' cannot be blank.');
    return undefined;
  }
  if (limit !== null && limit !== undefined && s.length > limit) {
    issue_(issues, path, label + ' must be ' + limit + ' characters or fewer (now ' + s.length + ').');
    return undefined;
  }
  if (!allowMarks && MARKS_RE_.test(s)) {
    issue_(issues, path, label + ' cannot use **bold** or *italic* marks.');
    return undefined;
  }
  return s;
}

function vCmsItems_(issues, path, arr, lim) {
  if (!Array.isArray(arr)) {
    issue_(issues, path, 'A list is required.');
    return null;
  }
  const min = lim.minItems === null || lim.minItems === undefined ? 0 : lim.minItems;
  const max = lim.maxItems === null || lim.maxItems === undefined ? 50 : lim.maxItems;
  if (arr.length < min || arr.length > max) {
    issue_(issues, path, min === max ? 'Exactly ' + min + ' items are required.' : 'Between ' + min + ' and ' + max + ' items are required.');
    return null;
  }
  return arr;
}

function validateStructured_(issues, sec, v, path) {
  const lim = sec.limits || {};
  const marks = true; // structured copy is rendered through RenderMarks on the live site
  if (!isObj_(v)) {
    issue_(issues, path, 'Section "' + sec.label + '" must be an object.');
    return null;
  }
  const notUsed = function (k) {
    if (v[k] !== undefined && v[k] !== null && v[k] !== '') issue_(issues, path + '.' + k, '"' + k + '" is not used in this section.');
  };
  if (sec.type === 'cards') {
    const items = vCmsItems_(issues, path + '.items', v.items, lim);
    if (!items) return null;
    let total = 0;
    const out = items.map(function (it, i) {
      const p = path + '.items.' + i;
      if (!isObj_(it)) {
        issue_(issues, p, 'Each card must be an object.');
        return null;
      }
      const title = vCmsText_(issues, p + '.title', it.title, lim.title, true, marks, 'Card title');
      const text = vCmsText_(issues, p + '.text', it.text, lim.text, true, marks, 'Card text');
      total += title ? title.length : 0;
      return { title: title, text: text };
    });
    if (lim.totalTitle && total > lim.totalTitle) issue_(issues, path + '.items', 'All titles together must be ' + lim.totalTitle + ' characters or fewer (now ' + total + ').');
    return { items: out };
  }
  if (sec.type === 'facts') {
    const items = vCmsItems_(issues, path + '.items', v.items, lim);
    if (!items) return null;
    return {
      items: items.map(function (it, i) {
        const p = path + '.items.' + i;
        if (!isObj_(it)) {
          issue_(issues, p, 'Each fact must be an object.');
          return null;
        }
        return {
          value: vCmsText_(issues, p + '.value', it.value, lim.value, true, false, 'Fact value'),
          label: vCmsText_(issues, p + '.label', it.label, lim.label, true, false, 'Fact label'),
        };
      }),
    };
  }
  if (sec.type === 'story') {
    const out = {};
    if (lim.greeting === null) notUsed('greeting');
    else if (v.greeting !== undefined && v.greeting !== null && v.greeting !== '') out.greeting = vCmsText_(issues, path + '.greeting', v.greeting, lim.greeting, false, marks, 'Greeting');
    const paras = vCmsItems_(issues, path + '.paragraphs', v.paragraphs, { minItems: lim.minParagraphs, maxItems: lim.maxParagraphs });
    if (!paras) return null;
    out.paragraphs = paras.map(function (p, i) { return vCmsText_(issues, path + '.paragraphs.' + i, p, lim.paragraph, true, marks, 'Paragraph'); });
    if (lim.quote === null) notUsed('quote');
    else if (v.quote !== undefined && v.quote !== null && v.quote !== '') out.quote = vCmsText_(issues, path + '.quote', v.quote, lim.quote, false, marks, 'Quote');
    return out;
  }
  if (sec.type === 'list') {
    const out = {};
    ['heading', 'intro'].forEach(function (k) {
      if (lim[k] === null) notUsed(k);
      else if (v[k] !== undefined && v[k] !== null && v[k] !== '') out[k] = vCmsText_(issues, path + '.' + k, v[k], lim[k], false, marks, k === 'heading' ? 'Heading' : 'Intro');
    });
    const items = vCmsItems_(issues, path + '.items', v.items, lim);
    if (!items) return null;
    out.items = items.map(function (x, i) { return vCmsText_(issues, path + '.items.' + i, x, lim.item, true, marks, 'List item'); });
    return out;
  }
  if (sec.type === 'sections') {
    const items = vCmsItems_(issues, path + '.items', v.items, { minItems: lim.count, maxItems: lim.count });
    if (!items) return null;
    return {
      items: items.map(function (it, i) {
        const p = path + '.items.' + i;
        if (!isObj_(it)) {
          issue_(issues, p, 'Each section must be an object.');
          return null;
        }
        const pts = Array.isArray(it.points) ? it.points : null;
        if (!pts || pts.length > (lim.maxPoints || 10)) issue_(issues, p + '.points', 'Up to ' + (lim.maxPoints || 10) + ' points are allowed.');
        return {
          icon: vCmsText_(issues, p + '.icon', it.icon === undefined ? '' : it.icon, lim.icon, false, false, 'Icon') || '',
          heading: vCmsText_(issues, p + '.heading', it.heading, lim.heading, true, marks, 'Heading'),
          paragraph: vCmsText_(issues, p + '.paragraph', it.paragraph === undefined ? '' : it.paragraph, lim.paragraph, false, marks, 'Paragraph') || '',
          points: (pts || []).map(function (x, j) { return vCmsText_(issues, p + '.points.' + j, x, lim.point, true, marks, 'Point'); }),
        };
      }),
    };
  }
  issue_(issues, path, 'Unsupported section type.');
  return null;
}

function validateContact_(issues, c) {
  if (!isObj_(c)) {
    issue_(issues, 'contact', 'Contact details must be an object.');
    return null;
  }
  const s = c.socials === undefined ? {} : c.socials;
  if (!isObj_(s)) issue_(issues, 'contact.socials', 'Social links must be an object.');
  const social = function (k) {
    const v = vLink_(issues, s, k, { prefix: 'contact.socials.', label: k + ' link' });
    if (v && v.charAt(0) === '/') issue_(issues, 'contact.socials.' + k, k + ' link must start with https://');
    return v || '';
  };
  const out = {
    phone: vStr_(issues, c, 'phone', { required: true, max: 30, pattern: PHONE_RE_, prefix: 'contact.', label: 'Phone', patternMsg: 'Phone may only contain digits, spaces, + - and brackets.' }),
    email: vStr_(issues, c, 'email', { required: true, max: 254, pattern: EMAIL_RE_, prefix: 'contact.', label: 'Email', patternMsg: 'Enter a valid email address.' }),
    socials: { instagram: social('instagram'), facebook: social('facebook'), youtube: social('youtube'), linkedin: social('linkedin') },
  };
  const wa = vStr_(issues, c, 'whatsapp', { max: 30, pattern: PHONE_RE_, prefix: 'contact.', label: 'WhatsApp', def: '' });
  if (wa) out.whatsapp = wa;
  const ih = vStr_(issues, c, 'instagramHandle', { max: 60, prefix: 'contact.', label: 'Instagram handle', def: '' });
  if (ih) out.instagramHandle = ih;
  return out;
}

/** Validates a PUT /page-content/:page body → clean bucket. */
function validatePageInput_(page, body) {
  requireBody_(body);
  const issues = [];
  const out = { images: {}, galleries: {}, text: {}, offerText: {} };
  const images = body.images === undefined || body.images === null ? {} : body.images;
  if (!isObj_(images)) issue_(issues, 'images', 'images must be an object.');
  else {
    const keys = Object.keys(images);
    if (keys.length > 80) issue_(issues, 'images', 'Too many images (max 80).');
    keys.forEach(function (k) {
      if (!KEY_RE_.test(k)) return issue_(issues, 'images', 'Invalid image key "' + k.slice(0, 40) + '".');
      const v = images[k];
      if (v === '' || v === null) return;
      if (typeof v !== 'string' || !isImageRef_(v.trim())) return issue_(issues, 'images.' + k, 'Image "' + k + '" must be a site path (/images/…) or an https:// link.');
      out.images[k] = v.trim();
    });
  }
  const galleries = body.galleries === undefined || body.galleries === null ? {} : body.galleries;
  if (!isObj_(galleries)) issue_(issues, 'galleries', 'galleries must be an object.');
  else {
    const keys = Object.keys(galleries);
    if (keys.length > 20) issue_(issues, 'galleries', 'Too many galleries (max 20).');
    keys.forEach(function (k) {
      if (!KEY_RE_.test(k)) return issue_(issues, 'galleries', 'Invalid gallery key "' + k.slice(0, 40) + '".');
      const arr = galleries[k];
      if (!Array.isArray(arr) || arr.length > 60) return issue_(issues, 'galleries.' + k, 'Gallery "' + k + '" must be a list of up to 60 items.');
      out.galleries[k] = arr.map(function (it, i) {
        const p = 'galleries.' + k + '.' + i + '.';
        if (!isObj_(it)) {
          issue_(issues, p.slice(0, -1), 'Each gallery item must be an object.');
          return null;
        }
        const item = { src: vImage_(issues, it, 'src', { required: true, prefix: p, label: 'Media link' }) };
        const alt = vStr_(issues, it, 'alt', { max: 300, prefix: p, def: '' });
        if (alt) item.alt = alt;
        const caption = vStr_(issues, it, 'caption', { max: 300, prefix: p, def: '' });
        if (caption) item.caption = caption;
        const type = vEnum_(issues, it, 'type', ['image', 'video'], { prefix: p });
        if (type) item.type = type;
        const poster = vImage_(issues, it, 'poster', { prefix: p, label: 'Poster' });
        if (poster) item.poster = poster;
        const pid = vStr_(issues, it, 'publicId', { max: 300, prefix: p, def: '' });
        if (pid) item.publicId = pid;
        return item;
      });
    });
  }
  const text = body.text === undefined || body.text === null ? {} : body.text;
  if (!isObj_(text)) issue_(issues, 'text', 'text must be an object.');
  else {
    Object.keys(text).forEach(function (sid) {
      const sec = findCmsSection_(page, sid);
      if (!sec) return issue_(issues, 'text.' + sid, 'Unknown section "' + sid.slice(0, 60) + '" for page ' + page + '.');
      const v = text[sid];
      if (sec.type === 'fields') {
        if (!isObj_(v)) return issue_(issues, 'text.' + sid, 'Section "' + sec.label + '" must be an object.');
        const clean = {};
        Object.keys(v).forEach(function (fid) {
          let def = null;
          sec.fields.forEach(function (f) {
            if (f[0] === fid) def = f;
          });
          if (!def) return issue_(issues, 'text.' + sid + '.' + fid, 'Unknown field "' + fid.slice(0, 60) + '" in section "' + sec.label + '".');
          const flags = def[4] || {};
          const raw = v[fid];
          if (raw === undefined || raw === null) return; // not overridden
          if (typeof raw === 'string' && raw.trim() === '') {
            // optional field: an explicit '' hides it; required field: blank = use the default
            if (!def[3]) clean[fid] = '';
            return;
          }
          const s = vCmsText_(issues, 'text.' + sid + '.' + fid, raw, def[2], def[3], flags.marks === true, '"' + def[1] + '"');
          if (s !== undefined) clean[fid] = s;
        });
        if (Object.keys(clean).length) out.text[sid] = clean;
      } else {
        const s = validateStructured_(issues, sec, v, 'text.' + sid);
        if (s) out.text[sid] = s;
      }
    });
  }
  const offerText = body.offerText === undefined || body.offerText === null ? {} : body.offerText;
  if (!isObj_(offerText)) issue_(issues, 'offerText', 'offerText must be an object.');
  else {
    Object.keys(offerText).forEach(function (sid) {
      const sec = findCmsSection_(page, sid);
      const v = offerText[sid];
      if (!sec || sec.type !== 'fields') return issue_(issues, 'offerText.' + sid, 'Section "' + sid.slice(0, 60) + '" has no offer-time text.');
      if (!isObj_(v)) return issue_(issues, 'offerText.' + sid, 'Offer text must be an object.');
      const clean = {};
      Object.keys(v).forEach(function (fid) {
        let def = null;
        sec.fields.forEach(function (f) {
          if (f[0] === fid) def = f;
        });
        if (!def || !(def[4] && def[4].offer)) return issue_(issues, 'offerText.' + sid + '.' + fid, 'Field "' + fid.slice(0, 60) + '" cannot have offer-time text.');
        const s = vCmsText_(issues, 'offerText.' + sid + '.' + fid, v[fid], def[2], false, def[4].marks === true, '"' + def[1] + '" (offer)');
        if (s !== undefined && s.trim() !== '') clean[fid] = s;
      });
      if (Object.keys(clean).length) out.offerText[sid] = clean;
    });
  }
  if (body.contact !== undefined && body.contact !== null) {
    if (page !== 'site') issue_(issues, 'contact', 'Contact details can only be saved on the "site" page.');
    else out.contact = validateContact_(issues, body.contact);
  }
  finish_(issues);
  ['images', 'galleries', 'text', 'offerText'].forEach(function (k) {
    if (JSON.stringify(out[k]).length > JSON_CELL_MAX_) {
      throw httpError_(400, 'The ' + k + ' of this page are too large to save. Please shorten them.', 'VALIDATION', [{ path: k, message: 'Too large' }]);
    }
  });
  return out;
}

function pageKeyOr404_(page) {
  if (CONTENT_PAGE_KEYS_.indexOf(page) < 0) throw notFound_('Page');
  return page;
}

function applyPage_(page, value) {
  assertLocked_();
  const table = readTable_('PageContent', true);
  const now = nowIso_();
  const row = findRow_(table, page);
  const rec = { images: value.images || {}, galleries: value.galleries || {}, text: value.text || {}, offerText: value.offerText || {}, updatedAt: now };
  if (row) updateRow_('PageContent', row, rec);
  else {
    rec.id = page;
    rec.createdAt = now;
    appendRecord_('PageContent', rec);
  }
  if (page === 'site' && value.contact) setSetting_('contact', value.contact);
}

function pageView_(snap, page) {
  return pageOut_(snap.pages[page], page === 'site' ? snap.contact : null);
}

function hGetPage_(req) {
  requireAdmin_(req);
  const page = pageKeyOr404_(req.params.page);
  return { status: 200, data: pageView_(freshSnapshot_(), page) };
}

function hPutPage_(req) {
  requireAdmin_(req);
  const page = pageKeyOr404_(req.params.page);
  const value = validatePageInput_(page, req.body);
  withLock_(function () {
    const before = pageView_(freshSnapshot_(), page);
    delete before.updatedAt;
    applyPage_(page, value);
    recordHistory_('page-content', page, 'update', 'Updated ' + page + ' page content', before, value);
  });
  contentChanged_();
  return { status: 200, data: pageView_(freshSnapshot_(), page) };
}
