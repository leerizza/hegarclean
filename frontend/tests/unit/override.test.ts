import { describe, expect, it } from "vitest";
import { authorizeOverride, type OverrideRequest } from "@/lib/pricing/override";

const base: OverrideRequest = {
  actor: { id: "owner-1", role: "owner" },
  field: "minimum_order.furniture",
  originalValue: 150_000,
  modifiedValue: 125_000,
  reason: "Pelanggan korporat, kunjungan lanjutan",
  marginBeforeBps: 4_500,
  marginAfterBps: 3_800,
};

describe("owner override", () => {
  it("rejects non-owners", () => {
    for (const role of ["admin", "staff", "customer"] as const) {
      expect(authorizeOverride({ ...base, actor: { id: "x", role } }).ok).toBe(false);
    }
  });

  it("requires a reason", () => {
    expect(authorizeOverride({ ...base, reason: "   " })).toMatchObject({ ok: false });
  });

  it("rejects non-integer money", () => {
    expect(authorizeOverride({ ...base, modifiedValue: 1.5 }).ok).toBe(false);
  });

  it("produces an immutable audit record with margin impact", () => {
    const res = authorizeOverride(base, new Date("2026-12-08T03:00:00Z"));
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.audit).toEqual({
      approverId: "owner-1",
      field: "minimum_order.furniture",
      originalValue: 150_000,
      modifiedValue: 125_000,
      reason: "Pelanggan korporat, kunjungan lanjutan",
      estimatedMarginImpactBps: -700,
      timestamp: "2026-12-08T03:00:00.000Z",
    });
    expect(Object.isFrozen(res.audit)).toBe(true);
  });
});
