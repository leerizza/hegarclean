/**
 * Carpet tariff 2027 (owner, 2026-12-29). The ONLY place the carpet rate is
 * written down: catalog, calculator, booking API, copy, metadata, JSON-LD and
 * the OG image all derive from it. Keep this file free of imports so that
 * scripts/make-og-image.mjs can load it directly with Node.
 */

/** Rupiah per m² of physical area, for ONE side. */
export const CARPET_RATE_PER_SIDE = 32_000;

export type CarpetSides = 1 | 2;

/** Rupiah per m² of physical area for the given number of sides. The only place sides are multiplied. */
export function carpetRate(sides: CarpetSides): number {
  return CARPET_RATE_PER_SIDE * sides;
}
