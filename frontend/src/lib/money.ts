import type { BasisPoints, Rupiah } from "./types";

const BPS = 10_000;

export function assertRupiah(value: number, label = "amount"): Rupiah {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`${label} must be an integer Rupiah value, got ${value}`);
  }
  return value;
}

/** Format as "Rp150.000" (Indonesian grouping, no decimals). */
export function formatRupiah(value: Rupiah): string {
  const sign = value < 0 ? "-" : "";
  const digits = Math.abs(Math.trunc(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}Rp${digits}`;
}

/** Compact form used on cards: 95000 -> "95K", 1350000 -> "1,35 jt". */
export function formatRupiahShort(value: Rupiah): string {
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `${jt.toLocaleString("id-ID", { maximumFractionDigits: 2 })} jt`;
  }
  if (value >= 1_000 && value % 1_000 === 0) return `${value / 1_000}K`;
  return formatRupiah(value);
}

/**
 * Multiply an integer price by a quantity that may have decimals (m², kg).
 * Quantity is scaled to an integer first, so the only rounding is a single
 * half-up rounding to whole Rupiah at the end.
 */
export function multiplyPrice(unitPrice: Rupiah, qty: number, qtyDecimals = 0): Rupiah {
  assertRupiah(unitPrice, "unitPrice");
  const scale = 10 ** qtyDecimals;
  const scaledQty = Math.round(qty * scale);
  if (Math.abs(scaledQty / scale - qty) > 1e-9) {
    throw new Error(`Quantity ${qty} has more than ${qtyDecimals} decimal places`);
  }
  return divRoundHalfUp(unitPrice * scaledQty, scale);
}

/** Integer division rounding half away from zero. */
export function divRoundHalfUp(numerator: number, denominator: number): number {
  if (denominator === 0) throw new Error("Division by zero");
  const q = Math.trunc(numerator / denominator);
  const r = numerator - q * denominator;
  if (Math.abs(r) * 2 >= Math.abs(denominator)) {
    return q + (Math.sign(numerator) * Math.sign(denominator) || 1);
  }
  return q;
}

export function ceilDiv(numerator: number, denominator: number): number {
  if (denominator <= 0) throw new Error("Denominator must be positive");
  return Math.ceil(numerator / denominator);
}

/** Apply a basis-point rate to an amount, rounding half up to whole Rupiah. */
export function applyBps(amount: Rupiah, bps: BasisPoints): Rupiah {
  return divRoundHalfUp(amount * bps, BPS);
}

/** Round up to the next multiple of `step` (e.g. Rp5.000). */
export function roundUpTo(amount: Rupiah, step: Rupiah): Rupiah {
  if (step <= 0) throw new Error("step must be positive");
  if (amount <= 0) return 0;
  return Math.ceil(amount / step) * step;
}

export const BPS_DENOMINATOR = BPS;
