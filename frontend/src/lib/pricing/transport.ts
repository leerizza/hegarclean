import type { Rupiah } from "@/lib/types";
import type { TransportPolicy } from "@/config/rules";

export type TransportResult =
  | { status: "free"; fee: 0; reason: string }
  | { status: "fee"; fee: Rupiah; reason: string }
  | { status: "quote"; fee: null; reason: string }
  | { status: "unverified"; fee: null; reason: string };

/**
 * Resolve the transport fee for one visit.
 *
 * @param distanceKm travel distance from the operational base, or null when it
 *   could not be verified (→ manual confirmation).
 */
export function resolveTransport(
  policy: TransportPolicy,
  serviceSubtotalAfterDiscount: Rupiah,
  distanceKm: number | null,
): TransportResult {
  if (policy.freeAboveSubtotal !== undefined && serviceSubtotalAfterDiscount >= policy.freeAboveSubtotal) {
    return { status: "free", fee: 0, reason: "Order memenuhi syarat gratis transport" };
  }

  if (!policy.zones || policy.zones.length === 0) {
    return { status: "unverified", fee: null, reason: "Biaya transport dikonfirmasi admin" };
  }

  if (distanceKm === null || !Number.isFinite(distanceKm) || distanceKm < 0) {
    return { status: "unverified", fee: null, reason: "Jarak belum terverifikasi, perlu konfirmasi manual" };
  }

  const zone = policy.zones.find((z) => z.maxKm === null || distanceKm <= z.maxKm);
  if (!zone || zone.fee === null) {
    return { status: "quote", fee: null, reason: "Di luar zona standar, perlu penawaran khusus" };
  }
  const atThreshold =
    policy.zoneFeeThreshold !== undefined && serviceSubtotalAfterDiscount >= policy.zoneFeeThreshold && zone.feeAtThreshold !== undefined;
  const fee = atThreshold ? zone.feeAtThreshold! : zone.fee;
  if (fee === null) return { status: "quote", fee: null, reason: "Di luar zona standar, perlu penawaran khusus" };
  if (fee === 0) return { status: "free", fee: 0, reason: `Zona ${zone.label}` };
  return { status: "fee", fee, reason: `Zona ${zone.label}` };
}
