import { describe, expect, it } from "vitest";
import { approvalCovers, evaluateConfirmation, requiredDownPayment, type ConfirmationState } from "@/server/admin/confirmation";

const costs = {
  compensation: { type: "fixed_per_job" as const, amount: 40_000, workers: 2 },
  transport: 20_000,
  fuel: 0,
  parking: 0,
  toll: 0,
  materials: 0,
  equipmentDepreciation: 0,
  paymentFeeBps: 0,
  paymentFeeFixed: 0,
  other: 0,
};

const ready: ConfirmationState = {
  scheduledDate: "2026-12-12",
  agreedTotal: 200_000,
  downPaymentAmount: 100_000,
  downPaymentVerifiedAt: "2026-12-09T03:00:00.000Z",
  costs,
  approval: null,
};

const codes = (s: Partial<ConfirmationState>) => evaluateConfirmation({ ...ready, ...s }).issues.map((i) => i.code);

describe("requiredDownPayment", () => {
  it("is 50% of the agreed total, rounded up to whole Rupiah", () => {
    expect(requiredDownPayment(200_000)).toBe(100_000);
    expect(requiredDownPayment(200_001)).toBe(100_001);
    expect(requiredDownPayment(135_000)).toBe(67_500);
  });
});

describe("evaluateConfirmation", () => {
  it("passes when every condition is met", () => {
    const ev = evaluateConfirmation(ready);
    expect(ev.ok).toBe(true);
    expect(ev.profitability).toMatchObject({ totalHpp: 100_000, contributionMarginBps: 5_000, meetsTarget: true });
  });

  it("names each missing condition", () => {
    expect(codes({ scheduledDate: null })).toEqual(["schedule_missing"]);
    expect(codes({ agreedTotal: null })).toEqual(["agreed_total_missing"]);
    expect(codes({ downPaymentAmount: null, downPaymentVerifiedAt: null })).toEqual(["down_payment_missing"]);
    expect(codes({ downPaymentVerifiedAt: null })).toEqual(["down_payment_missing"]);
    expect(codes({ downPaymentAmount: 99_999 })).toEqual(["down_payment_insufficient"]);
    expect(codes({ costs: null })).toEqual(["hpp_missing"]);
  });

  it("treats exactly 40% as meeting the target and 39.99% as below", () => {
    // HPP 120.000 on 200.000 = 40%.
    expect(codes({ costs: { ...costs, transport: 40_000 } })).toEqual([]);
    expect(codes({ costs: { ...costs, transport: 40_001 } })).toEqual(["margin_below_target"]);
  });

  it("counts percentage compensation and payment fees against the agreed total", () => {
    // 45% commission + 2% fee → HPP 94.000 on 200.000 = 53%.
    const ev = evaluateConfirmation({ ...ready, costs: { ...costs, transport: 0, compensation: { type: "percentage", bps: 4_500 }, paymentFeeBps: 200 } });
    expect(ev.profitability?.totalHpp).toBe(94_000);
    expect(ev.ok).toBe(true);
  });

  it("accepts an owner approval only for the same total and HPP", () => {
    const low = { ...costs, transport: 60_000 }; // HPP 140.000 → 30%
    const approval = { approvedBy: "o", approvedByName: "Owner", reason: "Order rutin", agreedTotal: 200_000, totalHpp: 140_000, marginBps: 3_000, approvedAt: "" };
    expect(evaluateConfirmation({ ...ready, costs: low, approval })).toMatchObject({ ok: true, marginApproved: true });
    expect(evaluateConfirmation({ ...ready, costs: low, agreedTotal: 190_000, downPaymentAmount: 95_000, approval }).ok).toBe(false);
    expect(approvalCovers(approval, 200_000, 140_001)).toBe(false);
    expect(approvalCovers(null, 200_000, 140_000)).toBe(false);
  });
});
