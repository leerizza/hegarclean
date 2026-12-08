import { describe, expect, it } from "vitest";
import { liveTransportPolicy, proposedTransportPolicy } from "@/config/rules";
import { resolveTransport } from "@/lib/pricing/transport";

describe("distance-zone transport (proposed policy)", () => {
  const fee = (km: number | null) => resolveTransport(proposedTransportPolicy, 100_000, km);

  it.each([
    [0, "free", 0],
    [5, "free", 0],
    [5.01, "fee", 20_000],
    [10, "fee", 20_000],
    [10.1, "fee", 35_000],
    [20, "fee", 35_000],
  ] as const)("%s km → %s %s", (km, status, amount) => {
    expect(fee(km)).toMatchObject({ status, fee: amount });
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
