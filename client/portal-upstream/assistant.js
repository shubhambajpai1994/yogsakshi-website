/* ==========================================================================
   Yog Sakshi — Studio assistant
   Answers everyday questions about the studio from the Sheet's data.
   Runs entirely in the browser: no AI service, nothing is sent anywhere.
   Understands simple English and Hinglish ("who renewed this week",
   "is mahine kitna business hua", "kon naya aaya", "Priya ka plan").
   ========================================================================== */
(function (root) {
  'use strict';

  /* ---------- small helpers ---------- */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONFULL = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const pd = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const days = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
  const plural = (n, w, pl) => n + ' ' + (n === 1 ? w : (pl || w + 's'));
  function money(n) {
    n = Math.round(Number(n) || 0); const s = String(Math.abs(n));
    const out = s.length > 3 ? s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3) : s;
    return (n < 0 ? '-' : '') + '₹' + out;
  }
  function fd(isoStr, ty) {
    const d = pd(isoStr); if (!d) return '—';
    return d.getDate() + ' ' + MON[d.getMonth()] + (ty && d.getFullYear() !== ty ? ' ' + d.getFullYear() : '');
  }
  const has = (q, re) => re.test(q);

  /* ---------- time periods ---------- */
  const monday = (d) => add(d, -((d.getDay() + 6) % 7));
  function period(from, to, label) { return { from: iso(from), to: iso(to), label: label }; }
  function parsePeriod(q, today, future) {
    const t = pd(today); let m;
    if (has(q, /\b(today|aaj|aj)\b/)) return period(t, t, 'today');
    if (has(q, /\byesterday\b/)) return period(add(t, -1), add(t, -1), 'yesterday');
    if (has(q, /\btomorrow\b/)) return period(add(t, 1), add(t, 1), 'tomorrow');
    if (has(q, /\bkal\b/)) return future ? period(add(t, 1), add(t, 1), 'tomorrow') : period(add(t, -1), add(t, -1), 'yesterday');
    if ((m = /\b(?:next|agle|aane wale|coming)\s+(\d{1,3})\s*(?:days?|din)\b/.exec(q))) return period(t, add(t, +m[1] - 1), 'next ' + m[1] + ' days');
    if ((m = /\b(\d{1,3})\s*(?:days?|din)\b/.exec(q))) {
      const n = +m[1];
      return future ? period(t, add(t, n - 1), 'next ' + plural(n, 'day')) : period(add(t, -(n - 1)), t, 'last ' + plural(n, 'day'));
    }
    if ((m = /\b(\d{1,2})\s*(?:weeks?|hafte|hafton|hafta)\b/.exec(q))) {
      const n = +m[1] * 7;
      return future ? period(t, add(t, n - 1), 'next ' + plural(+m[1], 'week')) : period(add(t, -(n - 1)), t, 'last ' + plural(+m[1], 'week'));
    }
    if ((m = /\b(\d{1,2})\s*(?:months?|mahine|mahino|mahina)\b/.exec(q))) {
      const n = +m[1];
      return future ? period(t, add(new Date(t.getFullYear(), t.getMonth() + n, t.getDate()), -1), 'next ' + plural(n, 'month'))
        : period(add(new Date(t.getFullYear(), t.getMonth() - n, t.getDate()), 1), t, 'last ' + plural(n, 'month'));
    }
    if (has(q, /\b(next|agle|agla|aane wale)\s*(week|hafte|hafta)\b/)) { const s = add(monday(t), 7); return period(s, add(s, 6), 'next week'); }
    if (has(q, /\b(last|previous|pichle|pichhle|pichla|pichhla|past)\s*(week|hafte|hafta)\b/)) { const s = add(monday(t), -7); return period(s, add(s, 6), 'last week'); }
    if (has(q, /\b(this|is|iss|current)\s*(week|hafte|hafta)\b|\bweek\b|\bhafte\b/)) {
      const s = monday(t); return future ? period(t, add(s, 6), 'this week') : period(s, t, 'this week');
    }
    if (has(q, /\b(next|agle|agla)\s*(month|mahine|mahina)\b/)) return period(new Date(t.getFullYear(), t.getMonth() + 1, 1), new Date(t.getFullYear(), t.getMonth() + 2, 0), 'next month');
    if (has(q, /\b(last|previous|pichle|pichhle|pichla|pichhla|past)\s*(month|mahine|mahina)\b/)) {
      const s = new Date(t.getFullYear(), t.getMonth() - 1, 1); return period(s, new Date(t.getFullYear(), t.getMonth(), 0), MON[s.getMonth()] + ' ' + s.getFullYear());
    }
    if (has(q, /\b(this|is|iss|current)\s*(month|mahine|mahina)\b|\bmonth\b|\bmahine\b/)) {
      const s = new Date(t.getFullYear(), t.getMonth(), 1);
      return future ? period(t, new Date(t.getFullYear(), t.getMonth() + 1, 0), 'this month') : period(s, t, 'this month');
    }
    if (has(q, /\b(last|previous|pichle|pichhle|pichla)\s*(year|saal|sal)\b/)) return period(new Date(t.getFullYear() - 1, 0, 1), new Date(t.getFullYear() - 1, 11, 31), String(t.getFullYear() - 1));
    if (has(q, /\b(this|is|iss|current)\s*(year|saal|sal)\b/)) return period(new Date(t.getFullYear(), 0, 1), t, 'this year');
    if ((m = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b(?:\s+(\d{4}))?/.exec(q))) {
      const mi = MONFULL.findIndex((x) => x.indexOf(m[1].slice(0, 3)) === 0);
      if (mi >= 0 && (m[1] !== 'may' || m[2] || /\b(in|of|during|for|me|mein)\s+may\b|\bmay\s+(month|mahine|me|mein|ka|ki|ke)\b/.test(q))) {
        let y = m[2] ? +m[2] : t.getFullYear();
        if (!m[2] && !future && mi > t.getMonth()) y--;
        if (!m[2] && future && mi < t.getMonth()) y++;
        return period(new Date(y, mi, 1), new Date(y, mi + 1, 0), MON[mi] + ' ' + y);
      }
    }
    if (has(q, /\b(few days|kuch din\w*|kuchh din\w*|recent\w*|haal hi|abhi abhi|lately)\b/)) return period(add(t, -6), t, 'last 7 days');
    return null;
  }
  const inP = (dateIso, p) => !!dateIso && dateIso >= p.from && dateIso <= p.to;
  function prevPeriod(p) {
    const f = pd(p.from), e = pd(p.to);
    if (f.getDate() === 1) {   // a calendar month (or this month so far): compare with the same days of the month before
      const pf = new Date(f.getFullYear(), f.getMonth() - 1, 1);
      const last = new Date(f.getFullYear(), f.getMonth(), 0).getDate();
      const sameMonth = e.getMonth() === f.getMonth() && e.getFullYear() === f.getFullYear();
      const pe = sameMonth ? new Date(pf.getFullYear(), pf.getMonth(), Math.min(e.getDate(), last)) : add(f, -1);
      return period(pf, pe, MON[pf.getMonth()] + (sameMonth && e.getDate() < new Date(e.getFullYear(), e.getMonth() + 1, 0).getDate() ? ' (same days)' : ''));
    }
    const n = days(p.to, p.from) + 1, to = add(f, -1);
    return period(add(to, -(n - 1)), to, 'the ' + plural(n, 'day') + ' before');
  }

  /* ---------- reading the data ---------- */
  const ACTIVE = ['Active', 'Active (renewed)', 'Expiring soon'];
  const regular = (r) => r.plan !== 'Demo';
  function latestByRef(rows) {
    const map = {};
    rows.forEach((r, i) => { if (r.ref && regular(r) && r.verified) map[r.ref] = Object.assign({ _i: i }, r); });
    return Object.keys(map).map((k) => map[k]);
  }
  function currentMembers(rows) { return latestByRef(rows).filter((r) => ACTIVE.indexOf(r.status) >= 0); }

  function findBatch(q, batches) {
    const want = /\bbatch\b|\b(am|pm)\b|\d{1,2}[:.]\d{2}|\bmorning\b|\bsubah\b|\bevening\b|\bshaam\b|\bsham\b/.test(q);
    if (!want) return null;
    let m = /\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\b/.exec(q.replace(/\b\d{1,3}\s*(days?|din|weeks?|months?)\b/g, ''));
    if (m && (m[2] || m[3] || /batch/.test(q))) {
      const hh = +m[1], mm = m[2] || '00';
      const hit = batches.filter((b) => { const x = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(b.name); return x && +x[1] === hh && x[2] === mm && (!m[3] || x[3].toLowerCase() === m[3]); });
      if (hit.length) return hit;
    }
    if (/\bmorning\b|\bsubah\b/.test(q)) return batches.filter((b) => /AM/i.test(b.name));
    if (/\bevening\b|\bshaam\b|\bsham\b/.test(q)) return batches.filter((b) => /PM/i.test(b.name));
    const byTrainer = batches.filter((b) => b.trainer && q.indexOf(b.trainer.toLowerCase().split(' ')[0]) >= 0);
    return byTrainer.length ? byTrainer : null;
  }

  const STOP = new Set(('the a an and or of in on at to for from with who whom whose what when where which how many much is are was were did do does has have had ' +
    'kya kab kaun kon kis kiska kiski kiske kitna kitne kitni hai hain tha the ho hua hue hui ka ki ke ko se me mein par aur bhi wala wali wale ' +
    'renew renewal new naya demo plan member members batch batches business total active class classes leave all show list give tell me my our ' +
    'old top test yes no ok okay hi hello hey thanks thank please plz sir maam bhai yog sakshi studio').split(/\s+/));
  function findMembers(q, rows) {
    const words = q.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
    const seen = {}, hits = [];
    rows.forEach((r) => {
      if (!r.name || seen[r.ref || r.name]) return;
      const full = r.name.toLowerCase();
      const parts = full.split(/\s+/);
      const fullHit = q.indexOf(full) >= 0;
      const firstHit = parts[0].length >= 3 && !STOP.has(parts[0]) && words.indexOf(parts[0]) >= 0;
      const refHit = r.ref && q.indexOf(r.ref.toLowerCase()) >= 0;
      if (fullHit || firstHit || refHit) { seen[r.ref || r.name] = 1; hits.push({ r: r, score: refHit ? 3 : fullHit ? 2 : 1 }); }
    });
    const best = Math.max(0, ...hits.map((x) => x.score));
    return hits.filter((x) => x.score === best).map((x) => x.r);
  }

  /* ---------- answers ---------- */
  function chipsFor(kind) {
    const all = {
      renew: ['New joins this week', 'Business this month', 'Whose plan ends in 7 days?'],
      new: ['Who renewed this week?', 'Demos this week', 'Business this month'],
      business: ['Business last month', 'Who renewed this week?', 'New joins this month'],
      expiring: ['Expired, not renewed', 'Who renewed this week?', 'Business this month'],
      expired: ['Whose plan ends in 7 days?', 'Who renewed this month?', 'Active members by batch'],
      demo: ['New joins this week', 'Waiting for verification', 'Business this month'],
      pending: ['Business this month', 'New joins this week', 'Whose plan ends in 7 days?'],
      general: ['Who renewed this week?', 'New joins this week', 'Business this month', 'Profit this month', 'Which batch is in loss?', 'Whose plan ends in 7 days?', 'Expired, not renewed', 'Active members by batch']
    };
    return all[kind] || all.general;
  }
  const item = (r, sub, right, tone) => ({ name: r.name, ref: r.ref, sub: sub, right: right, tone: tone || '' });
  const by = (k, desc) => (a, b) => (a[k] < b[k] ? (desc ? 1 : -1) : a[k] > b[k] ? (desc ? -1 : 1) : 0);

  function answer(text, data) {
    const q0 = String(text || '').trim();
    const q = ' ' + q0.toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ') + ' ';
    const t = data.today, ty = pd(t).getFullYear();
    const rows = data.rows || [];
    const isCount = /\b(how many|kitne|kitni|count|number of|total)\b/.test(q);

    if (!q0 || /^\s*(hi|hello|hey|namaste|hii+|help|menu|start|\?)\s*$/.test(q)) {
      return { kind: 'help', title: 'Studio assistant', text: 'Ask me about renewals, new joins, business, profit, expenses, plans ending, batches or any member by name. I read your Sheet directly — nothing leaves the portal.', chips: chipsFor('general') };
    }

    // a member by name
    const who = findMembers(q, rows);
    if (who.length === 1 || (who.length > 1 && who.length <= 6)) {
      if (who.length > 1) {
        return { kind: 'pick', title: 'Which one?', text: 'I found ' + who.length + ' members with that name.',
          items: who.map((r) => item(r, [r.ref, r.batch, r.status].filter(Boolean).join(' · '), '')), pick: true };
      }
      const r0 = who[0];
      const mine = rows.filter((r) => (r.ref && r.ref === r0.ref) || (!r0.ref && r.name === r0.name));
      const cur = latestByRef(mine)[0] || mine[mine.length - 1];
      const paid = mine.filter((r) => r.verified);
      const dl = cur.end ? days(cur.end, t) : null;
      return { kind: 'member', title: cur.name, member: {
        ref: cur.ref, status: cur.status, plan: cur.plan, batch: cur.batch, flex: cur.flex, service: cur.service, city: cur.city, phone: cur.phone,
        start: cur.start, end: cur.end, daysLeft: dl, totalPaid: paid.reduce((a, r) => a + (r.fee || 0), 0), payments: paid.length,
        renewals: paid.filter((r) => r.type === 'Renewal').length, since: (mine.map((r) => r.start || r.payDate).filter(Boolean).sort()[0]) || '',
        history: paid.filter((r) => r.fee > 0).sort(by('payDate', true)).map((r) => ({ row: r.row, date: r.payDate, plan: r.plan, fee: r.fee, mode: r.mode, type: r.type }))
      }, text: '', chips: [] };
    }

    // finance: profit, expenses, trainer pay, batch profitability (needs the Finance data)
    if (FIN_RE.test(q)) {
      if (!data.finance) return { kind: 'needFinance' };
      return financeAnswer(q, data, ty);
    }

    if (has(q, /\b(invoice|invoices|bill|receipt)\b/)) {
      return { kind: 'help', title: 'Invoices', text: 'Type the member’s name (e.g. “Priya invoice”) and I’ll show their card with a Latest invoice button. All their invoices are in Members → tap the name → Invoices.', chips: [] };
    }

    // pending verification
    if (has(q, /\b(pending|verify|verification|unverified|tick|not activated|activate)\b/) && !has(q, /\bleave|chutti|chhutti\b/)) {
      const list = rows.filter((r) => !r.verified).sort(by('payDate', true));
      const amt = list.reduce((a, r) => a + (r.fee || 0), 0);
      return { kind: 'pending', title: 'Waiting for verification', big: list.length, bigLabel: list.length === 1 ? 'payment' : 'payments',
        text: list.length ? money(amt) + ' in total. Verify them in “Verify payments”.' : 'Nothing waiting — every payment is verified.',
        items: list.map((r) => item(r, [r.plan === 'Demo' ? 'Demo' : (r.type || 'Added by hand') + ' · ' + r.plan, r.mode, r.payDate ? 'paid ' + fd(r.payDate, ty) : ''].filter(Boolean).join(' · '), money(r.fee))),
        action: list.length ? { label: 'Open Verify payments', go: 'verify' } : null, chips: chipsFor('pending') };
    }

    // business / collections
    if (has(q, /\b(business|collection|collections|collected|revenue|income|earning|earnings|kamai|kamaya|sale|sales|paisa|paise|payments?|fees|amount|rupees|money|turnover)\b|₹|kitna (aaya|aya|hua|kamaya)/)) {
      const p = parsePeriod(q, t, false) || period(new Date(pd(t).getFullYear(), pd(t).getMonth(), 1), pd(t), 'this month');
      const paid = rows.filter((r) => r.verified && inP(r.payDate, p));
      const sum = (list, f) => list.filter(f || (() => true)).reduce((a, r) => a + (r.fee || 0), 0);
      const total = sum(paid), rz = sum(paid, (r) => r.mode === 'Razorpay'), bank = total - rz;
      const newN = paid.filter((r) => r.type === 'New').length, renN = paid.filter((r) => r.type === 'Renewal').length, demoN = paid.filter((r) => r.plan === 'Demo').length;
      const pp = prevPeriod(p), prevTotal = sum(rows.filter((r) => r.verified && inP(r.payDate, pp)));
      const waiting = sum(rows.filter((r) => !r.verified && inP(r.payDate, p)));
      let cmp = '';
      if (prevTotal > 0) { const ch = Math.round((total - prevTotal) / prevTotal * 100); cmp = (ch === 0 ? 'Same as ' : (ch > 0 ? '▲ ' : '▼ ') + Math.abs(ch) + '% vs ') + pp.label + ' (' + money(prevTotal) + ')'; }
      return { kind: 'business', title: 'Business · ' + p.label, big: money(total), bigLabel: plural(paid.length, 'payment'),
        text: ['Razorpay ' + money(rz) + ' · Bank / UPI ' + money(bank), [newN ? plural(newN, 'new join') : '', renN ? plural(renN, 'renewal') : '', demoN ? plural(demoN, 'demo') : ''].filter(Boolean).join(' · '),
          cmp, waiting ? '+ ' + money(waiting) + ' paid but waiting for your tick' : ''].filter(Boolean).join('\n'),
        items: paid.sort(by('payDate', true)).map((r) => item(r, [r.plan === 'Demo' ? 'Demo' : (r.type === 'Renewal' ? 'Renewal' : 'New') + ' · ' + r.plan, r.mode, fd(r.payDate, ty)].filter(Boolean).join(' · '), money(r.fee))),
        chips: chipsFor('business') };
    }

    // expired, not renewed
    const expiredQ = has(q, /\b(expired|lapsed|not renewed|didnt renew|did not renew|nahi renew|renew nahi|renew nhi|nhi renew|khatam ho (gaya|gaye|gya|gye|chuka|chuke)|chhod\w*|dropped)\b/);
    if (expiredQ) {
      const p = parsePeriod(q, t, false) || period(add(pd(t), -30), add(pd(t), -1), 'last 30 days');
      const list = latestByRef(rows).filter((r) => r.end && r.end < t && inP(r.end, p) && !r.renewed).sort(by('end', true));
      return { kind: 'expired', title: 'Ended, not renewed · ' + p.label, big: list.length, bigLabel: list.length === 1 ? 'member' : 'members',
        text: list.length ? 'Good people to WhatsApp — the Renewals page has the message ready.' : 'Nobody lapsed in this period. 🌿',
        items: list.map((r) => item(r, [r.plan, r.batch, 'ended ' + fd(r.end, ty)].join(' · '), plural(days(t, r.end), 'day') + ' ago', 'bad')),
        action: list.length ? { label: 'Open Renewals', go: 'renewals' } : null, chips: chipsFor('expired') };
    }

    // plans ending soon
    if (has(q, /\b(expir\w*|ending|ends|end hone|end ho|khatam|due|upcoming renewals?|renewal due|renew karna|renew hone|hone wal\w*|remind\w*)\b/)) {
      const p = parsePeriod(q, t, true) || period(pd(t), add(pd(t), 6), 'next 7 days');
      const list = latestByRef(rows).filter((r) => r.end && r.end >= t && inP(r.end, p) && !r.renewed).sort(by('end'));
      return { kind: 'expiring', title: 'Plans ending · ' + p.label, big: list.length, bigLabel: list.length === 1 ? 'member' : 'members',
        text: list.length ? 'They get reminder emails automatically (7, 5, 2 days before and on the day).' : 'No plans end in this period.',
        items: list.map((r) => { const d = days(r.end, t); return item(r, [r.plan, r.batch, 'ends ' + fd(r.end, ty)].join(' · '), d === 0 ? 'today' : d === 1 ? 'tomorrow' : 'in ' + d + ' days', d <= 2 ? 'warn' : ''); }),
        action: list.length ? { label: 'Open Renewals', go: 'renewals' } : null, chips: chipsFor('expiring') };
    }

    // renewals
    if (has(q, /\b(renew\w*|dobara|phir se|fir se|extend\w*|re-?joined)\b/)) {
      const p = parsePeriod(q, t, false) || period(add(pd(t), -6), pd(t), 'last 7 days');
      const list = rows.filter((r) => r.type === 'Renewal' && r.verified && inP(r.payDate, p)).sort(by('payDate', true));
      const waiting = rows.filter((r) => r.type === 'Renewal' && !r.verified && inP(r.payDate, p)).length;
      const amt = list.reduce((a, r) => a + (r.fee || 0), 0);
      return { kind: 'renew', title: 'Renewals · ' + p.label, big: list.length, bigLabel: list.length === 1 ? 'renewal' : 'renewals',
        text: (list.length ? money(amt) + ' collected from renewals.' : 'No renewals in this period yet.') + (waiting ? '\n+ ' + plural(waiting, 'renewal form') + ' waiting for your tick.' : ''),
        items: list.map((r) => item(r, [r.plan, r.batch, 'paid ' + fd(r.payDate, ty)].join(' · '), money(r.fee), 'ok')), chips: chipsFor('renew') };
    }

    // new joins
    if (has(q, /\b(new|naya|naye|nayi|nai|join\w*|joinee|admissions?|sign ?ups?|enrol\w*|aaya|aaye|aayi|aya|aye)\b/) && !has(q, /\bdemo|trial\b/)) {
      const p = parsePeriod(q, t, false) || period(add(pd(t), -6), pd(t), 'last 7 days');
      const list = rows.filter((r) => r.type === 'New' && regular(r) && r.verified && inP(r.payDate, p)).sort(by('payDate', true));
      const waiting = rows.filter((r) => r.type === 'New' && regular(r) && !r.verified && inP(r.payDate, p)).length;
      const fromDemo = list.filter((r) => rows.some((x) => x.ref === r.ref && x.plan === 'Demo')).length;
      return { kind: 'new', title: 'New joins · ' + p.label, big: list.length, bigLabel: list.length === 1 ? 'new member' : 'new members',
        text: (list.length ? money(list.reduce((a, r) => a + (r.fee || 0), 0)) + ' from new members' + (fromDemo ? ' · ' + fromDemo + ' came through a demo' : '') + '.' : 'No new members in this period yet.') +
          (waiting ? '\n+ ' + plural(waiting, 'new booking') + ' waiting for your tick.' : ''),
        items: list.map((r) => item(r, [r.plan, r.batch, 'starts ' + fd(r.start, ty)].join(' · '), money(r.fee), 'ok')), chips: chipsFor('new') };
    }

    // demos
    if (has(q, /\b(demo|demos|trial)\b/)) {
      const p = parsePeriod(q, t, false) || period(monday(pd(t)), add(monday(pd(t)), 6), 'this week');
      const list = rows.filter((r) => r.plan === 'Demo' && inP(r.start, p)).sort(by('start'));
      const joined = list.filter((r) => rows.some((x) => x.ref === r.ref && regular(x) && x.verified)).length;
      return { kind: 'demo', title: 'Demos · ' + p.label, big: list.length, bigLabel: list.length === 1 ? 'demo' : 'demos',
        text: list.length ? plural(joined, 'person', 'people') + ' joined after their demo.' : 'No demos in this period.',
        items: list.map((r) => item(r, [r.batch, fd(r.start, ty), r.verified ? '' : 'not verified'].filter(Boolean).join(' · '),
          rows.some((x) => x.ref === r.ref && regular(x) && x.verified) ? 'joined' : r.start < t ? 'done' : r.start === t ? 'today' : 'upcoming',
          rows.some((x) => x.ref === r.ref && regular(x) && x.verified) ? 'ok' : '')), chips: chipsFor('demo') };
    }

    // cancelled classes
    if (has(q, /\b(cancel\w*|band|nahi hui|nhi hui|not held|missed class\w*)\b/)) {
      const p = parsePeriod(q, t, false) || period(new Date(pd(t).getFullYear(), pd(t).getMonth(), 1), new Date(pd(t).getFullYear(), pd(t).getMonth() + 1, 0), 'this month');
      const list = (data.cancelled || []).filter((c) => inP(c.date, p)).sort(by('date', true));
      return { kind: 'cancel', title: 'Cancelled classes · ' + p.label, big: list.length, bigLabel: list.length === 1 ? 'class' : 'classes',
        text: list.length ? 'Students were emailed for each one. Missed classes are made up at month-end if a plan month falls below the minimum.' : 'No classes were cancelled.',
        items: list.map((c) => ({ name: c.batch, sub: [DAY[pd(c.date).getDay()] + ' ' + fd(c.date, ty), c.trainer, c.reason].filter(Boolean).join(' · '), right: c.informed !== '' ? plural(+c.informed || 0, 'email') : '', tone: 'bad' })),
        chips: ['Leave requests', 'Active members by batch', 'Business this month'] };
    }

    // leave
    if (has(q, /\b(leave|leaves|chutti|chhutti|off)\b/)) {
      const list = (data.leaves || []).slice().reverse();
      const pending = list.filter((l) => l.status === 'Pending');
      return { kind: 'leave', title: 'Trainer leave', big: pending.length, bigLabel: 'pending',
        text: pending.length ? 'Decide them in “Leave requests”.' : 'No pending leave requests.',
        items: list.slice(0, 20).map((l) => ({ name: l.trainer, sub: fd(l.from, ty) + (l.to !== l.from ? ' → ' + fd(l.to, ty) : '') + ' · ' + l.batches.join(', ') + (l.reason ? ' · ' + l.reason : ''),
          right: l.status, tone: l.status === 'Approved' ? 'ok' : l.status === 'Pending' ? 'warn' : l.status === 'Rejected' ? 'bad' : '' })),
        action: pending.length ? { label: 'Open Leave requests', go: 'leaves' } : null, chips: ['Cancelled classes this month', 'Active members by batch'] };
    }

    // flexible members
    if (has(q, /\b(flex\w*|any batch)\b/)) {
      const list = currentMembers(rows).filter((r) => r.flex).sort(by('name'));
      return { kind: 'flex', title: 'Flexible members', big: list.length, bigLabel: 'can join any batch', text: list.length ? 'They get all four Zoom links every week.' : 'No flexible members right now.',
        items: list.map((r) => item(r, 'home batch ' + r.batch + ' · ends ' + fd(r.end, ty), '')), chips: chipsFor('general') };
    }

    // members of a batch
    const bs = findBatch(q, data.batches || []);
    if (bs && bs.length) {
      const names = bs.map((b) => b.name);
      const list = currentMembers(rows).filter((r) => names.indexOf(r.batch) >= 0).sort(by('name'));
      const flexN = currentMembers(rows).filter((r) => r.flex && names.indexOf(r.batch) < 0).length;
      return { kind: 'batch', title: names.join(' + '), big: list.length, bigLabel: list.length === 1 ? 'active member' : 'active members',
        text: [bs.map((b) => b.name + ' — ' + b.trainer).join('\n'), flexN ? '+ ' + plural(flexN, 'flexible member') + ' from other batches can also join.' : ''].filter(Boolean).join('\n'),
        items: list.map((r) => item(r, [r.plan, 'ends ' + fd(r.end, ty), r.flex ? 'flexible' : ''].filter(Boolean).join(' · '), r.status === 'Expiring soon' ? 'ending soon' : '', r.status === 'Expiring soon' ? 'warn' : '')),
        chips: ['Active members by batch', 'Whose plan ends in 7 days?'] };
    }

    // active members / batch strength
    if (has(q, /\b(active|members?|students?|log|people|strength|batch\w*|kitne log|how many)\b/)) {
      const cur = currentMembers(rows);
      const per = (data.batches || []).map((b) => ({ b: b, n: cur.filter((r) => r.batch === b.name).length, f: cur.filter((r) => r.batch === b.name && r.flex).length }));
      return { kind: 'active', title: 'Active members', big: cur.length, bigLabel: 'active right now',
        text: cur.filter((r) => r.status === 'Expiring soon').length + ' of them end within 7 days.',
        items: per.map((x) => ({ name: x.b.name, sub: x.b.trainer + (x.f ? ' · ' + x.f + ' flexible' : ''), right: String(x.n), batch: x.b.name })), chips: ['Whose plan ends in 7 days?', 'New joins this month', 'Business this month'] };
    }

    if (isCount) return answer('active members', data);
    return { kind: 'unknown', title: 'I didn’t catch that', text: 'Try asking it like one of these — or type a member’s name.', chips: chipsFor('general') };
  }


  const FIN_RE = /\b(profit\w*|loss|losses|loss-making|munafa|munafe|nuksan|nuksaan|fayda|faayda|expenses?|kharch\w*|costs?|salary|salaries|tankhwah|margin|break ?even|trainer pay|payout|kitna dena|dena hai|forecast|projection|pnl|p&l|risk|at risk)\b/;
  function financeAnswer(q, data, ty) {
    const F = data.finance;
    const M = finModel(F, {});
    const t = data.today;
    const fut = /\b(next|agle|agla|aane|forecast|projection|coming|upcoming)\b/.test(q);
    const p = parsePeriod(q, t, fut);
    let m = p ? M.months.find((x) => x.from <= p.from && x.to >= p.from) : null;
    if (!m && fut) m = M.months[M.curIdx + 1];
    if (!m) m = M.months[M.curIdx];
    const T = m.totals, when = m.label + (m.kind === 'future' ? ' (forecast)' : m.kind === 'current' ? ' (whole month)' : '');
    const sg = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n));
    const tone = (st) => (st === 'Profitable' ? 'ok' : st === 'Loss-making' ? 'bad' : st === 'At risk' ? 'warn' : '');
    const bItem = (b) => ({ name: b.name, batch: b.name, sub: b.coach + ' · ' + b.status + ' · ' + plural(b.w != null ? b.w : b.members, 'member'), right: sg(b.profit), tone: tone(b.status) });
    const chips = ['Profit this month', 'Which batch is in loss?', 'Expenses this month', 'Trainer pay this month', 'Profit next month'];

    if (/\b(trainer pay|payout|kitna dena|dena hai|trainer ko|pay to|salary of)\b/.test(q) || (/\b(trainer|trainers)\b/.test(q) && !/\bbatch\b/.test(q))) {
      const by = {};
      m.batches.forEach((b) => { const k = b.coach || b.name; by[k] = by[k] || { name: k, amount: 0, classes: 0, parts: [] }; by[k].amount += b.trainerCost; by[k].classes += b.classes; by[k].parts.push(b.classes + ' × ' + (b.pay == null ? 'not set' : money(b.pay)) + ' (' + b.name.replace(' Batch', '') + ')'); });
      let list = Object.keys(by).map((k) => by[k]).sort((a, b) => b.amount - a.amount);
      const one = list.filter((x) => q.indexOf(x.name.toLowerCase().split(' ')[0]) >= 0);
      if (one.length === 1) {
        const x = one[0];
        return { kind: 'finance', title: x.name + ' · trainer pay · ' + when, big: money(x.amount), bigLabel: plural(x.classes, 'class', 'classes'),
          text: x.parts.join('\n') + (m.kind === 'current' ? '\nCounts every class this month (Mon–Fri, minus cancelled).' : ''), chips: chips };
      }
      return { kind: 'finance', title: 'Trainer pay · ' + when, big: money(T.trainer), bigLabel: 'in total',
        text: m.kind === 'current' ? 'For every class in the month (Mon–Fri, minus cancelled). So far ' + m.batches.reduce((a, b) => a + b.classesDone, 0) + ' batch-classes are done.' : 'Classes held (Mon–Fri, minus cancelled) × pay per class.',
        items: list.map((x) => ({ name: x.name, sub: x.parts.join(' · '), right: money(x.amount) })), chips: chips };
    }
    if (/\b(salary|salaries|tankhwah)\b/.test(q)) {
      const sal = (F.expenses || []).filter((e) => e.cat === 'Salary' && (e.monthly ? e.date <= m.to && (!e.until || e.until >= m.from) : e.date >= m.from && e.date <= m.to));
      const tot = sal.reduce((a, e) => a + e.amount, 0);
      return { kind: 'finance', title: 'Salaries · ' + when, big: money(tot), bigLabel: 'staff salaries',
        text: (sal.length ? '' : 'No salaries added for this month — add them under Finance → Expenses.\n') + 'Trainers are paid per class: ' + money(T.trainer) + ' in ' + m.label.split(' ')[0] + '.',
        items: sal.map((e) => ({ name: e.desc || 'Salary', sub: e.monthly ? 'every month' + (e.until ? ' until ' + fd(e.until, ty) : '') : fd(e.date, ty), right: money(e.amount) })),
        action: { label: 'Open Finance', go: 'finance' }, chips: chips };
    }
    if (/\b(expenses?|kharch\w*|costs?)\b/.test(q)) {
      const cats = Object.assign({ 'Trainer pay': T.trainer }, m.byCat || {});
      const list = Object.keys(cats).filter((k) => cats[k]).sort((a, b) => cats[b] - cats[a]);
      return { kind: 'finance', title: 'Costs · ' + when, big: money(T.cost), bigLabel: 'in total',
        text: 'Revenue ' + money(T.revenue) + ' → ' + (T.profit >= 0 ? 'profit ' : 'loss ') + sg(T.profit) + '.',
        items: list.map((k) => ({ name: k, sub: k === 'Trainer pay' ? 'classes × pay per class' : 'from the Expenses tab', right: money(cats[k]) })), action: { label: 'Open Finance', go: 'finance' }, chips: chips };
    }
    if (/\b(batch\w*|kaunsa|kon sa|konsa|which|risk|break ?even|loss-making)\b/.test(q)) {
      const want = /\b(loss|nuksan|nuksaan|loss-making)\b/.test(q) ? 'Loss-making' : /\brisk\b/.test(q) ? 'At risk' : /break ?even/.test(q) ? 'Breakeven' : /\b(profit\w*|munafa|fayda|faayda)\b/.test(q) && !/\bloss\b/.test(q) ? 'Profitable' : '';
      const list = m.batches.slice().sort((a, b) => a.profit - b.profit);
      const hit = want ? list.filter((b) => b.status === want) : list;
      return { kind: 'finance', title: (want ? want + ' batches' : 'Batches') + ' · ' + when, big: want ? hit.length : undefined, bigLabel: want ? (hit.length === 1 ? 'batch' : 'batches') : '',
        text: (want && !hit.length ? 'None right now.\n' : '') + (want === 'At risk'
          ? hit.map((b) => b.name.replace(' Batch', '') + ' is fine this month, but next month only ' + money(b.next.revenue) + ' comes in against ' + money(b.next.cost) + ' of costs unless people renew.').join('\n')
          : want === 'Profitable' ? hit.map((b) => b.name.replace(' Batch', '') + ': ' + Math.round(b.profit / (b.revenue || 1) * 100) + '% margin').join(' · ')
          : list.filter((b) => b.profit < 0).map((b) => b.name.replace(' Batch', '') + ' needs ' + money(-b.profit) + ' more a month (≈ ' + plural(Math.ceil(-b.profit / (b.fee || 1500)), 'member') + ')').join('\n')),
        items: (want && hit.length ? hit : list).map(bItem), action: { label: 'Open Finance', go: 'finance' }, chips: chips };
    }
    return { kind: 'finance', title: (T.profit >= 0 ? 'Profit' : 'Loss') + ' · ' + when, big: sg(T.profit), bigLabel: T.revenue ? (T.profit < 0 ? '−' : '') + Math.abs(Math.round(T.profit / T.revenue * 100)) + '% margin' : '',
      text: 'Revenue ' + money(T.revenue) + ' − trainer pay ' + money(T.trainer) + ' − other costs ' + money(T.direct + T.overheads) + '.' + (m.kind === 'future' ? '\nAssumes ' + M.rr + '% of ending plans renew and ' + M.newPm + ' new members a month.' : ''),
      items: m.batches.slice().sort((a, b) => b.profit - a.profit).map(bItem), action: { label: 'Open Finance', go: 'finance' }, chips: chips };
  }
  /* ---------- finance model (shared with the Finance page) ---------- */
  const BAND = 0.05;
  function finModel(d, FIN) {
    FIN = FIN || {}; FIN.add = FIN.add || {};
    // Applies the forecast sliders and the "+ members" what-ifs to every month. Returns months with batch numbers + status.
    const st = d.stats || {};
    const rr = (FIN.rr == null ? (st.renewalRate == null ? 60 : st.renewalRate) : FIN.rr) / 100;
    const newPm = FIN.newPm == null ? (st.newPerMonth || 0) : FIN.newPm;
    const curIdx = d.months.findIndex((m) => m.kind === 'current');
    const cur = d.months[curIdx];
    const studioFee = FIN.fee == null ? (st.avgFee || 1500) : FIN.fee;
    const totM = cur.batches.reduce((a, b) => a + b.members, 0);
    const months = d.months.map((m, mi) => {
      const k = mi - curIdx;
      const extraAds = k >= 0 ? (+FIN.ads || 0) : 0;
      const overheads = m.totals.overheads + extraAds;
      const rows = m.batches.map((b, bi) => {
        const cb = cur.batches[bi];
        const fee = cb.members ? cb.revenue / cb.members : studioFee;
        let revenue = b.revenue, renew = 0, fresh = 0;
        if (k > 0) {
          const drop = Math.max(0, cb.revenue - b.revenue);
          renew = rr * drop;
          fresh = newPm * k * studioFee * (totM ? cb.members / totM : 1 / m.batches.length);
          revenue += renew + fresh;
        }
        const add = k >= 0 ? (FIN.add[b.name] || 0) * fee : 0;
        revenue += add;
        return Object.assign({}, b, { revenue: Math.round(revenue), renew: Math.round(renew), fresh: Math.round(fresh), added: Math.round(add), fee: Math.round(fee),
          w: (k > 0 ? (cb.members || 0) : b.members) + (k >= 0 ? (FIN.add[b.name] || 0) : 0) });
      });
      const totW = rows.reduce((a, r) => a + r.w, 0);
      rows.forEach((r) => {
        r.share = Math.round(overheads * (totW ? r.w / totW : 1 / rows.length));
        r.cost = r.trainerCost + r.direct + r.share;
        r.profit = r.revenue - r.cost;
      });
      const revenue = rows.reduce((a, r) => a + r.revenue, 0) + (m.other ? m.other.revenue : 0);
      const trainer = rows.reduce((a, r) => a + r.trainerCost, 0), direct = rows.reduce((a, r) => a + r.direct, 0);
      const cost = trainer + direct + overheads;
      return Object.assign({}, m, { k: k, batches: rows, totals: Object.assign({}, m.totals, { revenue: revenue, trainer: trainer, direct: direct, overheads: overheads, cost: cost, profit: revenue - cost }) });
    });
    months.forEach((m, mi) => m.batches.forEach((b, bi) => {
      const band = BAND * b.cost;
      const next = months[mi + 1] ? months[mi + 1].batches[bi] : null;
      b.status = !b.cost && !b.revenue ? 'No data' : b.profit < -band ? 'Loss-making' : b.profit <= band ? 'Breakeven'
        : next && m.kind !== 'past' && next.profit < -BAND * next.cost ? 'At risk' : 'Profitable';
      b.next = next;
    }));
    return { months: months, rr: Math.round(rr * 100), newPm: newPm, fee: studioFee, curIdx: curIdx };
  }
  root.YSAssistant = { answer: answer, parsePeriod: parsePeriod, finModel: finModel };
  if (typeof module !== 'undefined') module.exports = root.YSAssistant;
})(typeof window !== 'undefined' ? window : globalThis);
