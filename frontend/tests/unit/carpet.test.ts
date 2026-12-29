import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { metadata as hargaMetadata } from "@/app/(site)/harga/page";
import { GET as llmsTxt } from "@/app/llms.txt/route";
import { servicePriceLabel } from "@/components/sections/ServiceCard";
import { parseDecimal } from "@/components/sections/EstimateCalculator";
import { CARPET_RATE_PER_SIDE, carpetRate } from "@/config/carpet-pricing";
import { comboDiscountRule, liveTransportPolicy } from "@/config/rules";
import { services } from "@/data/catalog";
import { getServiceById, visiblePrices } from "@/lib/catalog";
import { calculateQuote, type OrderLineInput, type QuoteContext } from "@/lib/pricing/quote";
import { offerCatalogSchema, serviceSchema } from "@/lib/seo";

const ctx: QuoteContext = { services, transportPolicy: liveTransportPolicy, surchargeRules: [], comboDiscount: comboDiscountRule };
const quote = (...lines: OrderLineInput[]) => calculateQuote({ lines }, ctx);
const carpet = (length: number, width: number, sides: 1 | 2 = 2, quantity = 1): OrderLineInput => ({
  serviceId: "cuci-karpet",
  priceItemId: sides === 2 ? "karpet-dua-sisi" : "karpet-satu-sisi",
  quantity,
  dimensions: { length, width },
});
const sofa = (quantity: number): OrderLineInput => ({ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity });
const service = getServiceById("cuci-karpet")!;

describe("carpet tariff 2027", () => {
  it("is Rp32.000/m² per side, Rp64.000/m² for two", () => {
    expect(CARPET_RATE_PER_SIDE).toBe(32_000);
    expect(carpetRate(2)).toBe(64_000);
  });

  it.each([
    [2, 2, 256_000],
    [1.5, 2.5, 240_000],
    [3, 4, 768_000],
  ])("two sides: %s × %s m = Rp%s (owner's examples)", (l, w, total) => {
    const q = quote(carpet(l, w));
    expect(q.serviceSubtotal).toBe(total);
    // length × width × sides × rate, sides counted exactly once.
    expect(total).toBe(l * w * 2 * 32_000);
    expect(q.valid).toBe(true);
  });

  it("one side costs exactly half", () => {
    expect(quote(carpet(2, 2, 1)).serviceSubtotal).toBe(128_000);
    expect(quote(carpet(3, 4, 1)).serviceSubtotal).toBe(384_000);
  });

  it("reports the physical area, not the washed area", () => {
    const [line] = quote(carpet(1.5, 2.5)).lines;
    expect(line!.measured).toEqual({ length: 1.5, width: 2.5, areaM2: 3.75, sides: 2, ratePerM2: 64_000 });
    expect(line).toMatchObject({ label: "Karpet dua sisi, 1,5 × 2,5 m (3,75 m²)", unit: "lembar", quantity: 1, unitPrice: 240_000 });
  });

  it("keeps centimeter sizes exact and rounds only once, to whole Rupiah", () => {
    expect(quote(carpet(1.1, 1.1)).serviceSubtotal).toBe(77_440);
    expect(quote(carpet(1.33, 1.77)).serviceSubtotal).toBe(150_662); // 2,3541 m² × 64.000 = 150.662,4
  });

  it("multiplies by the number of carpets and keeps different sizes apart", () => {
    const q = quote(carpet(2, 2, 2, 3), carpet(1.5, 2.5));
    expect(q.lines.map((l) => l.lineTotal)).toEqual([768_000, 240_000]);
    expect(q.lines.map((l) => l.inputIndex)).toEqual([0, 1]);
  });

  it("rejects missing, zero, negative, oversized and over-precise sizes", () => {
    expect(quote({ ...carpet(2, 2), dimensions: undefined }).errors[0]).toMatch(/Isi panjang dan lebar/);
    for (const bad of [0, -1, Number.NaN, Infinity, 0.05, 51, 1.234]) {
      for (const line of [carpet(bad, 2), carpet(2, bad)]) {
        expect(quote(line).lines, String(bad)).toHaveLength(0);
        expect(quote(line).valid).toBe(false);
      }
    }
    expect(quote(carpet(2, 2, 2, 1.5)).errors[0]).toMatch(/bilangan bulat/);
  });

  it("no longer sells the old per-meter tariff, even in preview", () => {
    const old = { serviceId: "cuci-karpet", priceItemId: "karpet-meter", quantity: 5 };
    expect(calculateQuote({ lines: [old] }, { ...ctx, allowProposedPrices: true }).errors[0]).toMatch(/tidak berlaku/);
  });
});

describe("carpet and the existing business rules", () => {
  it("minimum order Rp150.000", () => {
    const small = quote(carpet(1, 2));
    expect(small.minimumOrder).toMatchObject({ required: 150_000, subtotal: 128_000, shortfall: 22_000, satisfied: false });
    expect(small.valid).toBe(false);
  });

  it("combo 10% with another kind, none for two carpets", () => {
    expect(quote(carpet(2, 2), carpet(3, 4)).combo?.applied).toBeNull();
    const q = quote(carpet(2, 2), sofa(2)); // 256.000 + 190.000
    expect(q.combo?.applied).toMatchObject({ eligibleSubtotal: 446_000, amount: 44_600 });
    expect(q.estimatedTotal).toBe(401_400);
  });

  it("free transport from Rp300.000, and the combo never removes it", () => {
    expect(quote(carpet(2, 2)).transport.status).toBe("unverified");
    expect(quote(carpet(3, 4)).transport.status).toBe("free");
    const q = quote(carpet(1.5, 2.5), sofa(1)); // 335.000 → 301.500
    expect(q.subtotalAfterDiscount).toBe(301_500);
    const capped = quote(carpet(1.6, 2), sofa(1)); // 204.800 + 95.000 = 299.800: below the threshold, full discount
    expect(capped.discount).toBe(29_980);
    const edge = quote(carpet(1.7, 2), sofa(1)); // 217.600 + 95.000 = 312.600 → capped at 300.000
    expect(edge.subtotalAfterDiscount).toBe(300_000);
    expect(edge.transport.status).toBe("free");
  });
});

describe("carpet price on public surfaces", () => {
  it("lists two sides first (default), then one side", () => {
    expect(visiblePrices(service, { preview: false }).map((p) => [p.id, p.amount, p.unit])).toEqual([
      ["karpet-dua-sisi", 64_000, "m²"],
      ["karpet-satu-sisi", 32_000, "m²"],
    ]);
    expect(servicePriceLabel(service)).toBe("mulai Rp32.000/m² per sisi");
  });

  it("uses the new tariff in metadata, FAQ, JSON-LD and llms.txt", async () => {
    expect(service.seo.title).toContain("Rp32.000/m² per Sisi");
    expect(service.seo.description).toContain("Rp64.000/m² dua sisi");
    expect(hargaMetadata.description).toContain("karpet Rp32.000/m² per sisi");
    expect(hargaMetadata.description!.length).toBeLessThanOrEqual(160);
    expect(service.faqs[0]!.a).toContain("Rp256.000");
    expect(serviceSchema(service).offers).toMatchObject({
      lowPrice: 32_000,
      highPrice: 64_000,
      offerCount: 2,
      offers: [{ priceSpecification: { price: 64_000, unitCode: "MTK" } }, { priceSpecification: { price: 32_000, unitCode: "MTK" } }],
    });
    expect(JSON.stringify(offerCatalogSchema([service]))).toContain('"minPrice":32000');
    expect(await llmsTxt().text()).toContain("Mulai Rp32.000/m² per sisi.");
  });

  it("leaves no hardcoded carpet price in the source", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.(ts|tsx)$/.test(f));
    for (const f of files) {
      const text = readFileSync(join("src", f), "utf8");
      expect(text, f).not.toMatch(/Rp30\.000(\/| per )meter/);
      if (!f.endsWith("carpet-pricing.ts")) {
        const code = text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
        expect(code, f).not.toMatch(/32[._]000|64[._]000/);
      }
    }
  });
});

describe("parseDecimal", () => {
  it("reads comma and dot decimals, and refuses anything else", () => {
    expect(parseDecimal("1,5")).toBe(1.5);
    expect(parseDecimal(" 2.25 ")).toBe(2.25);
    expect(parseDecimal("3")).toBe(3);
    for (const bad of ["", "abc", "1,2,3", "-2", "2 m", "1e3"]) expect(parseDecimal(bad), bad).toBeNaN();
  });
});
