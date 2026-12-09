import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { colors } = require("../../tailwind.config.js").theme.extend as { colors: Record<string, Record<string, string>> };

/** WCAG 2.x contrast ratio. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const WHITE = "#FFFFFF";
const wa = colors.wa!;

describe("colour contrast (WCAG AA, 4.5:1 for normal text)", () => {
  it("white text on the WhatsApp button, default and hover", () => {
    // .btn-wa: bg-wa-dark, hover:bg-wa-darker. Focus keeps the default background plus a brand ring.
    for (const bg of [wa.dark!, wa.darker!]) expect(contrast(WHITE, bg), bg).toBeGreaterThanOrEqual(4.5);
  });

  it("green text (subscription savings, minimum-order notes) on every page background", () => {
    for (const bg of [WHITE, colors.paper!.DEFAULT!, colors.paper!.dark!, colors.brand!.light!, "#ECFDF5" /* emerald-50 */]) {
      expect(contrast(wa.dark!, bg), bg).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("matches the audit for the old colour, so the check itself is right", () => {
    expect(contrast(WHITE, "#128C4A")).toBeCloseTo(4.31, 2);
    expect(contrast("#128C4A", colors.paper!.DEFAULT!)).toBeCloseTo(3.88, 2);
  });
});
