import { describe, expect, it } from "vitest";
import { liveTransportPolicy, proposedTransportPolicy, surchargeRules, type SurchargeRule } from "@/config/rules";
import { services } from "@/data/catalog";
import { corporatePriceItems } from "@/data/packages";
import { calculateQuote, resolveUnitPrice, type QuoteContext } from "@/lib/pricing/quote";
import type { Service } from "@/lib/types";

const publicCtx: QuoteContext = { services, transportPolicy: liveTransportPolicy, surchargeRules, minimumGeneralCleaningHours: 2 };
const draftCtx: QuoteContext = { ...publicCtx, allowProposedPrices: true };

describe("minimum order", () => {
  it("reports the shortfall below the furniture minimum (spec §6 example, approved prices)", () => {
    const q = calculateQuote({ lines: [{ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 1 }] }, publicCtx);
    expect(q.minimumOrder).toMatchObject({ required: 150_000, subtotal: 95_000, shortfall: 55_000, satisfied: false });
    expect(q.valid).toBe(false);
    expect(q.errors).toContain("Minimal pemesanan belum terpenuhi");
  });

  it("applies the minimum per visit, not per item", () => {
    const q = calculateQuote(
      {
        lines: [
          { serviceId: "cuci-kasur", priceItemId: "bantal", quantity: 4 },
          { serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 1 },
        ],
      },
      publicCtx,
    );
    expect(q.serviceSubtotal).toBe(4 * 19_000 + 95_000);
    expect(q.minimumOrder.satisfied).toBe(true);
    expect(q.valid).toBe(true);
  });

  it("uses the highest applicable minimum for mixed categories", () => {
    const q = calculateQuote(
      {
        lines: [
          { serviceId: "cleaning-rumah", priceItemId: "rumah-2j", quantity: 1 },
          { serviceId: "cleaning-kos", priceItemId: "deep-kos", quantity: 1 },
        ],
      },
      draftCtx,
    );
    // general rumah Rp135.000 = general kos Rp135.000; the first category reaching the maximum wins.
    expect(q.minimumOrder.category).toBe("general_rumah");
    expect(q.minimumOrder.required).toBe(135_000);

    const deep = calculateQuote(
      {
        lines: [
          { serviceId: "cleaning-kos", priceItemId: "kos-2j", quantity: 1 },
          { serviceId: "cleaning-pasca-renovasi", priceItemId: "rumah-kosong-m2", quantity: 10 },
        ],
      },
      draftCtx,
    );
    expect(deep.minimumOrder.category).toBe("deep_cleaning");
    expect(deep.minimumOrder.required).toBe(225_000);
    expect(deep.minimumOrder.shortfall).toBe(0); // 135.000 + 150.000 ≥ 225.000
  });

  it("is computed after discounts and excludes transport and surcharges", () => {
    const q = calculateQuote(
      { lines: [{ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 2 }], discount: 50_000, distanceKm: 8 },
      { ...draftCtx, transportPolicy: proposedTransportPolicy },
    );
    expect(q.subtotalAfterDiscount).toBe(140_000);
    expect(q.transport.fee).toBe(25_000);
    expect(q.minimumOrder.shortfall).toBe(10_000);
    expect(q.valid).toBe(false);
  });

  it("rejects a discount larger than the subtotal", () => {
    const q = calculateQuote({ lines: [{ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 2 }], discount: 500_000 }, publicCtx);
    expect(q.errors).toContain("Diskon melebihi subtotal layanan");
    expect(q.subtotalAfterDiscount).toBe(0);
  });

  it("requires at least one line", () => {
    expect(calculateQuote({ lines: [] }, publicCtx).errors).toContain("Pilih minimal satu layanan");
  });
});

describe("price integrity", () => {
  it("never activates proposed prices on the public site", () => {
    const q = calculateQuote({ lines: [{ serviceId: "cuci-karpet", priceItemId: "karpet-standar-m2", quantity: 4 }] }, publicCtx);
    expect(q.valid).toBe(false);
    expect(q.errors[0]).toMatch(/belum disetujui/);
    expect(q.lines).toHaveLength(0);
  });

  it("rejects owner-rejected prices even in preview", () => {
    for (const id of ["sofa-kain", "kasur-queen", "kasur-single"]) {
      const serviceId = id.startsWith("sofa") ? "cuci-sofa" : "cuci-kasur";
      const q = calculateQuote({ lines: [{ serviceId, priceItemId: id, quantity: 1 }] }, draftCtx);
      expect(q.errors[0], id).toMatch(/tidak berlaku/);
    }
  });

  it("ignores any client-supplied price and uses the catalog", () => {
    const tampered = { serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 2, unitPrice: 1, lineTotal: 1 };
    const q = calculateQuote({ lines: [tampered] }, publicCtx);
    expect(q.lines[0]!.unitPrice).toBe(95_000);
    expect(q.serviceSubtotal).toBe(190_000);
  });

  it("rejects unknown services and items", () => {
    const q = calculateQuote(
      {
        lines: [
          { serviceId: "nope", priceItemId: "x", quantity: 1 },
          { serviceId: "cuci-sofa", priceItemId: "nope", quantity: 1 },
        ],
      },
      publicCtx,
    );
    expect(q.errors).toEqual(expect.arrayContaining(["Layanan tidak dikenal: nope", "Item harga tidak dikenal: nope"]));
  });
});

describe("quantity validation", () => {
  const line = (priceItemId: string, quantity: number, serviceId = "cuci-sofa") => ({ lines: [{ serviceId, priceItemId, quantity }] });

  it("rejects zero, negative, NaN and fractional unit counts", () => {
    for (const qty of [0, -1, Number.NaN, 1.5]) {
      expect(calculateQuote(line("sofa-standard", qty), publicCtx).lines).toHaveLength(0);
    }
  });

  it("accepts one decimal for meter/m² items and rejects more", () => {
    const ok = calculateQuote(line("karpet-meter", 5.5, "cuci-karpet"), publicCtx);
    expect(ok.lines[0]!.lineTotal).toBe(165_000);
    const bad = calculateQuote(line("karpet-meter", 5.55, "cuci-karpet"), publicCtx);
    expect(bad.errors[0]).toMatch(/desimal/);
  });

  it("calculates square meters", () => {
    const q = calculateQuote(line("kaca-m2", 4.5, "cleaning-khusus-lain"), draftCtx);
    expect(q.serviceSubtotal).toBe(90_000);
  });

  it("caps absurd quantities", () => {
    expect(calculateQuote(line("sofa-standard", 20_000), publicCtx).errors[0]).toMatch(/terlalu besar/);
  });
});

describe("general cleaning duration & add-ons", () => {
  it("does not allow a standalone extra hour", () => {
    const q = calculateQuote({ lines: [{ serviceId: "cleaning-rumah", priceItemId: "tambah-1j", quantity: 1 }] }, draftCtx);
    expect(q.errors).toEqual(expect.arrayContaining([expect.stringMatching(/hanya bisa dipesan bersama/), "Durasi general cleaning minimal 2 jam"]));
  });

  it("allows extra hours on top of a base package", () => {
    const q = calculateQuote(
      {
        lines: [
          { serviceId: "cleaning-rumah", priceItemId: "rumah-2j", quantity: 1 },
          { serviceId: "cleaning-rumah", priceItemId: "tambah-1j", quantity: 1 },
        ],
      },
      draftCtx,
    );
    expect(q.valid).toBe(true);
    expect(q.serviceSubtotal).toBe(135_000 + 60_000);
  });
});

describe("surcharges", () => {
  const approved: SurchargeRule[] = surchargeRules.map((r) => ({ ...r, approval: "approved" }));
  const base = { lines: [{ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 4 }] };

  it("are blocked while proposed", () => {
    const q = calculateQuote({ ...base, surcharges: [{ ruleId: "night" }] }, publicCtx);
    expect(q.errors[0]).toMatch(/belum disetujui/);
    expect(q.surchargeTotal).toBe(0);
  });

  it("apply on the discounted subtotal, within range, once per condition", () => {
    const ctx = { ...publicCtx, surchargeRules: approved };
    const q = calculateQuote(
      { ...base, discount: 80_000, surcharges: [{ ruleId: "heavy", bps: 3_000 }, { ruleId: "heavy", bps: 5_000 }, { ruleId: "holiday" }] },
      ctx,
    );
    expect(q.surcharges.map((s) => s.ruleId)).toEqual(["heavy", "holiday"]);
    expect(q.surcharges[0]!.amount).toBe(90_000); // 30% of 300.000
    expect(q.surcharges[1]!.amount).toBe(45_000); // 15% of 300.000
    expect(q.estimatedTotal).toBe(300_000 + 135_000);
  });

  it("reject out-of-range percentages and unknown rules", () => {
    const ctx = { ...publicCtx, surchargeRules: approved };
    const q = calculateQuote({ ...base, surcharges: [{ ruleId: "heavy", bps: 6_000 }, { ruleId: "foo" }] }, ctx);
    expect(q.errors).toEqual(expect.arrayContaining([expect.stringMatching(/harus antara 20% dan 50%/), "Biaya tambahan tidak dikenal: foo"]));
  });
});

describe("corporate volume pricing", () => {
  const corporate: Service = {
    ...services[0]!,
    id: "b2b",
    path: "/b2b",
    minimumOrderCategory: "corporate",
    prices: corporatePriceItems.map((p) => ({ ...p, approval: "approved" })),
  };
  const ctx: QuoteContext = { ...publicCtx, services: [corporate] };
  const kasurHotel = corporatePriceItems.find((p) => p.id === "b2b-kasur-hotel")!;

  it("enforces the corporate minimum quantity separately", () => {
    expect(resolveUnitPrice(kasurHotel, 9)).toMatch(/Minimal 10/);
    const q = calculateQuote({ lines: [{ serviceId: "b2b", priceItemId: "b2b-kasur-hotel", quantity: 9 }] }, ctx);
    expect(q.lines).toHaveLength(0);
  });

  it("selects the correct tier", () => {
    expect(resolveUnitPrice(kasurHotel, 10)).toBe(195_000);
    expect(resolveUnitPrice(kasurHotel, 29)).toBe(195_000);
    expect(resolveUnitPrice(kasurHotel, 30)).toBe(175_000);
    const q = calculateQuote({ lines: [{ serviceId: "b2b", priceItemId: "b2b-karpet", quantity: 100 }] }, ctx);
    expect(q.serviceSubtotal).toBe(2_750_000);
    expect(q.minimumOrder.required).toBe(500_000);
    expect(q.valid).toBe(true);
  });
});
