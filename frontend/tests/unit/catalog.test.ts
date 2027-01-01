import { describe, expect, it } from "vitest";
import { minimumOrderRules } from "@/config/rules";
import { services } from "@/data/catalog";
import { bundles, corporatePriceItems, subscriptionPlans } from "@/data/packages";
import {
  bundleUsesRejectedPrice,
  bundleValue,
  getServiceById,
  isServicePublic,
  publicServices,
  startingPrice,
  subscriptionValue,
  visibleBundles,
  visiblePrices,
  visibleServices,
  visibleSubscriptions,
} from "@/lib/catalog";

describe("catalog integrity", () => {
  it("has unique service ids, paths and price item ids", () => {
    const ids = services.map((s) => s.id);
    const paths = services.map((s) => s.path);
    const priceIds = [...services.flatMap((s) => s.prices.map((p) => p.id)), ...corporatePriceItems.map((p) => p.id)];
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(paths).size).toBe(paths.length);
    expect(new Set(priceIds).size).toBe(priceIds.length);
  });

  it("uses clean lowercase URL paths", () => {
    for (const s of services) expect(s.path).toMatch(/^\/[a-z0-9-]+(\/[a-z0-9-]+)?$/);
  });

  it("stores every amount as a positive integer Rupiah", () => {
    const all = [...services.flatMap((s) => s.prices), ...corporatePriceItems];
    for (const p of all) {
      expect(Number.isSafeInteger(p.amount) && p.amount > 0).toBe(true);
      for (const t of p.tiers ?? []) expect(Number.isSafeInteger(t.amount)).toBe(true);
    }
    for (const b of bundles) expect(Number.isSafeInteger(b.price)).toBe(true);
    for (const p of subscriptionPlans) expect(Number.isSafeInteger(p.price)).toBe(true);
  });

  it("references only existing services, price items and minimum-order categories", () => {
    for (const s of services) {
      expect(minimumOrderRules[s.minimumOrderCategory]).toBeDefined();
      for (const r of s.related) expect(getServiceById(r), `${s.id} → ${r}`).toBeDefined();
      for (const p of s.prices) {
        for (const base of p.addOnOf ?? []) {
          expect(services.some((x) => x.prices.some((y) => y.id === base)), `${p.id} add-on of ${base}`).toBe(true);
        }
      }
    }
    for (const b of bundles) {
      for (const c of b.components) expect(getServiceById(c.serviceId)?.prices.some((p) => p.id === c.priceItemId), `${b.id}/${c.priceItemId}`).toBe(true);
    }
    for (const p of subscriptionPlans) {
      expect(getServiceById(p.baseVisitPriceItem.serviceId)?.prices.some((x) => x.id === p.baseVisitPriceItem.priceItemId)).toBe(true);
    }
  });

  it("has SEO metadata within sensible lengths for every public service", () => {
    for (const s of publicServices()) {
      expect(s.seo.title.length, s.id).toBeLessThanOrEqual(65);
      expect(s.seo.description.length, s.id).toBeGreaterThan(70);
      expect(s.seo.description.length, s.id).toBeLessThanOrEqual(160);
    }
  });
});

describe("public visibility", () => {
  it("publishes only operational services with approved prices", () => {
    const pub = publicServices();
    // All services opened by the owner on 2026-12-08 (D3).
    expect(pub.map((s) => s.id)).toEqual(services.map((s) => s.id));
    for (const s of pub) expect(s.status === "published" && s.operational).toBe(true);
    expect(visibleServices({ preview: false })).toEqual(pub);
  });

  it("never exposes proposed prices publicly", () => {
    for (const s of visibleServices({ preview: false })) {
      for (const p of visiblePrices(s, { preview: false })) expect(p.approval).toBe("approved");
    }
  });

  it("keeps preserved legacy prices as the public starting prices", () => {
    const sp = (id: string) => startingPrice(getServiceById(id)!, { preview: false });
    expect(sp("cuci-sofa")).toBe(95_000);
    // Pillows (Rp19.000) and bolsters are accessories: the mattress price starts at the 100×200 size.
    expect(sp("cuci-kasur")).toBe(235_000);
    expect(sp("cuci-karpet")).toBe(32_000); // tariff 2027, one side
    expect(sp("cuci-jok-mobil")).toBe(80_000);
    // Fridge and kitchen set are extras: the kitchen price starts at the full deep clean.
    expect(sp("cleaning-dapur")).toBe(250_000);
  });

  it("hides draft and non-operational services", () => {
    const base = services[0]!;
    expect(isServicePublic(base)).toBe(true);
    expect(isServicePublic({ ...base, status: "draft" })).toBe(false);
    expect(isServicePublic({ ...base, operational: false })).toBe(false);
    expect(isServicePublic({ ...base, prices: base.prices.map((p) => ({ ...p, approval: "proposed" as const })) })).toBe(false);
    expect(visibleServices({ preview: true }).length).toBe(services.length);
  });

  it("hides unapproved bundles and subscriptions", () => {
    expect(visibleBundles({ preview: false })).toEqual([]);
    // Subscriptions approved by the owner on 2026-12-08.
    expect(visibleSubscriptions({ preview: false })).toEqual(subscriptionPlans);
    // Bundles are drafts (price list 2026-12-08): visible in preview only.
    expect(visibleBundles({ preview: true }).map((b) => b.id)).toEqual(bundles.map((b) => b.id));
  });

  it("flags bundles that use rejected prices", () => {
    expect(bundles.filter(bundleUsesRejectedPrice)).toEqual([]);
    const legacy = { ...bundles[0]!, components: [{ serviceId: "cuci-sofa", priceItemId: "sofa-kain", quantity: 3 }] };
    expect(bundleUsesRejectedPrice(legacy)).toBe(true);
  });

  it("never shows rejected prices, even in preview", () => {
    for (const s of services) for (const p of visiblePrices(s, { preview: true })) expect(p.approval, p.id).not.toBe("rejected");
  });
});

describe("package & subscription value", () => {
  it("never claims savings computed from unapproved component prices", () => {
    // Furniture Lengkap includes the draft karpet rate per m².
    expect(bundleValue(bundles.find((b) => b.id === "paket-furniture-lengkap")!)).toEqual({ individualTotal: null, savings: null });
    const kosBasic = subscriptionPlans.find((p) => p.id === "kos-basic")!;
    expect(subscriptionValue({ ...kosBasic, baseVisitPriceItem: { serviceId: "cuci-karpet", priceItemId: "karpet-standar-m2" } })).toEqual({
      individualTotal: null,
      savings: null,
    });
  });

  it("computes bundle normal prices and savings from active prices (price list 2026-12-08)", () => {
    const v = (id: string) => bundleValue(bundles.find((b) => b.id === id)!);
    expect(v("paket-anak-kos")).toEqual({ individualTotal: 370_000, savings: 31_000 });
    expect(v("paket-rumah-nyaman")).toEqual({ individualTotal: 335_000, savings: 16_000 });
    expect(v("paket-keluarga-sehat")).toEqual({ individualTotal: 580_000, savings: 41_000 });
    expect(v("paket-pindahan-studio")).toEqual({ individualTotal: 620_000, savings: 51_000 });
  });

  it("shows honest subscription savings against single visits", () => {
    // Kos Basic: 2 × Rp135.000 = Rp270.000 vs Rp249.000
    expect(subscriptionValue(subscriptionPlans.find((p) => p.id === "kos-basic")!)).toEqual({ individualTotal: 270_000, savings: 21_000 });
    for (const p of subscriptionPlans) expect(subscriptionValue(p).savings, p.id).toBeGreaterThan(0);
  });

  it("computes savings from approved prices and suppresses non-positive savings", () => {
    const approvedBundle = { ...bundles[0]!, components: [{ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 3 }] };
    expect(bundleValue({ ...approvedBundle, price: 250_000 })).toEqual({ individualTotal: 285_000, savings: 35_000 });
    expect(bundleValue({ ...approvedBundle, price: 300_000 })).toEqual({ individualTotal: 285_000, savings: null });
  });
});
