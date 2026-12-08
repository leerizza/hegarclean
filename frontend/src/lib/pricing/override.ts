/**
 * Manual price/rule overrides (master spec §6, §23). Only owners may override;
 * every override produces an immutable audit record. Persistence and session
 * authentication arrive with the admin dashboard (Phase 3) — this module holds
 * the authorization and record-shape rules so they are tested today.
 */
import type { BasisPoints, Rupiah } from "@/lib/types";

export type Role = "owner" | "admin" | "staff" | "customer";

export interface OverrideRequest {
  actor: { id: string; role: Role };
  field: string;
  originalValue: Rupiah;
  modifiedValue: Rupiah;
  reason: string;
  /** Margin before/after, from the profitability engine. */
  marginBeforeBps: BasisPoints | null;
  marginAfterBps: BasisPoints | null;
}

export interface OverrideAuditRecord {
  approverId: string;
  field: string;
  originalValue: Rupiah;
  modifiedValue: Rupiah;
  reason: string;
  estimatedMarginImpactBps: BasisPoints | null;
  timestamp: string;
}

export function authorizeOverride(
  req: OverrideRequest,
  now: Date = new Date(),
): { ok: true; audit: OverrideAuditRecord } | { ok: false; error: string } {
  if (req.actor.role !== "owner") return { ok: false, error: "Hanya owner yang dapat melakukan override" };
  const reason = req.reason.trim();
  if (reason.length < 5) return { ok: false, error: "Alasan override wajib diisi" };
  if (!Number.isSafeInteger(req.originalValue) || !Number.isSafeInteger(req.modifiedValue)) {
    return { ok: false, error: "Nilai harus berupa Rupiah bulat" };
  }
  const impact =
    req.marginBeforeBps !== null && req.marginAfterBps !== null ? req.marginAfterBps - req.marginBeforeBps : null;
  return {
    ok: true,
    audit: Object.freeze({
      approverId: req.actor.id,
      field: req.field,
      originalValue: req.originalValue,
      modifiedValue: req.modifiedValue,
      reason,
      estimatedMarginImpactBps: impact,
      timestamp: now.toISOString(),
    }),
  };
}
