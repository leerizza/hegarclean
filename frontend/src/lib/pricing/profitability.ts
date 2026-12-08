/**
 * Contribution-margin engine (master spec §9).
 *
 * Net Revenue        = service + transport charges + surcharges − discounts − refunds (taxes excluded)
 * Total HPP          = Σ direct costs
 * Contribution Profit= Net Revenue − Total HPP
 * Contribution Margin= Contribution Profit / Net Revenue
 *
 * Costs can be fixed (Rupiah) or proportional to revenue (basis points, e.g. a
 * percentage commission or payment-processing fee). The minimum selling price
 * is solved algebraically so proportional costs grow with the price instead of
 * being treated as fixed:
 *
 *   P − (F + v·P) ≥ m·P   ⇒   P ≥ F / (1 − v − m)
 *
 * Employee compensation is an input, never an output: this module never
 * reduces compensation to protect company margin.
 */
import { BPS_DENOMINATOR, applyBps, roundUpTo } from "@/lib/money";
import type { BasisPoints, Rupiah } from "@/lib/types";

export type CompensationModel =
  | { type: "percentage"; bps: BasisPoints }
  | { type: "fixed_per_job"; amount: Rupiah; workers?: number }
  | { type: "hourly"; ratePerHour: Rupiah; hours: number; workers: number }
  | { type: "daily"; ratePerDay: Rupiah; days: number; workers: number }
  | { type: "team_percentage"; bps: BasisPoints; split: BasisPoints[] };

export interface DirectCostInput {
  compensation: CompensationModel;
  transport?: Rupiah;
  fuel?: Rupiah;
  parking?: Rupiah;
  toll?: Rupiah;
  materials?: Rupiah;
  equipmentDepreciation?: Rupiah;
  /** Payment processing: percentage of revenue + fixed fee per transaction. */
  paymentFee?: { bps: BasisPoints; fixed: Rupiah };
  other?: Rupiah;
}

export interface RevenueInput {
  service: Rupiah;
  transportCharges?: Rupiah;
  surcharges?: Rupiah;
  discounts?: Rupiah;
  refunds?: Rupiah;
}

export function netRevenue(r: RevenueInput): Rupiah {
  return r.service + (r.transportCharges ?? 0) + (r.surcharges ?? 0) - (r.discounts ?? 0) - (r.refunds ?? 0);
}

/** Split costs into a fixed Rupiah part and a proportional basis-point part. */
export function decomposeCosts(c: DirectCostInput): { fixed: Rupiah; variableBps: BasisPoints } {
  let fixed =
    (c.transport ?? 0) +
    (c.fuel ?? 0) +
    (c.parking ?? 0) +
    (c.toll ?? 0) +
    (c.materials ?? 0) +
    (c.equipmentDepreciation ?? 0) +
    (c.other ?? 0) +
    (c.paymentFee?.fixed ?? 0);
  let variableBps = c.paymentFee?.bps ?? 0;

  const comp = c.compensation;
  switch (comp.type) {
    case "percentage":
    case "team_percentage":
      variableBps += comp.bps;
      break;
    case "fixed_per_job":
      fixed += comp.amount * (comp.workers ?? 1);
      break;
    case "hourly":
      fixed += Math.round(comp.ratePerHour * comp.hours) * comp.workers;
      break;
    case "daily":
      fixed += comp.ratePerDay * comp.days * comp.workers;
      break;
  }
  return { fixed, variableBps };
}

export function compensationAmount(comp: CompensationModel, revenue: Rupiah): Rupiah {
  return decomposeCosts({ compensation: comp }).fixed + applyBps(Math.max(0, revenue), variableBpsOf(comp));
}

function variableBpsOf(comp: CompensationModel): BasisPoints {
  return comp.type === "percentage" || comp.type === "team_percentage" ? comp.bps : 0;
}

/** Distribute a team commission by split weights; remainder goes to the first member so totals reconcile exactly. */
export function splitTeamCommission(total: Rupiah, split: BasisPoints[]): Rupiah[] {
  const weight = split.reduce((a, b) => a + b, 0);
  if (weight <= 0 || split.length === 0) throw new Error("Team split must have positive weights");
  const shares = split.map((w) => Math.floor((total * w) / weight));
  const remainder = total - shares.reduce((a, b) => a + b, 0);
  shares[0] = shares[0]! + remainder;
  return shares;
}

export function totalHpp(costs: DirectCostInput, revenue: Rupiah): Rupiah {
  const { fixed, variableBps } = decomposeCosts(costs);
  return fixed + applyBps(Math.max(0, revenue), variableBps);
}

export interface ProfitabilityResult {
  netRevenue: Rupiah;
  totalHpp: Rupiah;
  contributionProfit: Rupiah;
  /** Null when net revenue ≤ 0 (margin undefined). */
  contributionMarginBps: BasisPoints | null;
  meetsTarget: boolean;
}

export function evaluateProfitability(
  revenue: RevenueInput,
  costs: DirectCostInput,
  targetMarginBps: BasisPoints,
): ProfitabilityResult {
  const rev = netRevenue(revenue);
  const hpp = totalHpp(costs, rev);
  const profit = rev - hpp;
  const marginBps = rev > 0 ? Math.floor((profit * BPS_DENOMINATOR) / rev) : null;
  return {
    netRevenue: rev,
    totalHpp: hpp,
    contributionProfit: profit,
    contributionMarginBps: marginBps,
    meetsTarget: marginBps !== null && marginBps >= targetMarginBps,
  };
}

/**
 * Lowest net revenue that still meets the target margin, rounded up to `step`.
 * Returns null when no price can meet the target (proportional costs + target ≥ 100%).
 */
export function minimumSellingPrice(
  costs: DirectCostInput,
  targetMarginBps: BasisPoints,
  step: Rupiah = 5_000,
): Rupiah | null {
  const { fixed, variableBps } = decomposeCosts(costs);
  const headroom = BPS_DENOMINATOR - variableBps - targetMarginBps;
  if (headroom <= 0) return fixed === 0 && headroom === 0 ? 0 : null;
  const raw = Math.ceil((fixed * BPS_DENOMINATOR) / headroom);
  return roundUpTo(raw, step);
}

/** Largest discount that keeps the order at or above the minimum selling price. */
export function maximumDiscount(revenueBeforeDiscount: Rupiah, minSellingPrice: Rupiah | null): Rupiah {
  if (minSellingPrice === null) return 0;
  return Math.max(0, revenueBeforeDiscount - minSellingPrice);
}

export type DiscountDecision =
  | { allowed: true }
  | { allowed: false; requiresOwnerApproval: true; maxAutomaticDiscount: Rupiah; reason: string };

/** Automatic discounts may not push the margin below target; exceptions need owner approval. */
export function checkDiscount(
  revenueBeforeDiscount: RevenueInput,
  requestedDiscount: Rupiah,
  costs: DirectCostInput,
  targetMarginBps: BasisPoints,
): DiscountDecision {
  const result = evaluateProfitability(
    { ...revenueBeforeDiscount, discounts: (revenueBeforeDiscount.discounts ?? 0) + requestedDiscount },
    costs,
    targetMarginBps,
  );
  if (result.meetsTarget) return { allowed: true };
  const msp = minimumSellingPrice(costs, targetMarginBps, 1);
  return {
    allowed: false,
    requiresOwnerApproval: true,
    maxAutomaticDiscount: maximumDiscount(netRevenue(revenueBeforeDiscount), msp),
    reason: "Diskon menurunkan margin kontribusi di bawah target",
  };
}
