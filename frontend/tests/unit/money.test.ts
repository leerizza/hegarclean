import { describe, expect, it } from "vitest";
import { applyBps, divRoundHalfUp, formatRupiah, formatRupiahShort, multiplyPrice, roundUpTo } from "@/lib/money";

describe("money", () => {
  it("formats Rupiah with Indonesian grouping", () => {
    expect(formatRupiah(150_000)).toBe("Rp150.000");
    expect(formatRupiah(1_350_000)).toBe("Rp1.350.000");
    expect(formatRupiah(0)).toBe("Rp0");
    expect(formatRupiah(-25_000)).toBe("-Rp25.000");
    expect(formatRupiahShort(95_000)).toBe("95K");
  });

  it("multiplies square/linear meters without floating-point drift", () => {
    expect(multiplyPrice(60_000, 4.5, 1)).toBe(270_000);
    expect(multiplyPrice(30_000, 2.3, 1)).toBe(69_000);
    expect(multiplyPrice(15_000, 0.1, 1)).toBe(1_500);
    expect(() => multiplyPrice(60_000, 4.55, 1)).toThrow();
    expect(() => multiplyPrice(60_000.5, 1)).toThrow();
  });

  it("rounds half away from zero", () => {
    expect(divRoundHalfUp(5, 2)).toBe(3);
    expect(divRoundHalfUp(-5, 2)).toBe(-3);
    expect(divRoundHalfUp(4, 3)).toBe(1);
    expect(() => divRoundHalfUp(1, 0)).toThrow();
  });

  it("applies basis points and rounds up to a step", () => {
    expect(applyBps(125_000, 2_000)).toBe(25_000);
    expect(applyBps(99_999, 1_500)).toBe(15_000);
    expect(roundUpTo(166_667, 5_000)).toBe(170_000);
    expect(roundUpTo(170_000, 5_000)).toBe(170_000);
    expect(roundUpTo(0, 5_000)).toBe(0);
  });
});
