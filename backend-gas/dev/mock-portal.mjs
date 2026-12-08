/**
 * DEV / TEST ONLY: a stand-in for the studio portal's own Apps Script (the portal repo's backend), so the portal
 * and the website single sign-on (POST /auth/portal → PORTAL_API_URL, fn apiInit) can be tried without real
 * member data. Same wire format as the real one: POST text/plain {fn, args} → {ok:true, data} | {ok:false, error}.
 *
 * Used by dev/server.mjs (POST /__portal/exec, and as PORTAL_API_URL for /auth/portal) and by the Playwright
 * checks. Sample sign-ins (PIN 1234): admin@studio.test (Admin), trainer@studio.test (Trainer),
 * renewals@studio.test (Renewals). The data is made up and only shaped like the real portal's.
 */
import { randomBytes } from 'node:crypto';

export const MOCK_PORTAL_USERS = {
  'admin@studio.test': { pin: '1234', user: { name: 'Sakshi Dubey', role: 'Admin', trainer: 'Sakshi Dubey' } },
  'trainer@studio.test': { pin: '1234', user: { name: 'Pulkit Sharma', role: 'Trainer', trainer: 'Pulkit Sharma' } },
  'renewals@studio.test': { pin: '1234', user: { name: 'Riya Malhotra', role: 'Renewals', trainer: '' } },
};

const BATCHES = [
  { name: 'Morning Batch', trainer: 'Sakshi Dubey' },
  { name: 'Evening Batch', trainer: 'Pulkit Sharma' },
  { name: 'Night Batch', trainer: 'Sarthak Verma' },
];
const NAMES = ['Priya Nair', 'Ananya Rao', 'Meera Iyer', 'Kavya Shah', 'Neha Bhandari', 'Ritika Jain', 'Swati Sinha', 'Gauri Kulkarni', 'Bhavya Sethi', 'Mini Khanna'];

const pad = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** today = env MOCK_PORTAL_TODAY (YYYY-MM-DD) or the current date in India. */
function todayIso() {
  if (/^\d{4}-\d{2}-\d{2}$/.test(process.env.MOCK_PORTAL_TODAY || '')) return process.env.MOCK_PORTAL_TODAY;
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}
const dateOf = (iso) => new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const addDays = (iso, n) => {
  const d = dateOf(iso);
  d.setDate(d.getDate() + n);
  return isoOf(d);
};

function data(today) {
  const member = (i, extra = {}) => ({
    row: 10 + i, ref: `YS-${1040 + i}`, name: NAMES[i % NAMES.length], phone: `98450${pad(i)}${pad(i * 7 % 100)}1`, email: `client${i}@example.com`,
    city: ['Bengaluru', 'Pune', 'Delhi', 'Mumbai'][i % 4], batch: BATCHES[i % 3].name, plan: ['1 Month', '3 Months', '6 Months'][i % 3],
    start: addDays(today, -40 + i * 3), end: addDays(today, -5 + i * 6), daysLeft: -5 + i * 6, status: i === 0 ? 'Expired' : i < 3 ? 'Expiring soon' : i === 9 ? 'Upcoming' : 'Active',
    flex: i % 4 === 0, fee: [1999, 4999, 8999][i % 3], mode: i % 2 ? 'Razorpay' : 'Bank', payDate: addDays(today, -40 + i * 3), payId: i % 2 ? `pay_Mock${1000 + i}` : '', notes: '', service: 'Group classes', ...extra,
  });
  const members = NAMES.map((_, i) => member(i));
  const t = dateOf(today);
  const monthKey = (k) => {
    const d = new Date(t.getFullYear(), t.getMonth() + k, 1);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return { key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`, label: `${MON[d.getMonth()]} ${d.getFullYear()}`, from: isoOf(d), to: isoOf(last) };
  };
  const months = [-3, -2, -1, 0, 1, 2, 3].map((k) => {
    const m = monthKey(k);
    const batches = BATCHES.map((b, bi) => {
      const membersN = k > 0 ? Math.max(0, 9 - bi * 3 - k * 2) : 9 - bi * 3 + (k + 3);
      return { name: b.name, coach: b.trainer, members: membersN, revenue: membersN * 1650, trainerCost: 22 * (bi === 0 ? 0 : 400), direct: bi === 2 ? 2000 : 0, classes: 22, pay: bi === 0 ? 0 : 400 };
    });
    return {
      ...m, batches, kind: k < 0 ? 'past' : k === 0 ? 'current' : 'future', byCat: k <= 0 ? { Salary: 12000, 'Software & tools': 1500 } : { Salary: 12000 },
      totals: { revenue: batches.reduce((a, b) => a + b.revenue, 0), overheads: 13500, members: batches.reduce((a, b) => a + b.members, 0), cash: 30000 + k * 1000 },
    };
  });
  return {
    apiOverview: {
      counts: { active: 42, expiring: 5, upcoming: 3, demosWeek: 2, notActivated: 2, pendingLeaves: 1, receiptsNoForm: 0, missingProofs: 1 },
      statusMix: { active: 42, upcoming: 3, expiring: 5, demos: 2, notActivated: 2, expired: 6 },
      trend: [-5, -4, -3, -2, -1, 0].map((k) => ({ label: monthKey(k).label.split(' ')[0], razorpay: 42000 + k * 3000, bank: 18000 + k * 1000, joins: 8 + k, renewals: 12 + k })),
      collections: { month: monthKey(0).label, total: 61000, razorpay: 43000, bank: 18000 },
      ending: Array.from({ length: 14 }, (_, i) => ({ date: addDays(today, i), names: i === 1 ? ['Ananya Rao'] : i === 4 ? ['Meera Iyer', 'Kavya Shah'] : [] })),
      byBatch: BATCHES.map((b, i) => ({ name: b.name, trainer: b.trainer, active: 20 - i * 6, flexible: 3 - i })),
      trainers: BATCHES.map((b, i) => ({ name: b.trainer, batches: [b.name], held: 6 - i, scheduled: 7, withProof: 6 - i - (i === 1 ? 1 : 0), missingProof: i === 1 ? 1 : 0 })),
    },
    apiPending: [
      { ...member(3), status: 'Pending', type: 'New joiner', receipt: 'RCPT-2211', welcome: '', declined: '' },
      { ...member(6), status: 'Provisional', type: 'Renewal', receipt: '', welcome: 'Waiting for Razorpay receipt', declined: '' },
    ],
    apiMembers: members,
    apiRenewals: {
      counts: { messagedToday: 1, expiring: 5, expiringToday: 1, expired: 2, renewedToday: 1 },
      message: members.slice(1, 3).map((m) => ({ ...m, wa: `https://wa.me/91${m.phone}?text=Hi`, waLast: '' })),
      removeCommunity: [{ ...members[0], wa: '' }],
      addCommunity: [{ ...members[9], wa: `https://wa.me/91${members[9].phone}` }],
      expiring: members.slice(1, 4).map((m) => ({ ...m, wa: `https://wa.me/91${m.phone}` })),
      expired: [{ ...members[0], wa: `https://wa.me/91${members[0].phone}` }],
      awaitingTick: [{ ...members[6], fee: 4999, mode: 'Razorpay' }],
      renewedToday: [{ ...members[5], fee: 8999 }],
    },
    apiClasses: {
      classes: [
        { date: addDays(today, -1), batch: BATCHES[0].name, status: 'Held', proof: 'https://example.com/proof.jpg', reason: '', informed: '', source: 'Trainer', proofBy: 'Sakshi Dubey' },
        { date: addDays(today, -2), batch: BATCHES[1].name, status: 'Held', proof: '', reason: '', informed: '', source: 'Trainer', proofBy: '' },
        { date: addDays(today, 2), batch: BATCHES[2].name, status: 'Cancelled', proof: '', reason: 'Trainer unwell', informed: 7, source: 'Admin', proofBy: '' },
      ],
      trainers: BATCHES.map((b, i) => ({ name: b.trainer, batches: [b.name], held: 6 - i, scheduled: 7, withProof: 5 - i, missingProof: 1 })),
    },
    apiLeaves: {
      pending: [{ id: 'LV-12', trainer: 'Pulkit Sharma', requested: addDays(today, -1), from: addDays(today, 3), to: addDays(today, 4), batches: [BATCHES[1].name], reason: 'Family function', escalated: false }],
      recent: [{ id: 'LV-10', trainer: 'Sarthak Verma', from: addDays(today, -9), to: addDays(today, -9), batches: [BATCHES[2].name], status: 'Approved', by: 'Sakshi Dubey' }],
    },
    apiFinance: {
      stats: { renewalRate: 64, renewed: 16, ended: 25, newPerMonth: 7, avgFee: 1650 },
      months,
      batches: BATCHES.map((b, i) => ({ name: b.name, trainer: b.trainer, pay: i === 0 ? null : 400 })),
      expenses: [
        { id: 'EX-1', cat: 'Salary', desc: 'Pulkit — monthly salary', amount: 12000, date: monthKey(-3).from, monthly: true, until: '', batch: '' },
        { id: 'EX-2', cat: 'Software & tools', desc: 'Zoom subscription', amount: 1500, date: monthKey(0).from, monthly: false, until: '', batch: '' },
      ],
      categories: ['Salary', 'Meta ads', 'Marketing', 'Software & tools', 'Training', 'Other'],
    },
    apiTrainer: {
      month: monthKey(0).label, batches: [BATCHES[1].name],
      stats: { held: 6, scheduled: 7, withProof: 5, missingProof: 1, cancelled: 0 },
      recent: [0, -1, -2, -3].map((k, i) => ({ date: addDays(today, k), batch: BATCHES[1].name, status: i === 3 ? 'Cancelled' : 'Held', proof: i === 1 ? 'https://example.com/p.jpg' : '', reason: i === 3 ? 'Holiday' : '', isToday: k === 0 })),
      leaves: [{ id: 'LV-12', from: addDays(today, 3), to: addDays(today, 4), batches: [BATCHES[1].name], status: 'Pending', by: '' }],
    },
  };
}

/** One mock portal backend (sessions live in memory). */
export function createMockPortal() {
  const sessions = new Map(); // token → email
  const calls = [];
  function call(fn, args) {
    const today = todayIso();
    if (fn === 'apiLogin') {
      const [email, pin] = args;
      const u = MOCK_PORTAL_USERS[String(email || '').trim().toLowerCase()];
      if (!u || String(pin) !== u.pin) throw new Error('Wrong email or PIN.');
      const token = randomBytes(24).toString('hex');
      sessions.set(token, String(email).trim().toLowerCase());
      return { token };
    }
    if (fn === 'apiLeaveLinkInfo' || fn === 'apiLeaveByLink') throw new Error('This leave link has expired.');
    const [token] = args;
    const email = sessions.get(token);
    if (!email) throw new Error('SESSION_EXPIRED: please sign in again.');
    const { user } = MOCK_PORTAL_USERS[email];
    if (fn === 'apiLogout') {
      sessions.delete(token);
      return true;
    }
    if (fn === 'apiInit') {
      return { user, batches: BATCHES, plans: ['1 Month', '3 Months', '6 Months', 'Demo'], minClasses: 12, whatsapp: '+91 78937 51525', studio: 'Yog Sakshi Studio', testMode: '', mailImported: true, importedCount: 0, today };
    }
    const d = data(today);
    if (fn in d) return d[fn];
    if (fn === 'apiAssistant') return { members: d.apiMembers, overview: d.apiOverview };
    // writes: accept and return something plausible
    if (fn === 'apiRunJob') return 'Done (mock)';
    if (fn === 'apiAnnounce') return { sent: 12 };
    return { ok: true, mock: true };
  }
  return {
    sessions,
    calls,
    /** POST body (string) → response body (string), like the real web app. */
    handleText(text) {
      let p;
      try {
        p = JSON.parse(text);
      } catch {
        return JSON.stringify({ ok: false, error: 'Bad request' });
      }
      calls.push(p && p.fn);
      try {
        return JSON.stringify({ ok: true, data: call(String(p.fn || ''), Array.isArray(p.args) ? p.args : []) });
      } catch (e) {
        return JSON.stringify({ ok: false, error: e.message });
      }
    },
  };
}
