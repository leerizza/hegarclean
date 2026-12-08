import { describe, expect, it } from "vitest";
import { liveTransportPolicy, proposedTransportPolicy } from "@/config/rules";
import { resolveTransport } from "@/lib/pricing/transport";

describe("distance-zone transport (proposed policy)", () => {
  const fee = (km: number | null) => resolveTransport(proposedTransportPolicy, 100_000, km);

  // Price list 2026-12-08 §13, order below Rp300.000
  it.each([
    [0, "fee", 15_000],
    [5, "fee", 15_000],
    [5.01, "fee", 25_000],
    [10, "fee", 25_000],
    [10.1, "fee", 40_000],
    [20, "fee", 40_000],
  ] as const)("%s km → %s %s", (km, status, amount) => {
    expect(fee(km)).toMatchObject({ status, fee: amount });
  });

  it("uses the reduced column for orders from Rp300.000", () => {
    const big = (km: number) => resolveTransport(proposedTransportPolicy, 300_000, km);
    expect(big(5)).toMatchObject({ status: "free", fee: 0 });
    expect(big(10)).toMatchObject({ status: "free", fee: 0 });
    expect(big(15)).toMatchObject({ status: "fee", fee: 20_000 });
    expect(big(25)).toMatchObject({ status: "quote", fee: null });
    expect(resolveTransport(proposedTransportPolicy, 299_999, 5)).toMatchObject({ status: "fee", fee: 15_000 });
  });

  it("requires a custom quotation above 20 km", () => {
    expect(fee(20.01)).toMatchObject({ status: "quote", fee: null });
  });

  it("asks for manual confirmation when distance is unknown or invalid", () => {
    for (const km of [null, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(fee(km).status).toBe("unverified");
    }
  });
});

describe("live policy (free from Rp300.000)", () => {
  it("is free at and above the threshold", () => {
    expect(resolveTransport(liveTransportPolicy, 300_000, null).status).toBe("free");
    expect(resolveTransport(liveTransportPolicy, 450_000, 30).status).toBe("free");
  });

  it("is confirmed by admin below the threshold", () => {
    expect(resolveTransport(liveTransportPolicy, 299_999, 3)).toMatchObject({ status: "unverified", fee: null });
  });
});
