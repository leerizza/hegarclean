import { describe, expect, it } from "vitest";
import { profitabilityPolicy } from "@/config/rules";
import {
  checkDiscount,
  compensationAmount,
  evaluateProfitability,
  maximumDiscount,
  minimumSellingPrice,
  netRevenue,
  splitTeamCommission,
  totalHpp,
  type DirectCostInput,
} from "@/lib/pricing/profitability";

const target = profitabilityPolicy.targetContributionMarginBps; // 40%

describe("financial formulas (master spec §9)", () => {
  it("computes net revenue excluding taxes", () => {
    expect(netRevenue({ service: 300_000, transportCharges: 20_000, surcharges: 30_000, discounts: 25_000, refunds: 5_000 })).toBe(320_000);
  });

  it("evaluates contribution margin", () => {
    const costs: DirectCostInput = { compensation: { type: "fixed_per_job", amount: 100_000 }, materials: 20_000, transport: 30_000 };
    const r = evaluateProfitability({ service: 300_000 }, costs, target);
    expect(r).toMatchObject({ netRevenue: 300_000, totalHpp: 150_000, contributionProfit: 150_000, contributionMarginBps: 5_000, meetsTarget: true });
  });

  it("handles zero and negative revenue safely", () => {
    const costs: DirectCostInput = { compensation: { type: "fixed_per_job", amount: 50_000 } };
    expect(evaluateProfitability({ service: 0 }, costs, target)).toMatchObject({ contributionMarginBps: null, meetsTarget: false });
    expect(evaluateProfitability({ service: 10_000, refunds: 20_000 }, costs, target)).toMatchObject({
      netRevenue: -10_000,
      contributionMarginBps: null,
      meetsTarget: false,
    });
  });
});

describe("minimum selling price", () => {
  it("is HPP / 0.60 for fixed costs, rounded up to Rp5.000", () => {
    const costs: DirectCostInput = { compensation: { type: "fixed_per_job", amount: 100_000 } };
    expect(minimumSellingPrice(costs, target)).toBe(170_000); // 166.667 → 170.000
  });

  it("solves for percentage-based compensation instead of treating it as fixed", () => {
    // 45% commission + Rp30.000 fixed costs at 40% target: P = 30.000 / (1 − 0.45 − 0.40) = 200.000
    const costs: DirectCostInput = { compensation: { type: "percentage", bps: 4_500 }, materials: 10_000, transport: 20_000 };
    const msp = minimumSellingPrice(costs, target)!;
    expect(msp).toBe(200_000);
    expect(evaluateProfitability({ service: msp }, costs, target).meetsTarget).toBe(true);
    expect(evaluateProfitability({ service: msp - 5_000 }, costs, target).meetsTarget).toBe(false);
  });

  it("includes payment-processing fees (percentage + fixed)", () => {
    const costs: DirectCostInput = { compensation: { type: "fixed_per_job", amount: 80_000 }, paymentFee: { bps: 70, fixed: 1_000 } };
    const msp = minimumSellingPrice(costs, target)!;
    expect(evaluateProfitability({ service: msp }, costs, target).meetsTarget).toBe(true);
  });

  it("returns null when no price can meet the target", () => {
    expect(minimumSellingPrice({ compensation: { type: "percentage", bps: 6_000 }, materials: 1 }, target)).toBeNull();
  });
});

describe("margin protection", () => {
  const costs: DirectCostInput = { compensation: { type: "fixed_per_job", amount: 100_000 } };

  it("computes the maximum discount", () => {
    expect(maximumDiscount(250_000, 170_000)).toBe(80_000);
    expect(maximumDiscount(150_000, 170_000)).toBe(0);
    expect(maximumDiscount(150_000, null)).toBe(0);
  });

  it("allows discounts that keep margin ≥ 40%", () => {
    expect(checkDiscount({ service: 250_000 }, 50_000, costs, target)).toEqual({ allowed: true });
  });

  it("blocks discounts below target and requires owner approval", () => {
    const d = checkDiscount({ service: 250_000 }, 100_000, costs, target);
    expect(d).toMatchObject({ allowed: false, requiresOwnerApproval: true });
    if (!d.allowed) expect(d.maxAutomaticDiscount).toBe(250_000 - 166_667);
  });
});

describe("employee compensation", () => {
  it("supports every compensation model", () => {
    expect(compensationAmount({ type: "percentage", bps: 4_500 }, 300_000)).toBe(135_000);
    expect(compensationAmount({ type: "fixed_per_job", amount: 60_000, workers: 2 }, 300_000)).toBe(120_000);
    expect(compensationAmount({ type: "hourly", ratePerHour: 25_000, hours: 3, workers: 2 }, 300_000)).toBe(150_000);
    expect(compensationAmount({ type: "daily", ratePerDay: 150_000, days: 1, workers: 2 }, 300_000)).toBe(300_000);
  });

  it("splits team commission so shares reconcile exactly", () => {
    const shares = splitTeamCommission(100_001, [5_000, 3_000, 2_000]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(100_001);
    expect(shares).toEqual([50_001, 30_000, 20_000]);
    expect(() => splitTeamCommission(1, [])).toThrow();
  });

  it("never lowers compensation to protect margin", () => {
    const comp = { type: "percentage", bps: 4_500 } as const;
    const costs: DirectCostInput = { compensation: comp, materials: 200_000 };
    const r = evaluateProfitability({ service: 300_000 }, costs, target);
    expect(r.meetsTarget).toBe(false);
    expect(totalHpp(costs, 300_000)).toBe(135_000 + 200_000);
    expect(compensationAmount(comp, 300_000)).toBe(135_000);
  });
});
