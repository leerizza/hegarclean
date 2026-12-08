import { describe, expect, it } from "vitest";
import { comboDiscountRule, liveTransportPolicy } from "@/config/rules";
import { services } from "@/data/catalog";
import { calculateQuote, type OrderLineInput, type QuoteContext } from "@/lib/pricing/quote";

const ctx: QuoteContext = { services, transportPolicy: liveTransportPolicy, surchargeRules: [], comboDiscount: comboDiscountRule };
const line = (serviceId: string, priceItemId: string, quantity: number): OrderLineInput => ({ serviceId, priceItemId, quantity });
const sofa = (n: number) => line("cuci-sofa", "sofa-standard", n);
const quote = (...lines: OrderLineInput[]) => calculateQuote({ lines }, ctx);

describe("combo discount (D4)", () => {
  it("is not applied to a single kind of item", () => {
    const q = quote(sofa(3));
    expect(q.combo).toMatchObject({ distinctServices: 1, required: 2, applied: null });
    expect(q.discount).toBe(0);
  });

  it("takes 10% off two kinds of items", () => {
    // 2 sofa seats (190.000) + 2 kursi makan (80.000) = 270.000 → −27.000
    const q = quote(sofa(2), line("cuci-kursi", "kursi-makan", 2));
    expect(q.combo?.applied).toMatchObject({ eligibleSubtotal: 270_000, fullAmount: 27_000, amount: 27_000 });
    expect(q.subtotalAfterDiscount).toBe(243_000);
    expect(q.estimatedTotal).toBe(243_000);
    expect(q.valid).toBe(true);
  });

  it("does not count bantal/guling as a kind, but discounts them with the combo", () => {
    expect(quote(sofa(2), line("cuci-kasur", "bantal", 2)).combo?.applied).toBeNull();
    const q = quote(sofa(2), line("cuci-kasur", "kasur-160", 1), line("cuci-kasur", "bantal", 2));
    // 190.000 + 295.000 + 38.000 = 523.000 → 52.300
    expect(q.combo?.applied?.amount).toBe(52_300);
  });

  it("ignores services outside the combo (jok mobil)", () => {
    const q = quote(sofa(3), line("cuci-jok-mobil", "jok-mobil", 2));
    expect(q.combo?.applied).toBeNull();
    const q2 = quote(sofa(2), line("cuci-kursi", "kursi-kantor", 1), line("cuci-jok-mobil", "jok-mobil", 1));
    // Discount base excludes jok mobil: 10% of 240.000. The order (320.000) has free transport,
    // so the discount stops at 300.000.
    expect(q2.combo?.applied).toMatchObject({ eligibleSubtotal: 240_000, fullAmount: 24_000, amount: 20_000 });
  });

  it("never pushes the order below the minimum order", () => {
    // 95.000 + 40.000 + 19.000 = 154.000; full 10% would be 15.400 → capped at 4.000
    const q = quote(sofa(1), line("cuci-kursi", "kursi-makan", 1), line("cuci-kasur", "bantal", 1));
    expect(q.combo?.applied).toMatchObject({ fullAmount: 15_400, amount: 4_000 });
    expect(q.minimumOrder.satisfied).toBe(true);
    expect(q.subtotalAfterDiscount).toBe(150_000);
  });

  it("is not applied while the minimum order is not met", () => {
    const q = quote(sofa(1), line("cuci-kursi", "kursi-makan", 1));
    expect(q.combo?.applied).toBeNull();
    expect(q.minimumOrder.shortfall).toBe(15_000);
  });

  it("keeps free transport the order already had", () => {
    // 3 sofa seats (285.000) + 1 kursi kantor (50.000) = 335.000 → 301.500, still free transport: not capped
    const q = quote(sofa(3), line("cuci-kursi", "kursi-kantor", 1));
    expect(q.combo?.applied).toMatchObject({ fullAmount: 33_500, amount: 33_500 });
    const q2 = quote(sofa(3), line("cuci-kursi", "kursi-makan", 1));
    // 325.000: full 32.500 would drop to 292.500 → capped at 25.000
    expect(q2.combo?.applied).toMatchObject({ fullAmount: 32_500, amount: 25_000 });
    expect(q2.transport.status).toBe("free");
  });

  it("is off when the rule is not approved", () => {
    const q = calculateQuote(
      { lines: [sofa(2), line("cuci-kursi", "kursi-makan", 2)] },
      { ...ctx, comboDiscount: { ...comboDiscountRule, approval: "proposed" } },
    );
    expect(q.combo).toBeNull();
    expect(q.discount).toBe(0);
  });
});
