/**
 * Pricing plans → display data (live `usePricingPlans` chunk + index helpers `ze`/`Ve`/`D`).
 * Source: site content (`pricing` + live `offers`), loaded once by <SiteContentProvider>.
 *
 *   const { plans, loading, error, bonuses, bestValueLabel, offer } = usePricingPlans();
 *   plans[i].display.perMonthPaise / .savePercent / .oldPricePaise / .freeMonthsLine / .footnote
 *   formatINR(399900)       // "₹3,999"  (paise decimals shown only when non-zero)
 *   formatRupeesFloor(333300) // "₹3,333" (rounded down, used for per-month equivalents)
 *
 * OWNER: Frontend Dev 2 (Classes). Also used by Checkout — do not break the exported API.
 */
import { useMemo } from 'react';
import { PLAN_IDS, type Plan, type PlanId, type PricingBonuses, type SiteContentOffers } from '@shared/types';
import { useSiteContent } from '@/hooks/useSiteContent';

/** Live error copy when pricing can't be shown. */
export const PRICING_UNAVAILABLE = 'Pricing is currently unavailable. Please contact us before booking.';
export const DEFAULT_BEST_VALUE_LABEL = 'Best Value';

/** Built-in plan meta (live `T`): months per plan id. */
export const PLAN_MONTHS: Record<PlanId, number> = { '1-month': 1, '3-month': 3, '6-month': 6 };

export const DEFAULT_BONUSES: PricingBonuses = {
  items: ['Complimentary Diet Plan', 'Flexible Time Slot Option', 'Ongoing guidance and doubt support'],
  planIds: ['3-month', '6-month'],
  cardLine: 'Diet plan + flexible slots',
  heroFact: 'Diet plan on 3 and 6 month plans',
};

/* ------------------------------------------------------------------------ */
/* Pure helpers                                                               */
/* ------------------------------------------------------------------------ */

/** Live `D`: 399900 → "₹3,999"; 399950 → "₹3,999.50". */
export function formatINR(paise: number): string {
  const p = Math.trunc(paise);
  const rupees = Math.trunc(p / 100);
  const rem = Math.abs(p % 100);
  return `₹${new Intl.NumberFormat('en-IN').format(rupees)}${rem ? `.${String(rem).padStart(2, '0')}` : ''}`;
}

/** Live `de`: whole rupees rounded down, en-IN grouping — 333300 → "₹3,333". */
export function formatRupeesFloor(paise: number): string {
  return `₹${Math.floor(paise / 100).toLocaleString('en-IN')}`;
}

/** 1 → "1 month", 3 → "3 months" */
export const monthsLabel = (n: number): string => `${n} month${n === 1 ? '' : 's'}`;

/** ["3","6"] → "3 and 6"; ["1","3","6"] → "1, 3 and 6" */
export const joinAnd = (a: string[]): string =>
  a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;

const isPrice = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 100;
const isExtraMonths = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 12;

export interface PlanDisplay {
  months: number;
  /** offer bonus months (0 when none / no offer) */
  extraMonths: number;
  /** months + extraMonths */
  totalMonths: number;
  /** struck-through "was" price, null = none */
  oldPricePaise: number | null;
  /** per-month equivalent (rounded down); null for the 1-month plan */
  perMonthPaise: number | null;
  /** "per month" (no offer) | "per month of practice" (offer live) */
  perMonthLabel: 'per month' | 'per month of practice';
  /** rounded save %, null when ≤ 0 / not applicable */
  savePercent: number | null;
  /** "Pay for 3 months · practise for 4 (1 free)" or null */
  freeMonthsLine: string | null;
  /** footnote below the plan cards */
  footnote: string;
}

export interface PricingPlanView extends Plan {
  display: PlanDisplay;
}

/** Live `ze(plan, offer, oneMonthPlan)`. */
export function planDisplay(
  plan: Pick<Plan, 'planId' | 'months' | 'amountPaise'>,
  offer: Pick<SiteContentOffers, 'plans' | 'active'> | null | undefined,
  oneMonth: Pick<Plan, 'amountPaise'> | null | undefined,
): PlanDisplay {
  const months = PLAN_MONTHS[plan.planId] ?? plan.months;
  if (!(offer && typeof offer === 'object' && offer.active !== false)) {
    const base = oneMonth?.amountPaise;
    const save = months > 1 && base ? Math.round((1 - plan.amountPaise / (base * months)) * 100) : null;
    return {
      months,
      extraMonths: 0,
      totalMonths: months,
      oldPricePaise: null,
      perMonthPaise: months > 1 ? Math.floor(plan.amountPaise / months) : null,
      perMonthLabel: 'per month',
      savePercent: save !== null && save > 0 ? save : null,
      freeMonthsLine: null,
      footnote: `Monthly equivalents are rounded down. Full plan total is paid upfront${
        base ? `; savings compare with ${formatINR(base)} paid monthly.` : '.'
      }`,
    };
  }
  const op = Array.isArray(offer.plans) ? offer.plans.find((p) => p?.planId === plan.planId) : undefined;
  const extraMonths = isExtraMonths(op?.extraMonths) ? op.extraMonths : 0;
  const oldPricePaise = isPrice(op?.oldPricePaise) ? op.oldPricePaise : null;
  const totalMonths = months + extraMonths;
  const save = months > 1 && oldPricePaise ? Math.round((1 - plan.amountPaise / oldPricePaise) * 100) : null;
  return {
    months,
    extraMonths,
    totalMonths,
    oldPricePaise,
    perMonthPaise: months > 1 ? Math.floor(plan.amountPaise / totalMonths) : null,
    perMonthLabel: 'per month of practice',
    savePercent: save !== null && save > 0 ? save : null,
    freeMonthsLine:
      extraMonths > 0 ? `Pay for ${monthsLabel(months)} · practise for ${totalMonths} (${extraMonths} free)` : null,
    footnote: 'Savings compare with the earlier price shown crossed out.',
  };
}

/** Attach `display` to every plan (live `u`). */
export function withDisplay(plans: Plan[], offer: SiteContentOffers | null | undefined): PricingPlanView[] {
  const oneMonth = plans.find((p) => p.months === 1) ?? null;
  return plans.map((p) => ({ ...p, display: planDisplay(p, offer, oneMonth) }));
}

export interface PricingBonusesView {
  items: string[];
  planIds: PlanId[];
  /** "Included in 3 and 6 month plans" (null when no plan gets bonuses) */
  heading: string | null;
  /** "Diet plan on 3 and 6 month plans" (null when none) */
  heroFact: string | null;
  /** "Diet plan + flexible slots" */
  cardLine: string;
  /** "3 and 6 Month Bonuses" (header mega menu) */
  headerHighlight: string | null;
}

/** Live `Ve` (+ light `De` normalisation). */
export function bonusesView(raw: Partial<PricingBonuses> | null | undefined): PricingBonusesView {
  const b = raw && typeof raw === 'object' ? raw : {};
  const items = Array.isArray(b.items) ? b.items.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim()) : [];
  const planIds = Array.isArray(b.planIds) ? PLAN_IDS.filter((id) => b.planIds!.includes(id)) : [...DEFAULT_BONUSES.planIds];
  const str = (v: unknown, d: string) => (typeof v === 'string' ? v.trim() : d);
  const cardLine = str(b.cardLine, DEFAULT_BONUSES.cardLine);
  const heroFact = str(b.heroFact, DEFAULT_BONUSES.heroFact);
  const months = planIds.map((id) => String(PLAN_MONTHS[id]));
  const joined = joinAnd(months);
  return {
    items: items.length ? items.slice(0, 6) : [...DEFAULT_BONUSES.items],
    planIds,
    heading: months.length ? (months.length === 1 ? `Included in the ${joined} month plan` : `Included in ${joined} month plans`) : null,
    heroFact: months.length && heroFact ? heroFact : null,
    cardLine,
    headerHighlight: months.length ? `${joined} Month Bonuses` : null,
  };
}

/* ------------------------------------------------------------------------ */
/* Hook                                                                       */
/* ------------------------------------------------------------------------ */

export interface UsePricingPlansResult {
  /** plans sorted as served (1, 3, 6) with display data; [] while loading / on error */
  plans: PricingPlanView[];
  loading: boolean;
  /** user-facing error (PRICING_UNAVAILABLE) or null */
  error: string | null;
  bonuses: PricingBonusesView;
  bestValueLabel: string;
  /** live offer or null */
  offer: SiteContentOffers | null;
}

export function usePricingPlans(): UsePricingPlansResult {
  const { content, loading } = useSiteContent();
  const pricing = content?.pricing ?? null;
  const offer = content?.offers?.active ? content.offers : null;

  return useMemo(() => {
    const bonuses = bonusesView(pricing?.bonuses ?? DEFAULT_BONUSES);
    const bestValueLabel = pricing?.bestValueLabel?.trim() || DEFAULT_BEST_VALUE_LABEL;
    if (!pricing && loading) return { plans: [], loading: true, error: null, bonuses, bestValueLabel, offer };
    if (!pricing || !Array.isArray(pricing.plans) || pricing.plans.length === 0) {
      return { plans: [], loading: false, error: PRICING_UNAVAILABLE, bonuses, bestValueLabel, offer };
    }
    return { plans: withDisplay(pricing.plans, offer), loading: false, error: null, bonuses, bestValueLabel, offer };
  }, [pricing, loading, offer]);
}

export default usePricingPlans;
