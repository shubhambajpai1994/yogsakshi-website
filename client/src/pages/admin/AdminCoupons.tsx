/**
 * Coupons: list with status/usage, add/edit (code, percent/flat, plans,
 * start/last day IST, use limit, active), switch on/off, delete unused.
 */
import { useMemo, useState, type FormEvent } from 'react';
import { Edit2, Plus, Power, Ticket, Trash2 } from 'lucide-react';
import { PLAN_IDS, type CouponInput, type PlanId, type PricingConfig } from '@shared/types';
import { adminApi, type CouponX } from '@/lib/adminApi';
import { errorMessage, isApiError } from '@/lib/api';
import { useApi } from '@/hooks/useApi';
import { formatINR } from '@/hooks/usePricingPlans';
import { AdminPage, EmptyState, ErrorState, LoadingCards, Modal, Pill, Spinner, TextInput, Toggle } from '@/components/admin/ui';
import { useConfirm, useToast, useUnsavedChanges } from '@/components/admin/AdminProviders';
import { btnPrimary, btnSecondary, cx, errorTextCls } from '@/components/admin/styles';
import ContentHistoryPanel, { HistoryButton } from '@/components/admin/ContentHistoryPanel';
import { formatDateIST, isoDateIST, paiseToInput, parseRupees, sameJson } from '@/components/admin/adminFormat';

const CODE_RE = /^[A-Z0-9_-]{3,30}$/;
const PLAN_TITLE: Record<PlanId, string> = { '1-month': '1 Month Plan', '3-month': '3 Month Plan', '6-month': '6 Month Plan' };
const DEFAULT_PRICES: Record<PlanId, number> = { '1-month': 399900, '3-month': 999900, '6-month': 1799900 };

/** ISO → IST calendar day "YYYY-MM-DD". */
const istDay = (iso: string | null | undefined) => (iso ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(iso)) : '');
const startOfDayIST = (d: string) => (d ? new Date(`${d}T00:00:00+05:30`).toISOString() : null);
const endOfDayIST = (d: string) => (d ? new Date(`${d}T23:59:59.999+05:30`).toISOString() : null);

export function discountLabel(c: Pick<CouponX, 'type' | 'value'>): string {
  return c.type === 'percent' ? `${c.value}% off` : `${formatINR(c.value)} off`;
}

/** Same rule as the server (architecture §7): percent floor, flat capped so ≥ ₹1 remains. */
export function applyCoupon(c: Pick<CouponX, 'type' | 'value'>, pricePaise: number): { discountPaise: number; finalPaise: number } {
  const raw = c.type === 'percent' ? Math.floor((pricePaise * c.value) / 100) : c.value;
  const discountPaise = Math.max(0, Math.min(raw, pricePaise - 100));
  return { discountPaise, finalPaise: pricePaise - discountPaise };
}

type Status = { label: string; tone: 'green' | 'grey' | 'amber' | 'red' | 'blue' };
function couponStatus(c: CouponX, now = Date.now()): Status {
  if (!c.active) return { label: 'Off', tone: 'grey' };
  if (c.expiresAt && Date.parse(c.expiresAt) < now) return { label: 'Ended', tone: 'red' };
  if (c.maxUses !== null && c.maxUses !== undefined && c.usedCount >= c.maxUses) return { label: 'Used up', tone: 'amber' };
  if (c.startsAt && Date.parse(c.startsAt) > now) return { label: 'Scheduled', tone: 'blue' };
  return { label: 'Active', tone: 'green' };
}

export default function AdminCoupons() {
  const toast = useToast();
  const confirm = useConfirm();
  const list = useApi((signal) => adminApi.coupons.list(undefined, signal), []);
  const pricing = useApi((signal) => adminApi.pricing.get(signal).catch(() => null as PricingConfig | null), []);
  const [editing, setEditing] = useState<CouponX | 'new' | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const prices = useMemo<Record<PlanId, number>>(() => {
    const out = { ...DEFAULT_PRICES };
    pricing.data?.plans?.forEach((p) => (out[p.planId] = p.amountPaise));
    return out;
  }, [pricing.data]);
  const coupons = useMemo(() => [...(list.data ?? [])].sort((a, b) => Number(b.active) - Number(a.active) || a.code.localeCompare(b.code)), [list.data]);

  async function toggle(c: CouponX) {
    setBusy(c._id);
    try {
      const next = await adminApi.coupons.update(c._id, { active: !c.active });
      list.setData((xs) => xs?.map((x) => (x._id === c._id ? { ...x, ...(next ?? {}), active: next?.active ?? !c.active } : x)));
      toast.success(`Coupon ${c.code} switched ${c.active ? 'off' : 'on'}.`);
    } catch (e) {
      toast.error(errorMessage(e, `Could not switch coupon ${c.code} ${c.active ? 'off' : 'on'}. Please try again.`));
    } finally {
      setBusy(null);
    }
  }

  async function remove(c: CouponX) {
    const ok = await confirm({ title: `Delete coupon ${c.code}?`, message: 'This cannot be undone.', confirmLabel: 'Delete coupon', tone: 'danger' });
    if (!ok) return;
    setBusy(c._id);
    try {
      await adminApi.coupons.remove(c._id);
      list.setData((xs) => xs?.filter((x) => x._id !== c._id));
      toast.success(`Coupon ${c.code} deleted.`);
    } catch (e) {
      toast.error(errorMessage(e, `Could not delete coupon ${c.code}. Please try again.`));
    } finally {
      setBusy(null);
    }
  }

  return (
    <AdminPage
      title="Coupons"
      subtitle="Codes customers can type at checkout for a discount on a plan. Offers' free months still apply."
      actions={
        <>
          <HistoryButton onClick={() => setHistoryOpen(true)} />
          <button type="button" className={btnPrimary} onClick={() => setEditing('new')}>
            <Plus size={18} aria-hidden="true" /> Add coupon
          </button>
        </>
      }
    >
      {list.loading && !list.data && <LoadingCards label="Loading coupons" />}
      {list.error && <ErrorState title="Unable to load coupons." message={list.error} onRetry={list.reload} />}
      {list.data && coupons.length === 0 && (
        <EmptyState
          title="No coupons yet."
          text="Add one to give customers a discount code."
          icon={<Ticket size={22} aria-hidden="true" />}
          action={
            <button type="button" className={btnPrimary} onClick={() => setEditing('new')}>
              Add coupon
            </button>
          }
        />
      )}
      {coupons.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          {coupons.map((c) => {
            const st = couponStatus(c);
            const plans = c.appliesTo?.length ? c.appliesTo.map((p) => PLAN_TITLE[p] ?? p).join(', ') : 'All plans';
            return (
              <article key={c._id} aria-label={`Coupon ${c.code}`} className="rounded-xl border border-(--admin-line)/40 bg-(--admin-raised) p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-lg font-bold tracking-wide text-(--admin-fg)">{c.code}</p>
                    <p className="text-sm text-(--admin-accent)">{discountLabel(c)}</p>
                  </div>
                  <Pill tone={st.tone}>{st.label}</Pill>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <div>
                    <dt className="text-xs text-(--admin-subtle)">Plans</dt>
                    <dd className="text-(--admin-body)">{plans}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-(--admin-subtle)">Uses</dt>
                    <dd className="text-(--admin-body)">{c.maxUses ? `${c.usedCount} of ${c.maxUses} used` : `${c.usedCount} used`}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-(--admin-subtle)">Starts</dt>
                    <dd className="text-(--admin-body)">{c.startsAt ? formatDateIST(c.startsAt) : 'Straight away'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-(--admin-subtle)">Last day</dt>
                    <dd className="text-(--admin-body)">{c.expiresAt ? formatDateIST(c.expiresAt) : 'No end date'}</dd>
                  </div>
                </dl>
                {c.note && <p className="mt-2 text-xs text-(--admin-muted)">Note: {c.note}</p>}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-(--admin-line)/40 pt-3">
                  <button type="button" className={cx(btnSecondary, 'py-1.5')} onClick={() => setEditing(c)} disabled={busy === c._id}>
                    <Edit2 size={14} aria-hidden="true" /> Edit
                  </button>
                  <button type="button" className={cx(btnSecondary, 'py-1.5')} onClick={() => void toggle(c)} disabled={busy === c._id}>
                    {busy === c._id ? <Spinner size={14} /> : <Power size={14} aria-hidden="true" />} {c.active ? 'Switch off' : 'Switch on'}
                  </button>
                  {c.usedCount === 0 ? (
                    <button type="button" className={cx(btnSecondary, 'py-1.5 text-(--admin-danger)')} onClick={() => void remove(c)} disabled={busy === c._id}>
                      <Trash2 size={14} aria-hidden="true" /> Delete
                    </button>
                  ) : (
                    <span className="self-center text-xs text-(--admin-subtle)">Used codes can only be switched off, so booking records stay complete.</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editing && (
        <CouponModal
          coupon={editing === 'new' ? null : editing}
          existingCodes={coupons.filter((c) => editing === 'new' || c._id !== editing._id).map((c) => c.code)}
          prices={prices}
          pricesKnown={Boolean(pricing.data)}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await list.reload();
          }}
        />
      )}
      <ContentHistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} entity="coupon" title="Coupon changes" onRestored={() => list.reload()} />
    </AdminPage>
  );
}

interface CForm {
  code: string;
  type: 'percent' | 'flat';
  percent: string;
  amount: string;
  appliesTo: PlanId[];
  startsOn: string;
  endsOn: string;
  maxUses: string;
  active: boolean;
}

function toCForm(c: CouponX | null): CForm {
  return {
    code: c?.code ?? '',
    type: c?.type ?? 'percent',
    percent: c?.type === 'percent' ? String(c.value) : '',
    amount: c?.type === 'flat' ? paiseToInput(c.value) : '',
    appliesTo: c?.appliesTo ? [...c.appliesTo] : [],
    startsOn: istDay(c?.startsAt),
    endsOn: istDay(c?.expiresAt),
    maxUses: c?.maxUses ? String(c.maxUses) : '',
    active: c?.active ?? true,
  };
}

function validateC(f: CForm, existing: string[], editing: CouponX | null): { errors: Record<string, string>; input: CouponInput | null } {
  const e: Record<string, string> = {};
  const code = f.code.trim().toUpperCase();
  if (!CODE_RE.test(code)) e.code = 'Use 3–30 capital letters, numbers, dashes or underscores, for example SAVE10.';
  else if (existing.includes(code)) e.code = 'Another coupon already uses this code.';
  let value = 0;
  if (f.type === 'percent') {
    const n = Number(f.percent);
    if (!/^\d+$/.test(f.percent.trim()) || n < 1 || n > 100) e.percent = 'Enter a whole number from 1 to 100.';
    else value = n;
  } else {
    const p = parseRupees(f.amount);
    if (p === null || p < 100 || p % 100 !== 0) e.amount = 'Enter an amount of at least ₹1, in whole rupees.';
    else value = p;
  }
  if (f.startsOn && f.endsOn && f.endsOn < f.startsOn) e.endsOn = 'The last day must be on or after the start day.';
  if (!editing && f.endsOn && f.endsOn < isoDateIST(0)) e.endsOn = 'The last day is in the past.';
  let maxUses: number | null = null;
  if (f.maxUses.trim()) {
    const n = Number(f.maxUses);
    if (!/^\d+$/.test(f.maxUses.trim()) || n < 1 || n > 100000) e.maxUses = 'Enter a whole number of 1 or more, or leave it empty for no limit.';
    else if (editing && n < editing.usedCount) e.maxUses = `This code has already been used ${editing.usedCount} times.`;
    else maxUses = n;
  }
  if (Object.keys(e).length) return { errors: e, input: null };
  return {
    errors: e,
    input: {
      code,
      type: f.type,
      value,
      appliesTo: PLAN_IDS.filter((p) => f.appliesTo.includes(p)),
      active: f.active,
      startsAt: startOfDayIST(f.startsOn),
      expiresAt: endOfDayIST(f.endsOn),
      maxUses,
    },
  };
}

function CouponModal({
  coupon,
  existingCodes,
  prices,
  pricesKnown,
  onClose,
  onSaved,
}: {
  coupon: CouponX | null;
  existingCodes: string[];
  prices: Record<PlanId, number>;
  pricesKnown: boolean;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const start = useMemo(() => toCForm(coupon), [coupon]);
  const [f, setF] = useState<CForm>(start);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const dirty = !sameJson(f, start);
  useUnsavedChanges(dirty);
  const { errors, input } = validateC(f, existingCodes, coupon);
  const err = (k: string) => (submitted ? errors[k] : undefined);

  const close = async () => {
    if (dirty && !(await confirm({ title: 'Discard changes?', message: 'Your changes to this coupon have not been saved.', confirmLabel: 'Discard', tone: 'danger' }))) return;
    onClose();
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setServerError(null);
    if (!input) return;
    setSaving(true);
    try {
      if (coupon) await adminApi.coupons.update(coupon._id, input);
      else await adminApi.coupons.create(input);
      toast.success(coupon ? `Coupon ${input.code} saved.` : `Coupon ${input.code} added. It works straight away${input.active ? '' : ' once switched on'}.`);
      setF(start);
      await onSaved();
    } catch (err2) {
      setServerError(isApiError(err2) && err2.status === 409 ? 'Another coupon already uses this code.' : errorMessage(err2, 'Could not save the coupon. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  const example = (() => {
    if (!input && (errors.percent || errors.amount)) return null;
    const c = { type: f.type, value: f.type === 'percent' ? Number(f.percent) : (parseRupees(f.amount) ?? 0) };
    if (!c.value) return null;
    const plans = f.appliesTo.length ? PLAN_IDS.filter((p) => f.appliesTo.includes(p)) : PLAN_IDS;
    return plans.map((p) => {
      const r = applyCoupon(c, prices[p]);
      return `On the ${PLAN_TITLE[p]} (${formatINR(prices[p])}) the customer pays ${formatINR(r.finalPaise)}`;
    });
  })();

  return (
    <Modal open onClose={() => void close()} title={coupon ? `Edit coupon ${coupon.code}` : 'Add coupon'} size="lg">
      <form onSubmit={submit} noValidate className="space-y-5">
        <TextInput
          id="coupon-code"
          label="Code"
          required
          value={f.code}
          onChange={(v) => setF({ ...f, code: v.toUpperCase().replace(/\s+/g, '') })}
          error={err('code')}
          placeholder="e.g. SAVE10"
          autoComplete="off"
          autoCapitalize="characters"
          className="font-mono"
          hint={coupon && coupon.usedCount > 0 ? 'Changing the code of a used coupon keeps its usage count.' : 'Customers can type it in small or capital letters.'}
          data-autofocus
        />
        <fieldset>
          <legend className="block text-sm font-medium text-(--admin-body) mb-2">Discount type</legend>
          <div className="flex flex-wrap gap-4">
            {(
              [
                ['percent', 'Percentage'],
                ['flat', 'Fixed amount (₹)'],
              ] as const
            ).map(([v, label]) => (
              <label key={v} className="flex items-center gap-2 text-sm text-(--admin-body) cursor-pointer">
                <input type="radio" name="coupon-kind" className="accent-emerald-500" checked={f.type === v} onChange={() => setF({ ...f, type: v })} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {f.type === 'percent' ? (
          <TextInput id="coupon-percent" label="Percentage off (%)" type="number" min={1} max={100} inputMode="numeric" value={f.percent} onChange={(v) => setF({ ...f, percent: v })} error={err('percent')} placeholder="e.g. 10" fieldClassName="max-w-xs" />
        ) : (
          <TextInput id="coupon-amount" label="Amount off (₹)" prefix="₹" inputMode="numeric" value={f.amount} onChange={(v) => setF({ ...f, amount: v })} error={err('amount')} placeholder="e.g. 500" fieldClassName="max-w-xs" />
        )}
        <fieldset>
          <legend className="block text-sm font-medium text-(--admin-body) mb-1">Plans</legend>
          <p className="mb-2 text-xs text-(--admin-subtle)">Leave every box empty for all plans. Coupons never apply to the “Pay agreed amount” link.</p>
          <div className="flex flex-wrap gap-4">
            {PLAN_IDS.map((p) => (
              <label key={p} className="flex items-center gap-2 text-sm text-(--admin-body) cursor-pointer">
                <input type="checkbox" className="accent-emerald-500" checked={f.appliesTo.includes(p)} onChange={(e) => setF({ ...f, appliesTo: e.target.checked ? [...f.appliesTo, p] : f.appliesTo.filter((x) => x !== p) })} />
                {PLAN_TITLE[p]}
              </label>
            ))}
          </div>
          <p className="mt-1 text-xs text-(--admin-muted)">{f.appliesTo.length ? `Works on: ${PLAN_IDS.filter((p) => f.appliesTo.includes(p)).map((p) => PLAN_TITLE[p]).join(', ')}.` : 'Works on all plans.'}</p>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextInput id="coupon-starts" type="date" label="Start day" optional value={f.startsOn} onChange={(v) => setF({ ...f, startsOn: v })} hint="Works from the start of this day (India time)." />
          <TextInput id="coupon-ends" type="date" label="Last day" optional value={f.endsOn} min={f.startsOn || undefined} onChange={(v) => setF({ ...f, endsOn: v })} error={err('endsOn')} hint="Works until the end of this day (India time)." />
          <TextInput id="coupon-max-uses" type="number" min={1} label="Use limit" optional inputMode="numeric" value={f.maxUses} onChange={(v) => setF({ ...f, maxUses: v })} error={err('maxUses')} placeholder="No limit" hint="Paid bookings that can use it." />
        </div>
        {coupon && <p className="text-sm text-(--admin-muted)">Used so far: {coupon.usedCount} (read-only)</p>}
        <div className="rounded-lg border border-(--admin-line)/60 bg-(--admin-surface) p-4">
          <Toggle id="coupon-active" label="Active" checked={f.active} onChange={(v) => setF({ ...f, active: v })} description={f.active ? 'On: customers can use this code.' : 'Off: customers cannot use this code.'} />
        </div>
        {example && (
          <div aria-live="polite" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-(--admin-accent-soft)">
            <p className="font-medium">Example {pricesKnown ? "at today's prices" : "at the default prices (today's prices could not be loaded)"}</p>
            <ul className="mt-1 space-y-0.5">
              {example.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        )}
        {serverError && (
          <p role="alert" className={cx(errorTextCls, 'text-sm')}>
            {serverError}
          </p>
        )}
        {submitted && !input && <p className={cx(errorTextCls, 'text-sm')}>Please fix the highlighted fields.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={btnSecondary} onClick={() => void close()}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={saving}>
            {saving && <Spinner size={16} />}
            {saving ? 'Saving...' : 'Save coupon'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
