/* ==========================================================================
 * 10_setup.js: setup() (run once, safe to re-run) and checkSetup().
 * ========================================================================== */

/**
 * Creates every tab with its header row, seeds the live website content (first run
 * only), creates the Drive uploads folder and installs the 10-minute
 * reconcilePayments trigger. Safe to run again at any time: nothing is duplicated.
 */
function setup() {
  const report = ['Yog Sakshi Studio backend ' + VERSION_ + ': setup'];
  const ss = ss_();
  withLock_(function () {
    Object.keys(TABS_).forEach(function (tab) {
      setupTab_(ss, tab, report);
    });
    const blank = ss.getSheetByName('Sheet1');
    if (blank && blank.getLastRow() === 0 && blank.getLastColumn() === 0 && ss.getSheets().length > 1) {
      ss.deleteSheet(blank);
      report.push('Removed the empty "Sheet1" tab');
    }
    seedAll_(report);
  });
  if (/^true$/i.test(prop_('ALLOW_MOCK_PAYMENTS'))) mockSecret_();
  try {
    const f = uploadsFolder_();
    report.push('Uploads folder ready: "' + f.getName() + '"');
  } catch (e) {
    report.push('WARNING: could not create the Drive uploads folder (' + (e && e.message ? e.message : e) + ')');
  }
  try {
    installTriggers_(report);
  } catch (e) {
    report.push('WARNING: could not install the reconcilePayments trigger (' + (e && e.message ? e.message : e) + ')');
  }
  bumpContentGen_();
  report.push('Setup finished. Now run checkSetup() and then Deploy → New deployment → Web app.');
  const out = report.join('\n');
  Logger.log(out);
  return out;
}

function setupTab_(ss, tab, report) {
  let sh = ss.getSheetByName(tab);
  if (!sh) {
    sh = ss.insertSheet(tab);
    report.push('Created tab "' + tab + '"');
  }
  EXEC_.sheets[tab] = sh;
  delete EXEC_.headers[tab];
  invalidateMemo_(tab);
  const info = readHeaderInfo_(tab);
  if (!info.width) {
    const cols = TABS_[tab].cols;
    const maxCols = sh.getMaxColumns();
    if (maxCols < cols.length) sh.insertColumnsAfter(maxCols, cols.length - maxCols);
    sh.getRange(1, 1, 1, cols.length).setValues([cols.map(function (c) { return c[0]; })]);
    cols.forEach(function (c, i) {
      if (c[1] !== 'i' && c[1] !== 'n' && c[1] !== 'b') {
        const L = colLetter_(i + 1);
        sh.getRange(L + ':' + L).setNumberFormat('@');
      }
    });
    delete EXEC_.headers[tab];
    invalidateMemo_(tab);
  } else {
    const before = Object.keys(info.fieldToCol).length;
    ensureFields_(tab);
    const after = Object.keys(readHeaderInfo_(tab).fieldToCol).length;
    if (after > before) report.push('Added ' + (after - before) + ' missing column(s) to "' + tab + '"');
  }
  try {
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, Math.max(1, readHeaderInfo_(tab).width)).setFontWeight('bold');
  } catch (e) {
    /* cosmetic only */
  }
}

/** Append seed records whose id is not in the tab yet (one setValues). */
function seedCollection_(tab, recs, report) {
  const table = readTable_(tab, true);
  const key = TABS_[tab].key;
  const have = {};
  table.rows.forEach(function (r) {
    have[r.rec[key]] = true;
  });
  const add = recs.filter(function (r) { return !have[r[key]]; });
  appendRecords_(tab, add);
  if (add.length) report.push('Seeded ' + add.length + ' row(s) into "' + tab + '"');
}

function seedAll_(report) {
  const S = SEED_DATA_;
  const now = nowIso_();
  const settings = readSettings_(true).values;
  const first = !settings.seededAt;
  if (first) {
    seedCollection_('Testimonials', S.testimonials.map(function (t) {
      return {
        id: t._id, author: t.author, city: t.city || '', text: t.text, image: t.image || '', imagePublicId: t.imagePublicId || '',
        removedAt: t.removedAt || null, sourceKey: t.sourceKey || '', createdAt: t.createdAt || now, updatedAt: t.updatedAt || t.createdAt || now,
        order: typeof t.order === 'number' ? t.order : null,
      };
    }), report);
    seedCollection_('Faqs', S.faqs.map(function (f, i) {
      return { id: f._id, question: f.question, answer: f.answer, order: typeof f.order === 'number' ? f.order : i, createdAt: f.createdAt || now, updatedAt: f.updatedAt || now };
    }), report);
    seedCollection_('Blog', S.blog.map(function (b) {
      return {
        id: b._id, title: b.title, author: b.author || 'Sakshi Dubey', category: b.category || 'Meditation', excerpt: b.excerpt, content: b.content,
        image: b.image || '', imagePublicId: b.imagePublicId || '', createdAt: b.createdAt || now, updatedAt: b.updatedAt || b.createdAt || now,
      };
    }), report);
    seedCollection_('Instagram', S.instagram.map(function (p, i) {
      return { id: p._id, sourceId: p._id, url: p.url, image: p.image, alt: p.alt || '', order: typeof p.order === 'number' ? p.order : i, createdAt: now, updatedAt: now };
    }), report);
    if (!readTable_('Schedule', true).rows.length) {
      seedCollection_('Schedule', S.schedule.batches.map(function (b, i) {
        return { id: newId_(), order: i, time: b.time, info: b.info, slot: b.slot, createdAt: now, updatedAt: now };
      }), report);
    }
    if (!readTable_('Pricing', true).rows.length) {
      seedCollection_('Pricing', S.siteContent.pricing.plans.map(function (p) {
        return { id: p.planId, planId: p.planId, title: p.title, months: p.months, amountPaise: p.amountPaise, highlight: p.highlight === true, createdAt: now, updatedAt: now };
      }), report);
    }
    if (!readTable_('Offers', true).rows.length) {
      const o = defaultOffer_();
      appendRecord_('Offers', {
        id: 'current', active: false, name: o.name, label: o.label, headline: o.headline, plans: o.plans, agreedExtraMonths: 0, strip: o.strip,
        startsAt: null, endsAt: null, createdAt: now, updatedAt: now,
      });
      report.push('Seeded the (inactive) pricing offer');
    }
  }
  seedCollection_('PageContent', CONTENT_PAGE_KEYS_.map(function (k) {
    return { id: k, images: {}, galleries: {}, text: {}, offerText: {}, createdAt: now, updatedAt: null };
  }), report);
  const defaults = {
    popupBanner: S.popupBanner,
    heroes: S.siteContent.heroes,
    contact: S.siteContent.site.contact,
    pricingMeta: seedPricingMeta_(),
    scheduleDays: S.schedule.days,
  };
  Object.keys(defaults).forEach(function (k) {
    if (!hasOwn_(settings, k) || settings[k] === null || settings[k] === '') {
      setSetting_(k, defaults[k]);
      report.push('Saved default setting "' + k + '"');
    }
  });
  if (first) {
    setSetting_('seedVersion', 1);
    setSetting_('seededAt', now);
    report.push('Website content seeded from the live site');
  } else {
    report.push('Content was already seeded on ' + settings.seededAt + ' (not re-seeded)');
  }
}

function installTriggers_(report) {
  const triggers = ScriptApp.getProjectTriggers();
  let have = 0;
  triggers.forEach(function (t) {
    if (t.getHandlerFunction() === 'reconcilePayments') {
      if (have) ScriptApp.deleteTrigger(t);
      else have++;
    }
  });
  if (!have) {
    ScriptApp.newTrigger('reconcilePayments').timeBased().everyMinutes(10).create();
    report.push('Installed the reconcilePayments trigger (every 10 minutes)');
  } else {
    report.push('reconcilePayments trigger already installed');
  }
}

/** Prints a readable health report (View → Execution log). Changes nothing. */
function checkSetup() {
  const lines = ['Yog Sakshi Studio backend ' + VERSION_ + ': health check', ''];
  let problems = 0;
  const ok = function (m) { lines.push('  OK       ' + m); };
  const warn = function (m) { lines.push('  NOTE     ' + m); };
  const bad = function (m) {
    problems++;
    lines.push('  PROBLEM  ' + m);
  };
  let ss = null;
  try {
    ss = ss_();
    ok('Google Sheet: "' + ss.getName() + '"');
  } catch (e) {
    bad('This script is not attached to a Google Sheet. Open the Sheet → Extensions → Apps Script.');
  }
  lines.push('', 'Tabs:');
  if (ss) {
    Object.keys(TABS_).forEach(function (tab) {
      const sh = ss.getSheetByName(tab);
      if (!sh) return bad('Tab "' + tab + '" is missing. Run setup().');
      EXEC_.sheets[tab] = sh;
      const info = readHeaderInfo_(tab);
      const missing = TABS_[tab].cols.filter(function (c) { return info.fieldToCol[c[0]] === undefined; }).map(function (c) { return c[0]; });
      const rows = Math.max(0, sh.getLastRow() - 1);
      if (missing.length) bad('"' + tab + '" is missing column(s): ' + missing.join(', ') + '. Run setup() to add them.');
      else ok('"' + tab + '": ' + rows + ' row(s)');
    });
  }
  lines.push('', 'Content:');
  try {
    const s = freshSnapshot_();
    if (s.seededAt) ok('Seeded on ' + s.seededAt + ': ' + s.testimonials.length + ' testimonials, ' + s.faqs.length + ' FAQs, ' + s.blog.length + ' blog post(s), ' + s.schedule.batches.length + ' batches');
    else bad('Content has not been seeded. Run setup().');
    ok('Prices: ' + s.pricing.plans.map(function (p) { return p.title + ' ' + p.now; }).join(', '));
    if (offerLive_(s.offer)) warn('An offer is LIVE: "' + (s.offer.name || s.offer.headline) + '"');
  } catch (e) {
    bad('Could not read the content: ' + (e && e.message ? e.message : e));
  }
  lines.push('', 'Admin login:');
  const cfg = adminConfig_();
  if (!cfg.email) bad('Script Property ADMIN_EMAIL is not set.');
  else ok('ADMIN_EMAIL = ' + cfg.email);
  if (!cfg.password) bad('Script Property ADMIN_PASSWORD is not set.');
  else if (cfg.password.length < 8) bad('ADMIN_PASSWORD is too short (use at least 12 characters).');
  else if (cfg.password === 'ChangeMe123!') bad('ADMIN_PASSWORD is still the example password. Choose your own.');
  else if (cfg.password.length < 12) warn('ADMIN_PASSWORD works, but 12+ characters is safer.');
  else ok('ADMIN_PASSWORD is set (' + cfg.password.length + ' characters)');
  lines.push('', 'Payments:');
  const pm = paymentMode_();
  if (pm.mode === 'live') ok('Razorpay LIVE keys: real payments are ON');
  else if (pm.mode === 'test') warn('Razorpay TEST keys: checkout works but no real money moves. Switch to live keys when ready.');
  else if (pm.mode === 'mock') warn('ALLOW_MOCK_PAYMENTS=true: fake "test payment" mode for testing only. Remove it before going live.');
  else bad('Online payments are OFF: add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET. Until then the website asks clients to book on WhatsApp.');
  if (prop_('RAZORPAY_KEY_ID') && !/^rzp_(test|live)_[A-Za-z0-9]+$/.test(prop_('RAZORPAY_KEY_ID'))) bad('RAZORPAY_KEY_ID does not look like a Razorpay key (it starts with rzp_test_ or rzp_live_).');
  if (prop_('RAZORPAY_KEY_ID') && !prop_('RAZORPAY_KEY_SECRET')) bad('RAZORPAY_KEY_SECRET is missing.');
  lines.push('', 'Email:');
  ok('Notifications go to ' + studioEmail_() + (prop_('STUDIO_NOTIFY_EMAIL') ? '' : ' (set STUDIO_NOTIFY_EMAIL to change)'));
  try {
    const q = MailApp.getRemainingDailyQuota();
    if (q < 10) warn('Only ' + q + ' emails left today (Google limit, resets daily).');
    else ok(q + ' emails left today');
  } catch (e) {
    bad('Email permission missing. Run setup() and allow access.');
  }
  lines.push('', 'Automation:');
  try {
    const t = ScriptApp.getProjectTriggers().filter(function (x) { return x.getHandlerFunction() === 'reconcilePayments'; });
    if (t.length) ok('reconcilePayments runs every 10 minutes');
    else bad('The reconcilePayments trigger is missing. Run setup().');
  } catch (e) {
    bad('Could not list triggers: ' + (e && e.message ? e.message : e));
  }
  try {
    const id = prop_('UPLOADS_FOLDER_ID');
    if (!id) bad('The uploads folder has not been created. Run setup().');
    else ok('Uploads folder: "' + DriveApp.getFolderById(id).getName() + '"');
  } catch (e) {
    bad('The uploads folder cannot be opened. Run setup() again.');
  }
  try {
    const k = 'health:' + hexId_(6);
    cache_().put(k, 'ok', 60);
    if (cache_().get(k) === 'ok') ok('Cache works');
    else bad('Cache is not working');
  } catch (e) {
    bad('Cache is not working: ' + (e && e.message ? e.message : e));
  }
  lines.push('', problems ? problems + ' problem(s) to fix (see PROBLEM lines above).' : 'ALL GOOD. If you changed the code, deploy a new version (Deploy → Manage deployments → Edit → New version).');
  const out = lines.join('\n');
  Logger.log(out);
  return out;
}
