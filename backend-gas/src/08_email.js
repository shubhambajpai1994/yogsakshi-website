/* ==========================================================================
 * 08_email.js: booking confirmation (client), new booking + new enquiry
 * notifications (studio). MailApp by default, Brevo when BREVO_API_KEY is set.
 * Email failures are logged and never fail a request.
 * ========================================================================== */

function studioEmail_() {
  const p = prop_('STUDIO_NOTIFY_EMAIL');
  if (p) return p;
  try {
    const e = Session.getEffectiveUser().getEmail();
    if (e) return e;
  } catch (err) {
    /* ignore */
  }
  return SEED_DATA_.siteContent.site.contact.email;
}

/** → 'sent' | 'failed' | 'skipped' */
function sendMail_(to, subject, html, text, replyTo) {
  if (!to || !EMAIL_RE_.test(to)) return 'skipped';
  const brevo = prop_('BREVO_API_KEY');
  try {
    if (brevo) {
      const resp = UrlFetchApp.fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'post',
        contentType: 'application/json',
        headers: { 'api-key': brevo, accept: 'application/json' },
        muteHttpExceptions: true,
        payload: JSON.stringify({
          sender: { name: 'Yog Sakshi Studio', email: prop_('BREVO_SENDER_EMAIL') || studioEmail_() },
          to: [{ email: to }],
          replyTo: replyTo ? { email: replyTo } : undefined,
          subject: subject,
          htmlContent: html,
          textContent: text,
        }),
      });
      const code = resp.getResponseCode();
      if (code >= 200 && code < 300) return 'sent';
      logEvent_('error', 'email', 'Brevo rejected an email (HTTP ' + code + ')', resp.getContentText().slice(0, 500));
      return 'failed';
    }
    if (MailApp.getRemainingDailyQuota() < 1) {
      logEvent_('warn', 'email', 'Daily email quota used up; email not sent', { to: to, subject: subject });
      return 'skipped';
    }
    const opts = { to: to, subject: subject, htmlBody: html, body: text, name: 'Yog Sakshi Studio' };
    if (replyTo && EMAIL_RE_.test(replyTo)) opts.replyTo = replyTo;
    MailApp.sendEmail(opts);
    return 'sent';
  } catch (e) {
    logEvent_('error', 'email', 'Email failed: ' + subject, String(e && e.message ? e.message : e));
    return 'failed';
  }
}

function emailShell_(title, rowsHtml, intro) {
  return (
    '<div style="font-family:Arial,Helvetica,sans-serif;color:#3E4939;max-width:560px">' +
    '<h2 style="font-weight:normal;color:#3E4939">' + escapeHtml_(title) + '</h2>' +
    (intro ? '<p>' + intro + '</p>' : '') +
    '<table style="border-collapse:collapse;width:100%">' + rowsHtml + '</table>' +
    '<p style="color:#7A8B6E;font-size:13px;margin-top:24px">Yog Sakshi Studio</p></div>'
  );
}

function emailRow_(label, value) {
  return (
    '<tr><td style="padding:6px 12px 6px 0;color:#5A6655;vertical-align:top;white-space:nowrap">' + escapeHtml_(label) +
    '</td><td style="padding:6px 0">' + escapeHtml_(value === null || value === undefined ? '' : value).replace(/\n/g, '<br>') + '</td></tr>'
  );
}

function bookingLines_(b) {
  const s = bookingSummary_(b);
  const lines = [
    ['Receipt', b.receipt],
    ['Plan', b.kind === 'agreed' ? 'Agreed amount' : b.planTitle],
    ['Amount paid', formatInr_(b.amountPaise)],
  ];
  if (b.couponCode) lines.push(['Coupon', b.couponCode + ' (saved ' + formatInr_(b.discountPaise) + ')']);
  if (b.extraMonths) lines.push(['Bonus months', '+' + b.extraMonths]);
  lines.push(['Batch', b.batch]);
  lines.push(['Joining date', b.joiningDate]);
  if (s.endDate) lines.push(['Classes until', s.endDate]);
  lines.push(['Payment ID', b.razorpayPaymentId]);
  return lines;
}

function sendBookingEmails_(b) {
  let status = 'skipped';
  try {
    const lines = bookingLines_(b);
    const test = b.mock ? ' [TEST]' : '';
    const contact = SEED_DATA_.siteContent.site.contact;
    const html = emailShell_(
      'Your booking is confirmed',
      lines.map(function (l) { return emailRow_(l[0], l[1]); }).join(''),
      'Namaste ' + escapeHtml_(b.name) + ', thank you for booking your online group yoga classes with Yog Sakshi Studio. We will share your class link on WhatsApp before your joining date.',
    );
    const text =
      'Namaste ' + b.name + ',\n\nYour Yog Sakshi Studio booking is confirmed.\n\n' +
      lines.map(function (l) { return l[0] + ': ' + l[1]; }).join('\n') +
      '\n\nQuestions? WhatsApp ' + contact.phone + ' or email ' + contact.email + '.';
    status = sendMail_(b.email, 'Booking confirmed: Yog Sakshi Studio' + test, html, text, studioEmail_());
    const studioLines = lines.concat([
      ['Name', b.name], ['Email', b.email], ['WhatsApp', b.whatsapp], ['Instagram', b.instagram], ['Age', b.age],
      ['City / State', b.cityState], ['Health (metabolic)', (b.metabolic || []).join(', ')], ['Health (endocrine)', (b.endocrine || []).join(', ')],
      ['Other health', b.otherHealth], ['Message', b.message], ['Source', b.source],
    ]);
    sendMail_(
      studioEmail_(),
      'New booking' + test + ': ' + b.name + ' · ' + (b.kind === 'agreed' ? 'Agreed amount' : b.planTitle) + ' · ' + formatInr_(b.amountPaise),
      emailShell_('New booking' + test, studioLines.map(function (l) { return emailRow_(l[0], l[1]); }).join('')),
      studioLines.map(function (l) { return l[0] + ': ' + (l[1] === null || l[1] === undefined ? '' : l[1]); }).join('\n'),
      b.email,
    );
  } catch (e) {
    status = 'failed';
    logEvent_('error', 'email', 'Booking emails failed', String(e && e.message ? e.message : e));
  }
  if (status !== 'skipped') {
    tryWithLock_(function () {
      if (setCellIfRow_('Bookings', b._rowNum, b.id, 'emailStatus', status)) return;
      const row = findRowByField_('Bookings', 'id', b.id);
      if (row) updateRow_('Bookings', row, { emailStatus: status });
    }, 5000);
  }
  b.emailStatus = status;
  return status;
}

function sendEnquiryNotification_(e) {
  try {
    const lines = [['Name', e.name], ['Phone', e.phone], ['Email', e.email], ['Message', e.message]];
    sendMail_(
      studioEmail_(),
      'New enquiry: ' + e.name,
      emailShell_('New website enquiry', lines.map(function (l) { return emailRow_(l[0], l[1]); }).join('')),
      lines.map(function (l) { return l[0] + ': ' + l[1]; }).join('\n'),
      e.email || null,
    );
  } catch (err) {
    logEvent_('error', 'email', 'Enquiry email failed', String(err && err.message ? err.message : err));
  }
}
