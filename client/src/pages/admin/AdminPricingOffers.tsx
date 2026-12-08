/**
 * Pricing & Offers: plan prices (₹ → paise), Best Value, bonuses, the offer
 * (switch, schedule window IST, tag/headline, old prices, free months,
 * agreed-amount free months) and the offer strip — one form, live preview of
 * the plan cards, per-month warnings and a "Check before saving" summary.
 */
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, Check, Gift, Plus, Trash2 } from 'lucide-react';
import { PLAN_IDS, type PlanId, type PricingConfig, type PricingConfigInput, type PricingOffer } from '@shared/types';
import { adminApi } from '@/lib/adminApi';
import { errorMessage } from '@/lib/api';
import { isValidPromoLink, mediaUrl } from '@/lib/asset';
import { useApi } from '@/hooks/useApi';
import { useSiteContent } from '@/hooks/useSiteContent';
import { bonusesView, formatINR, formatRupeesFloor, monthsLabel, planDisplay, PLAN_MONTHS } from '@/hooks/usePricingPlans';
import { AdminPage, Card, CardTitle, ErrorState, LoadingCards, Notice, Spinner, TextArea, TextInput, Toggle } from '@/components/admin/ui';
import { useConfirm, useToast, useUnsavedChanges } from '@/components/admin/AdminProviders';
import { btnLink, btnPrimary, btnSecondary, cx, errorTextCls, iconBtn, iconBtnDanger, inputCls, inputErrorCls } from '@/components/admin/styles';
import ImageUploader from '@/components/admin/ImageUploader';
import ContentHistoryPanel, { HistoryButton } from '@/components/admin/ContentHistoryPanel';
import { paiseToInput, parseRupees, sameJson } from '@/components/admin/adminFormat';

const L = { bestValueLabel: 20, offerName: 60, offerLabel: 30, offerHeadline: 80, bonusItem: 60, cardLine: 40, heroFact: 60, alt: 200, link: 500, planTitle: 30 };
const PLAN_TITLE: Record<PlanId, string> = { '1-month': '1 Month Plan', '3-month': '3 Month Plan', '6-month': '6 Month Plan' };
const STRIP_SPECS = {
  desktop: { width: 2048, height: 768, ratio: '8:3', note: 'Shown whole on screens 640px and wider. Put any words that are in the image into the alt text.' },
  mobile: { width: 1080, height: 600, ratio: '9:5', note: 'Shown whole on screens narrower than 640px (about 217px tall on a 390px phone).' },
};

/* ------------------------------------------------------------------------ */
/* Form model                                                                */
/* ------------------------------------------------------------------------ */

interface PlanForm {
  planId: PlanId;
  title: string;
  months: number;
  price: string;
  highlight: boolean;
}
interface OfferPlanForm {
  planId: PlanId;
  extraMonths: string;
  oldPrice: string;
}
interface FormState {
  bestValueLabel: string;
  plans: PlanForm[];
  bonuses: { items: string[]; planIds: PlanId[]; cardLine: string; heroFact: string };
  offer: {
    active: boolean;
    name: string;
    label: string;
    headline: string;
    startsAt: string;
    endsAt: string;
    plans: OfferPlanForm[];
    agreedExtraMonths: string;
  };
  strip: { desktopImage: string; desktopImagePublicId: string; mobileImage: string; mobileImagePublicId: string; alt: string; linkUrl: string };
}

/** ISO → "YYYY-MM-DDTHH:mm" in IST for <input type="datetime-local">. */
function isoToIstInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const ist = new Date(d.getTime() + 330 * 60_000);
  return ist.toISOString().slice(0, 16);
}
/** IST "YYYY-MM-DDTHH:mm" → ISO UTC (null when empty/invalid). */
function istInputToIso(v: string): string | null {
  if (!v) return null;
  const d = new Date(`${v}:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function toForm(p: PricingConfig, o: PricingOffer): FormState {
  return {
    bestValueLabel: p.bestValueLabel ?? 'Best Value',
    plans: PLAN_IDS.map((id) => {
      const plan = p.plans.find((x) => x.planId === id);
      return { planId: id, title: plan?.title ?? PLAN_TITLE[id], months: PLAN_MONTHS[id], price: plan ? paiseToInput(plan.amountPaise) : '', highlight: plan?.highlight ?? false };
    }),
    bonuses: {
      items: [...(p.bonuses?.items ?? [])],
      planIds: PLAN_IDS.filter((id) => p.bonuses?.planIds?.includes(id)),
      cardLine: p.bonuses?.cardLine ?? '',
      heroFact: p.bonuses?.heroFact ?? '',
    },
    offer: {
      active: Boolean(o.active),
      name: o.name ?? '',
      label: o.label ?? '',
      headline: o.headline ?? '',
      startsAt: isoToIstInput(o.startsAt),
      endsAt: isoToIstInput(o.endsAt),
      plans: PLAN_IDS.map((id) => {
        const op = o.plans?.find((x) => x.planId === id);
        return { planId: id, extraMonths: String(op?.extraMonths ?? 0), oldPrice: op?.oldPricePaise ? paiseToInput(op.oldPricePaise) : '' };
      }),
      agreedExtraMonths: String(o.agreedExtraMonths ?? 0),
    },
    strip: {
      desktopImage: o.strip?.desktopImage ?? '',
      desktopImagePublicId: o.strip?.desktopImagePublicId ?? '',
      mobileImage: o.strip?.mobileImage ?? '',
      mobileImagePublicId: o.strip?.mobileImagePublicId ?? '',
      alt: o.strip?.alt ?? '',
      linkUrl: o.strip?.linkUrl ?? '',
    },
  };
}

const wholeMonths = (v: string): number | null => (/^\d{1,2}$/.test(v.trim()) && Number(v) <= 12 ? Number(v) : null);

interface Parsed {
  errors: Record<string, string>;
  pricing: PricingConfigInput | null;
  offer: PricingOffer | null;
  prices: Partial<Record<PlanId, number>>;
}

function parse(f: FormState, prevOffer: PricingOffer): Parsed {
  const errors: Record<string, string> = {};
  const prices: Partial<Record<PlanId, number>> = {};
  for (const p of f.plans) {
    const paise = parseRupees(p.price);
    if (paise === null || paise < 100) errors[`price-${p.planId}`] = 'Enter a price of at least ₹1, for example 9,999.';
    else prices[p.planId] = paise;
    if (!p.title.trim()) errors[`title-${p.planId}`] = 'Enter the plan name.';
    else if (p.title.trim().length > L.planTitle) errors[`title-${p.planId}`] = `Keep it to ${L.planTitle} characters.`;
  }
  if (f.plans.filter((p) => p.highlight).length !== 1) errors.bestValue = 'Choose exactly one Best Value plan.';
  if (!f.bestValueLabel.trim()) errors.bestValueLabel = 'Enter the badge text.';
  else if (f.bestValueLabel.trim().length > L.bestValueLabel) errors.bestValueLabel = `Keep it to ${L.bestValueLabel} characters.`;
  const items = f.bonuses.items.map((x) => x.trim());
  if (items.length < 1 || items.length > 6) errors.bonusItems = 'List between 1 and 6 bonus items.';
  items.forEach((x, i) => {
    if (!x) errors[`bonus-${i}`] = 'Write the bonus, or remove this line.';
    else if (x.length > L.bonusItem) errors[`bonus-${i}`] = `Keep it to ${L.bonusItem} characters.`;
  });
  if (f.bonuses.cardLine.trim().length > L.cardLine) errors.cardLine = `Keep it to ${L.cardLine} characters.`;
  if (f.bonuses.heroFact.trim().length > L.heroFact) errors.heroFact = `Keep it to ${L.heroFact} characters.`;

  const o = f.offer;
  if (o.name.trim().length > L.offerName) errors.offerName = `Keep it to ${L.offerName} characters.`;
  if (o.label.trim().length > L.offerLabel) errors.offerLabel = `Keep it to ${L.offerLabel} characters.`;
  if (o.headline.trim().length > L.offerHeadline) errors.offerHeadline = `Keep it to ${L.offerHeadline} characters.`;
  const offerPlans = o.plans.map((op) => {
    const extra = wholeMonths(op.extraMonths);
    if (extra === null) errors[`extra-${op.planId}`] = 'Enter a whole number from 0 to 12.';
    let old: number | null = null;
    if (op.oldPrice.trim()) {
      old = parseRupees(op.oldPrice);
      if (old === null || old < 100) errors[`old-${op.planId}`] = 'Enter a valid old price, or leave it empty.';
      else if (o.active && prices[op.planId] !== undefined && old <= (prices[op.planId] as number)) errors[`old-${op.planId}`] = 'The old price must be above the current price.';
    }
    return { planId: op.planId, extraMonths: extra ?? 0, oldPricePaise: old };
  });
  const agreed = wholeMonths(o.agreedExtraMonths);
  if (agreed === null) errors.agreed = 'Enter a whole number from 0 to 12.';
  const startsAt = istInputToIso(o.startsAt);
  const endsAt = istInputToIso(o.endsAt);
  if (startsAt && endsAt && endsAt <= startsAt) errors.endsAt = 'The end must be after the start.';
  if (o.active && !(agreed && agreed > 0) && !offerPlans.some((p) => p.extraMonths > 0 || p.oldPricePaise !== null)) {
    errors.offerActive = 'The offer can only be switched on when it gives free months or shows an old price.';
  }
  const s = f.strip;
  if (!isValidPromoLink(s.linkUrl.trim())) errors.stripLink = 'Enter a page on this site starting with / or a full https:// link, with no spaces.';
  if ((s.desktopImage || s.mobileImage) && !s.alt.trim()) errors.stripAlt = 'Add alt text for the offer strip, including any words in the image.';
  if (s.alt.trim().length > L.alt) errors.stripAlt = `Keep it to ${L.alt} characters.`;

  const ok = Object.keys(errors).length === 0;
  return {
    errors,
    prices,
    pricing: ok
      ? {
          bestValueLabel: f.bestValueLabel.trim(),
          plans: f.plans.map((p) => ({ planId: p.planId, title: p.title.trim(), months: p.months, amountPaise: prices[p.planId] as number, highlight: p.highlight })),
          bonuses: { items, planIds: PLAN_IDS.filter((id) => f.bonuses.planIds.includes(id)), cardLine: f.bonuses.cardLine.trim(), heroFact: f.bonuses.heroFact.trim() },
        }
      : null,
    offer: ok
      ? {
          ...prevOffer,
          active: o.active,
          name: o.name.trim(),
          label: o.label.trim(),
          headline: o.headline.trim(),
          plans: offerPlans,
          agreedExtraMonths: agreed ?? 0,
          startsAt,
          endsAt,
          strip: { ...s, alt: s.alt.trim(), linkUrl: s.linkUrl.trim() },
        }
      : null,
  };
}

/** Plain-words list of what changes (for "Check before saving"). */
function describeChanges(a: FormState, b: FormState): string[] {
  const out: string[] = [];
  const q = (s: string) => (s ? `“${s}”` : '(empty)');
  b.plans.forEach((p, i) => {
    const o = a.plans[i];
    if (o.price !== p.price) out.push(`${p.title} price ₹${o.price || '—'} → ₹${p.price || '—'}`);
    if (o.title !== p.title) out.push(`Plan name ${q(o.title)} → ${q(p.title)}`);
  });
  const hiA = a.plans.find((p) => p.highlight)?.title;
  const hiB = b.plans.find((p) => p.highlight)?.title;
  if (hiA !== hiB) out.push(`Best Value plan ${hiA ?? '—'} → ${hiB ?? '—'}`);
  if (a.bestValueLabel !== b.bestValueLabel) out.push(`Best Value badge ${q(a.bestValueLabel)} → ${q(b.bestValueLabel)}`);
  if (!sameJson(a.bonuses.items, b.bonuses.items)) out.push('Bonus list changed');
  if (!sameJson(a.bonuses.planIds, b.bonuses.planIds)) out.push(`Bonuses included with: ${b.bonuses.planIds.map((id) => PLAN_MONTHS[id]).join(', ') || 'no plan'}`);
  if (a.bonuses.cardLine !== b.bonuses.cardLine) out.push(`Pricing card bonus line ${q(a.bonuses.cardLine)} → ${q(b.bonuses.cardLine)}`);
  if (a.bonuses.heroFact !== b.bonuses.heroFact) out.push(`Classes hero bonus fact ${q(a.bonuses.heroFact)} → ${q(b.bonuses.heroFact)}`);
  if (a.offer.active !== b.offer.active) out.push(b.offer.active ? 'Offer switched ON' : 'Offer switched OFF');
  if (a.offer.name !== b.offer.name) out.push(`Offer name ${q(a.offer.name)} → ${q(b.offer.name)}`);
  if (a.offer.label !== b.offer.label) out.push(`Offer tag ${q(a.offer.label)} → ${q(b.offer.label)}`);
  if (a.offer.headline !== b.offer.headline) out.push(`Offer headline ${q(a.offer.headline)} → ${q(b.offer.headline)}`);
  if (a.offer.startsAt !== b.offer.startsAt || a.offer.endsAt !== b.offer.endsAt) out.push('Offer dates changed');
  b.offer.plans.forEach((p, i) => {
    const o = a.offer.plans[i];
    if (o.extraMonths !== p.extraMonths) out.push(`${PLAN_TITLE[p.planId]} free months ${o.extraMonths} → ${p.extraMonths}`);
    if (o.oldPrice !== p.oldPrice) out.push(`${PLAN_TITLE[p.planId]} old price ${o.oldPrice ? `₹${o.oldPrice}` : 'none'} → ${p.oldPrice ? `₹${p.oldPrice}` : 'none'}`);
  });
  if (a.offer.agreedExtraMonths !== b.offer.agreedExtraMonths) out.push(`Custom-amount free months ${a.offer.agreedExtraMonths} → ${b.offer.agreedExtraMonths}`);
  if (a.strip.desktopImage !== b.strip.desktopImage) out.push(b.strip.desktopImage ? 'New desktop offer strip image' : 'Desktop offer strip image removed');
  if (a.strip.mobileImage !== b.strip.mobileImage) out.push(b.strip.mobileImage ? 'New mobile offer strip image' : 'Mobile offer strip image removed');
  if (a.strip.alt !== b.strip.alt) out.push('Offer strip alt text changed');
  if (a.strip.linkUrl !== b.strip.linkUrl) out.push(`Offer strip link ${q(a.strip.linkUrl)} → ${q(b.strip.linkUrl)}`);
  return out;
}

/* ------------------------------------------------------------------------ */
/* Screen                                                                    */
/* ------------------------------------------------------------------------ */

export default function AdminPricingOffers() {
  const toast = useToast();
  const confirm = useConfirm();
  const { refresh: refreshSite } = useSiteContent();
  const remote = useApi(async (signal) => {
    const [pricing, offer] = await Promise.all([adminApi.pricing.get(signal), adminApi.pricingOffers.get(signal)]);
    return { pricing, offer };
  }, []);
  const saved = useMemo(() => (remote.data ? toForm(remote.data.pricing, remote.data.offer) : null), [remote.data]);
  const [form, setForm] = useState<FormState | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  useEffect(() => {
    if (saved) setForm(saved);
  }, [saved]);

  const dirty = Boolean(form && saved && !sameJson(form, saved));
  useUnsavedChanges(dirty);

  if (remote.loading && !form) {
    return (
      <AdminPage title="Pricing & Offers" subtitle="Prices, bonuses and the offer. Nothing goes live until you press Save changes.">
        <LoadingCards label="Loading Pricing & Offers" count={3} />
      </AdminPage>
    );
  }
  if (!form || !saved || !remote.data) {
    return (
      <AdminPage title="Pricing & Offers" subtitle="Prices, bonuses and the offer. Nothing goes live until you press Save changes.">
        <ErrorState title="Unable to load Pricing & Offers." message={remote.error ?? 'Check your connection and try again.'} onRetry={remote.reload} />
      </AdminPage>
    );
  }

  const parsed = parse(form, remote.data.offer);
  const err = (k: string) => (submitted ? parsed.errors[k] : undefined);
  const set = (patch: Partial<FormState>) => setForm({ ...form, ...patch });
  const setOffer = (patch: Partial<FormState['offer']>) => setForm({ ...form, offer: { ...form.offer, ...patch } });
  const setStrip = (patch: Partial<FormState['strip']>) => setForm({ ...form, strip: { ...form.strip, ...patch } });
  const setPlan = (id: PlanId, patch: Partial<PlanForm>) => setForm({ ...form, plans: form.plans.map((p) => (p.planId === id ? { ...p, ...patch } : p)) });
  const setOfferPlan = (id: PlanId, patch: Partial<OfferPlanForm>) => setOffer({ plans: form.offer.plans.map((p) => (p.planId === id ? { ...p, ...patch } : p)) });
  const setBonusItems = (items: string[]) => set({ bonuses: { ...form.bonuses, items } });

  // Preview + warnings use whatever parses right now.
  const previewPlans = form.plans.map((p) => ({ ...p, amountPaise: parsed.prices[p.planId] ?? null }));
  const offerPreview = {
    active: true,
    plans: form.offer.plans.map((op) => ({ planId: op.planId, extraMonths: wholeMonths(op.extraMonths) ?? 0, oldPricePaise: parseRupees(op.oldPrice) })),
  };
  const perMonth = previewPlans.every((p) => p.amountPaise !== null)
    ? previewPlans.map((p) => {
        const extra = form.offer.active ? (offerPreview.plans.find((x) => x.planId === p.planId)?.extraMonths ?? 0) : 0;
        return { planId: p.planId, months: p.months, perMonthPaise: Math.floor((p.amountPaise as number) / (p.months + extra)) };
      })
    : [];
  const perMonthWarnings = perMonth.flatMap((a) => perMonth.filter((b) => b.months > a.months && b.perMonthPaise > a.perMonthPaise).map((b) => ({ longer: b, shorter: a })));
  const bonusView = bonusesView(form.bonuses);
  const offerLiveNow = (() => {
    const o = remote.data.offer;
    if (!o.active) return false;
    const now = Date.now();
    if (o.startsAt && Date.parse(o.startsAt) > now) return false;
    if (o.endsAt && Date.parse(o.endsAt) <= now) return false;
    return true;
  })();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form || !saved || !remote.data) return;
    setSubmitted(true);
    const p = parse(form, remote.data.offer);
    if (!p.pricing || !p.offer) {
      toast.error('Fix the highlighted fields first.');
      return;
    }
    const changes = describeChanges(saved, form);
    const ok = await confirm({
      title: 'Check before saving',
      message: (
        <>
          <p>These changes go live on the website as soon as you save:</p>
          <ul className="list-disc pl-5 space-y-1 text-(--admin-text)">
            {changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p className="text-(--admin-muted)">Prices and offers apply to new payments only. Past bookings never change.</p>
        </>
      ),
      confirmLabel: 'Save',
      cancelLabel: 'Go back',
    });
    if (!ok) return;
    setSaving(true);
    const pricingChanged = !sameJson({ b: saved.bestValueLabel, p: saved.plans, bo: saved.bonuses }, { b: form.bestValueLabel, p: form.plans, bo: form.bonuses });
    const offerChanged = !sameJson({ o: saved.offer, s: saved.strip }, { o: form.offer, s: form.strip });
    try {
      let pricing = remote.data.pricing;
      let offer = remote.data.offer;
      // Prices first: offer validation (old price > price) depends on them.
      if (pricingChanged) pricing = (await adminApi.pricing.update(p.pricing)) ?? pricing;
      if (offerChanged) offer = (await adminApi.pricingOffers.update(p.offer)) ?? offer;
      remote.setData({ pricing, offer });
      setSubmitted(false);
      toast.success('Saved. Visitors see the new prices and offer the next time they open the website.');
      void refreshSite();
    } catch (err2) {
      toast.error(errorMessage(err2, 'Pricing & Offers could not be saved. Please try again.'));
      void remote.reload();
    } finally {
      setSaving(false);
    }
  }

  const resetSection = (section: 'prices' | 'bonuses' | 'offer' | 'strip') => {
    if (section === 'prices') set({ plans: saved.plans, bestValueLabel: saved.bestValueLabel });
    if (section === 'bonuses') set({ bonuses: saved.bonuses });
    if (section === 'offer') set({ offer: saved.offer });
    if (section === 'strip') set({ strip: saved.strip });
  };
  const sectionDirty = {
    prices: !sameJson({ p: form.plans, b: form.bestValueLabel }, { p: saved.plans, b: saved.bestValueLabel }),
    bonuses: !sameJson(form.bonuses, saved.bonuses),
    offer: !sameJson(form.offer, saved.offer),
    strip: !sameJson(form.strip, saved.strip),
  };
  const ResetBtn = ({ s }: { s: keyof typeof sectionDirty }) =>
    sectionDirty[s] ? (
      <button type="button" className={btnLink} onClick={() => resetSection(s)}>
        Undo changes in this card
      </button>
    ) : null;

  return (
    <AdminPage title="Pricing & Offers" subtitle="Prices, bonuses and the offer. Nothing goes live until you press Save changes." actions={<HistoryButton onClick={() => setHistoryOpen(true)} />} wide>
      <form onSubmit={onSubmit} noValidate aria-busy={saving} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0 space-y-6">
          {/* Prices */}
          <Card labelledBy="prices-title">
            <CardTitle id="prices-title" description="What each plan costs. Customers pay these amounts; new payments use the saved prices." actions={<ResetBtn s="prices" />}>
              Prices
            </CardTitle>
            <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
              {form.plans.map((p) => (
                <div key={p.planId} className="rounded-lg border border-(--admin-line)/60 bg-(--admin-surface) p-3 space-y-3">
                  <TextInput label="Plan name" value={p.title} onChange={(v) => setPlan(p.planId, { title: v })} limit={L.planTitle} error={err(`title-${p.planId}`)} />
                  <TextInput
                    id={`price-${p.planId}`}
                    label={`${monthsLabel(p.months)} price`}
                    prefix="₹"
                    inputMode="decimal"
                    value={p.price}
                    onChange={(v) => setPlan(p.planId, { price: v })}
                    error={err(`price-${p.planId}`)}
                    hint={parseRupees(p.price) !== null && p.months > 1 ? `${formatRupeesFloor(Math.floor((parseRupees(p.price) as number) / p.months))} per month` : undefined}
                  />
                  <label className="flex items-center gap-2 text-sm text-(--admin-body) cursor-pointer">
                    <input type="radio" name="best-value" className="accent-emerald-500" checked={p.highlight} onChange={() => set({ plans: form.plans.map((x) => ({ ...x, highlight: x.planId === p.planId })) })} aria-label={`Mark the ${p.title} as Best Value`} />
                    Best Value
                  </label>
                </div>
              ))}
            </div>
            {err('bestValue') && <p className={errorTextCls}>{err('bestValue')}</p>}
            <div className="mt-4 max-w-sm">
              <TextInput id="best-value-label" label="Best Value badge text" value={form.bestValueLabel} onChange={(v) => set({ bestValueLabel: v })} limit={L.bestValueLabel} error={err('bestValueLabel')} />
            </div>
          </Card>

          {/* Bonuses */}
          <Card labelledBy="bonuses-title">
            <CardTitle id="bonuses-title" description="Extras included with chosen plans. They stay the same whether or not an offer is on." actions={<ResetBtn s="bonuses" />}>
              Bonuses
            </CardTitle>
            <ol className="space-y-2">
              {form.bonuses.items.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`bonus-${i}`} className="sr-only">
                      Bonus item {i + 1}
                    </label>
                    <input
                      id={`bonus-${i}`}
                      value={item}
                      onChange={(e) => setBonusItems(form.bonuses.items.map((x, j) => (j === i ? e.target.value : x)))}
                      aria-invalid={err(`bonus-${i}`) ? true : undefined}
                      className={cx(inputCls, err(`bonus-${i}`) && inputErrorCls)}
                    />
                    {err(`bonus-${i}`) && <p className={errorTextCls}>{err(`bonus-${i}`)}</p>}
                  </div>
                  <span className={cx('mt-3 text-xs tabular-nums', item.length > L.bonusItem ? 'text-(--admin-danger)' : 'text-(--admin-subtle)')}>
                    {item.length}/{L.bonusItem}
                  </span>
                  <button type="button" className={iconBtn} onClick={() => setBonusItems(moveArr(form.bonuses.items, i, i - 1))} disabled={i === 0} aria-label={`Move bonus item ${i + 1} up`}>
                    <ArrowUp size={15} aria-hidden="true" />
                  </button>
                  <button type="button" className={iconBtn} onClick={() => setBonusItems(moveArr(form.bonuses.items, i, i + 1))} disabled={i === form.bonuses.items.length - 1} aria-label={`Move bonus item ${i + 1} down`}>
                    <ArrowDown size={15} aria-hidden="true" />
                  </button>
                  <button type="button" className={iconBtnDanger} onClick={() => setBonusItems(form.bonuses.items.filter((_, j) => j !== i))} disabled={form.bonuses.items.length <= 1} aria-label={`Remove bonus item ${i + 1}`}>
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
            {err('bonusItems') && <p className={errorTextCls}>{err('bonusItems')}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" className={btnSecondary} onClick={() => setBonusItems([...form.bonuses.items, ''])} disabled={form.bonuses.items.length >= 6}>
                <Plus size={15} aria-hidden="true" /> Add bonus item
              </button>
              <span className="text-xs text-(--admin-subtle)">Up to 6 items, shown exactly as typed.</span>
            </div>
            <fieldset className="mt-5">
              <legend className="text-sm font-medium text-(--admin-body) mb-2">Included with</legend>
              <div className="flex flex-wrap gap-4">
                {PLAN_IDS.map((id) => (
                  <label key={id} className="flex items-center gap-2 text-sm text-(--admin-body) cursor-pointer">
                    <input
                      type="checkbox"
                      className="accent-emerald-500"
                      checked={form.bonuses.planIds.includes(id)}
                      onChange={(e) => set({ bonuses: { ...form.bonuses, planIds: e.target.checked ? PLAN_IDS.filter((x) => x === id || form.bonuses.planIds.includes(x)) : form.bonuses.planIds.filter((x) => x !== id) } })}
                    />
                    {PLAN_TITLE[id]}
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs text-(--admin-subtle)">{bonusView.heading ? `The site will say: "${bonusView.heading}".` : 'No plan ticked: every bonus mention is hidden on the site.'}</p>
            </fieldset>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <TextInput id="bonus-card-line" label="Pricing card bonus line" value={form.bonuses.cardLine} onChange={(v) => set({ bonuses: { ...form.bonuses, cardLine: v } })} limit={L.cardLine} error={err('cardLine')} />
              <TextInput id="bonus-hero-fact" label="Classes hero bonus fact" value={form.bonuses.heroFact} onChange={(v) => set({ bonuses: { ...form.bonuses, heroFact: v } })} limit={L.heroFact} error={err('heroFact')} />
            </div>
          </Card>

          {/* Offer */}
          <Card labelledBy="offer-title">
            <CardTitle
              id="offer-title"
              description={
                <>
                  Live on the website now: <strong className={offerLiveNow ? 'text-(--admin-accent)' : 'text-(--admin-muted)'}>{offerLiveNow ? 'ON' : 'OFF'}</strong>. Prepare the offer with the switch off, then turn it on and save.
                </>
              }
              actions={<ResetBtn s="offer" />}
            >
              Offer
            </CardTitle>
            <div className="rounded-lg border border-(--admin-line)/60 bg-(--admin-surface) p-4">
              <Toggle
                id="offer-active"
                label="Offer on the website"
                checked={form.offer.active}
                onChange={(v) => setOffer({ active: v })}
                description={form.offer.active ? 'On after you save: the tag, headline, old prices, free months and offer strip appear.' : 'Off after you save: no offer is shown. Its settings are kept for next time.'}
              />
              {err('offerActive') && <p className={errorTextCls}>{err('offerActive')}</p>}
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <TextInput id="offer-name" label="Offer name (admin only)" value={form.offer.name} onChange={(v) => setOffer({ name: v })} limit={L.offerName} error={err('offerName')} placeholder="e.g. Diwali 2026" />
              <TextInput id="offer-label" label="Offer tag" value={form.offer.label} onChange={(v) => setOffer({ label: v })} limit={L.offerLabel} error={err('offerLabel')} placeholder="e.g. Diwali offer" />
              <TextInput id="offer-headline" label="Offer headline" value={form.offer.headline} onChange={(v) => setOffer({ headline: v })} limit={L.offerHeadline} error={err('offerHeadline')} placeholder="e.g. Pay for 3 months, practise for 6" />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <TextInput id="offer-starts" type="datetime-local" label="Starts (IST)" optional value={form.offer.startsAt} onChange={(v) => setOffer({ startsAt: v })} hint="Empty: starts as soon as the switch is on." />
              <TextInput id="offer-ends" type="datetime-local" label="Ends (IST)" optional value={form.offer.endsAt} onChange={(v) => setOffer({ endsAt: v })} error={err('endsAt')} hint="Empty: runs until you switch it off." />
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
              {form.offer.plans.map((op) => {
                const plan = form.plans.find((p) => p.planId === op.planId)!;
                const extra = wholeMonths(op.extraMonths);
                const price = parsed.prices[op.planId];
                const disp = price !== undefined ? planDisplay({ planId: op.planId, months: plan.months, amountPaise: price }, { ...offerPreview, active: true }, null) : null;
                return (
                  <div key={op.planId} className="rounded-lg border border-(--admin-line)/60 bg-(--admin-surface) p-3 space-y-3">
                    <p className="text-sm font-semibold text-(--admin-fg)">{plan.title}</p>
                    <TextInput id={`extra-${op.planId}`} label="Free months added on top (0 = none)" type="number" min={0} max={12} step={1} value={op.extraMonths} onChange={(v) => setOfferPlan(op.planId, { extraMonths: v })} error={err(`extra-${op.planId}`)} />
                    <TextInput id={`old-${op.planId}`} label="Old price, shown crossed out (optional)" prefix="₹" inputMode="decimal" value={op.oldPrice} onChange={(v) => setOfferPlan(op.planId, { oldPrice: v })} error={err(`old-${op.planId}`)} />
                    {op.oldPrice.trim() !== '' && <p className="text-xs text-(--admin-warning)">Use a price you genuinely charged before. Showing a made-up old price can break consumer law.</p>}
                    {extra !== null && (
                      <p className="text-sm text-(--admin-accent-softer)">
                        {extra > 0 ? `Customer pays for ${monthsLabel(plan.months)} and practises for ${plan.months + extra}.` : `Customer pays for ${monthsLabel(plan.months)} and practises for ${monthsLabel(plan.months)} (no free months).`}
                      </p>
                    )}
                    {disp && (disp.perMonthPaise !== null || disp.savePercent !== null) && (
                      <p className="text-xs text-(--admin-muted)">
                        Shown while on as {[disp.perMonthPaise === null ? '' : `${formatRupeesFloor(disp.perMonthPaise)} ${disp.perMonthLabel}`, disp.savePercent === null ? '' : `Save ${disp.savePercent}%`].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            {perMonthWarnings.length > 0 && (
              <div role="note" aria-label="Per-month warnings" className="mt-4 space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-(--admin-warning)">
                {perMonthWarnings.map(({ longer, shorter }) => (
                  <p key={`${longer.planId}-${shorter.planId}`} className="flex gap-2">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      The {PLAN_TITLE[longer.planId]} costs more per month of practice ({formatRupeesFloor(longer.perMonthPaise)}) than the {PLAN_TITLE[shorter.planId]} ({formatRupeesFloor(shorter.perMonthPaise)}).
                    </span>
                  </p>
                ))}
              </div>
            )}
            <div className="mt-4 max-w-sm">
              <TextInput
                id="offer-agreed"
                label="Custom-amount free months"
                type="number"
                min={0}
                max={12}
                value={form.offer.agreedExtraMonths}
                onChange={(v) => setOffer({ agreedExtraMonths: v })}
                error={err('agreed')}
                hint="Added to payments made through the “Pay agreed amount” link while the offer is on (0 = none)."
              />
            </div>
          </Card>

          {/* Offer strip */}
          <Card labelledBy="strip-title">
            <CardTitle id="strip-title" description="A designed banner at the top of the Home, Classes and plan Checkout pages. It shows only while the offer is on." actions={<ResetBtn s="strip" />}>
              Offer strip
            </CardTitle>
            <div className="grid gap-5 lg:grid-cols-2">
              <ImageUploader
                label="Desktop"
                value={form.strip.desktopImage}
                savedValue={saved.strip.desktopImage}
                onChange={(url, meta) => setStrip({ desktopImage: url, desktopImagePublicId: url ? (meta?.fileId ?? form.strip.desktopImagePublicId) : '' })}
                spec={STRIP_SPECS.desktop}
                note={STRIP_SPECS.desktop.note}
                removable
                previewClass="max-h-40"
                onBusyChange={(b) => setUploading((n) => n + (b ? 1 : -1))}
              />
              <ImageUploader
                label="Mobile"
                value={form.strip.mobileImage}
                savedValue={saved.strip.mobileImage}
                onChange={(url, meta) => setStrip({ mobileImage: url, mobileImagePublicId: url ? (meta?.fileId ?? form.strip.mobileImagePublicId) : '' })}
                spec={STRIP_SPECS.mobile}
                note={STRIP_SPECS.mobile.note}
                removable
                previewClass="max-h-40"
                onBusyChange={(b) => setUploading((n) => n + (b ? 1 : -1))}
              />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <TextArea id="strip-alt" label="Offer strip alt text" rows={2} value={form.strip.alt} onChange={(v) => setStrip({ alt: v })} limit={L.alt} error={err('stripAlt')} placeholder="e.g. Diwali offer: pay for 3 months, practise for 6. Ends 15 November" hint="Required when a strip image is uploaded. Include any words that are in the image." />
              <TextInput id="strip-link" label="Offer strip link" optional value={form.strip.linkUrl} onChange={(v) => setStrip({ linkUrl: v })} limit={L.link} error={err('stripLink')} placeholder="/checkout#your-details" hint="Where tapping the strip goes. Leave empty for no link." />
            </div>
          </Card>
        </div>

        {/* Preview */}
        <aside className="min-w-0 space-y-4 xl:sticky xl:top-24 self-start">
          <PlanCardsPreview form={form} prices={parsed.prices} offer={form.offer.active ? offerPreview : null} />
          {form.offer.active && (form.strip.desktopImage || form.strip.mobileImage) && (
            <div className="rounded-xl border border-(--admin-line)/50 bg-(--admin-raised) p-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-(--admin-subtle)">Offer strip preview</p>
              <img src={mediaUrl(form.strip.desktopImage || form.strip.mobileImage, { width: 1000 })} alt={form.strip.alt || 'Offer strip preview'} className="w-full rounded-md" />
            </div>
          )}
        </aside>

        <div className="xl:col-span-2 sticky bottom-0 z-20 -mx-4 sm:mx-0 flex flex-wrap items-center justify-end gap-3 border-t sm:border sm:rounded-xl border-(--admin-line)/50 bg-(--admin-surface)/95 backdrop-blur p-4">
          <span className={cx('text-xs mr-auto', dirty ? 'text-(--admin-warning)' : 'text-(--admin-subtle)')} role="status">
            {uploading > 0 ? 'Preparing images...' : dirty ? 'Unsaved changes' : 'No unsaved changes'}
          </span>
          {submitted && Object.keys(parsed.errors).length > 0 && <span className="text-xs text-(--admin-danger)">Fix the highlighted fields first.</span>}
          {dirty && (
            <button type="button" className={btnSecondary} onClick={() => setForm(saved)}>
              Discard changes
            </button>
          )}
          <button type="submit" className={btnPrimary} disabled={!dirty || saving || uploading > 0}>
            {saving && <Spinner size={16} />}
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
      <ContentHistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} entity={['pricing', 'pricing-offer']} title="Pricing & offer changes" dirty={dirty} onRestored={() => remote.reload()} />
    </AdminPage>
  );
}

function moveArr<T>(xs: T[], from: number, to: number): T[] {
  if (to < 0 || to >= xs.length) return xs;
  const next = [...xs];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}

/* ------------------------------------------------------------------------ */
/* Plan cards preview (public look)                                          */
/* ------------------------------------------------------------------------ */

function PlanCardsPreview({
  form,
  prices,
  offer,
}: {
  form: FormState;
  prices: Partial<Record<PlanId, number>>;
  offer: { active: boolean; plans: Array<{ planId: PlanId; extraMonths: number; oldPricePaise: number | null }> } | null;
}) {
  const oneMonth = prices['1-month'] !== undefined ? { amountPaise: prices['1-month'] as number } : null;
  const bonuses = bonusesView(form.bonuses);
  return (
    <section aria-label="Preview of the pricing cards" className="rounded-xl border border-(--admin-line)/50 bg-(--admin-raised) p-3">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-(--admin-subtle)">Preview · pricing cards {offer ? '(offer on)' : '(no offer)'}</p>
      <div className="rounded-lg bg-[#F6F4EF] p-3 text-[#3E4939]">
        {offer && (form.offer.label || form.offer.headline) && (
          <div className="mb-3 text-center">
            {form.offer.label && <span className="inline-block rounded-full bg-[#CBBB8E] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em]">{form.offer.label}</span>}
            {form.offer.headline && <p className="mt-1 text-sm font-semibold">{form.offer.headline}</p>}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
          {form.plans.map((p) => {
            const price = prices[p.planId];
            const d = price !== undefined ? planDisplay({ planId: p.planId, months: p.months, amountPaise: price }, offer, oneMonth) : null;
            const hl = p.highlight;
            const hasBonus = bonuses.planIds.includes(p.planId);
            return (
              <article key={p.planId} className={cx('relative rounded-2xl p-4 text-center', hl ? 'bg-gradient-to-br from-[#3E4939] via-[#4A5744] to-[#3E4939] text-white pt-8' : 'bg-white border border-[#E8E4DC]')}>
                {hl && <div className="absolute top-0 left-1/2 -translate-x-1/2 rounded-b-xl bg-[#CBBB8E] px-3 py-1 text-[9px] font-bold uppercase tracking-[0.15em] text-[#3E4939]">{form.bestValueLabel || 'Best Value'}</div>}
                <h3 className="text-[12px] font-bold uppercase tracking-[0.1em]">{p.title}</h3>
                <div className="my-2 flex flex-wrap items-baseline justify-center gap-x-2">
                  {d?.oldPricePaise !== null && d?.oldPricePaise !== undefined && <s className={cx('text-sm', hl ? 'text-[#F0EBDD]' : 'text-[#5A6655]')}>{formatINR(d.oldPricePaise)}</s>}
                  <span className="font-family-edensor text-3xl font-bold leading-none">{price !== undefined ? formatINR(price) : '—'}</span>
                </div>
                <div className={cx('text-[12px] leading-relaxed', hl ? 'text-[#F0EBDD]' : 'text-[#5A6655]')}>
                  {d?.freeMonthsLine && <p className="font-bold">{d.freeMonthsLine}</p>}
                  {d && d.perMonthPaise === null && p.months === 1 && <p>20 live classes</p>}
                  {d && d.perMonthPaise !== null && (
                    <p>
                      {d.perMonthLabel === 'per month' ? `${formatRupeesFloor(d.perMonthPaise)}/month` : `${formatRupeesFloor(d.perMonthPaise)} ${d.perMonthLabel}`}
                      {d.savePercent !== null && <span className={cx('ml-1.5 rounded-full px-2 py-0.5 font-bold text-[#3E4939]', hl ? 'bg-[#CBBB8E]' : 'bg-[#ECE7D5]')}>Save {d.savePercent}%</span>}
                    </p>
                  )}
                  {hasBonus && bonuses.cardLine && (
                    <p className="mt-1 flex items-center justify-center gap-1">
                      <Gift size={13} aria-hidden="true" /> {bonuses.cardLine}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        {bonuses.heading && (
          <div className="mt-3 rounded-2xl bg-white p-3 border border-[#E8E4DC]">
            <p className="text-center text-[12px] font-bold uppercase tracking-[0.1em]">{form.bonuses.items.length ? 'Bonuses' : ''}</p>
            <p className="text-center text-[10px] uppercase tracking-[0.06em] text-[#887449]">{bonuses.heading}</p>
            <ul className="mt-2 space-y-1 text-[12px]">
              {bonuses.items.map((b, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Check size={13} aria-hidden="true" className="text-[#727A59]" /> {b}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {!offer && (
        <Notice tone="blue" className="mt-3 text-xs">
          Turn the offer switch on to preview the offer prices, free months and savings.
        </Notice>
      )}
    </section>
  );
}
